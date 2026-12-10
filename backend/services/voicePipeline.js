import { transcribeSpeech } from './speechToTextService.js';
import {
  detectLanguage,
  getLanguageMetadata,
  isTargetVoiceLanguage,
} from './languageService.js';
import { translateText } from './translationService.js';
import { answerPilgrimQuestion } from './aiService.js';
import { synthesizeSpeech } from './textToSpeechService.js';

/**
 * Complete Multilingual Voice Pipeline for Pushkara Mitra.
 * Sequence:
 * Speech-to-Text -> Language Detection -> Translation (to AI language) ->
 * AI Service -> Translation (to User language) -> Text-to-Speech
 */

const AI_SERVICE_LANGUAGE = 'en';
const DEFAULT_STAGE_TIMEOUT_MS = 20000;

export class VoicePipelineError extends Error {
  constructor(message, { statusCode = 500, code = 'VOICE_PIPELINE_ERROR', stage = 'pipeline' } = {}) {
    super(message);
    this.name = 'VoicePipelineError';
    this.statusCode = statusCode;
    this.code = code;
    this.stage = stage;
  }
}

function logPipelineEvent(level, event, metadata = {}) {
  const payload = {
    timestamp: new Date().toISOString(),
    component: 'voicePipeline',
    event,
    ...metadata,
  };
  const logger = level === 'error' ? console.error : level === 'warn' ? console.warn : console.info;
  logger(JSON.stringify(payload));
}

function withStageTimeout(promise, timeoutMs, stage) {
  if (!timeoutMs || timeoutMs <= 0) return promise;
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(
        new VoicePipelineError(`Voice pipeline stage "${stage}" timed out after ${timeoutMs}ms.`, {
          statusCode: 504,
          code: 'PIPELINE_STAGE_TIMEOUT',
          stage,
        })
      );
    }, timeoutMs);
    if (typeof timer.unref === 'function') timer.unref();

    promise.then(
      (val) => {
        clearTimeout(timer);
        resolve(val);
      },
      (err) => {
        clearTimeout(timer);
        reject(err);
      }
    );
  });
}

/**
 * Runs the full end-to-end multilingual voice interaction pipeline.
 */
export async function runVoicePipeline({
  audioBuffer,
  audioBase64,
  mimeType,
  fileName,
  transcript,
  preferredLanguage = 'en',
  samplingRate = 16000,
  voice,
  speaker,
  gender = 'female',
  mockTranscript,
  provider,
  timeoutMs = DEFAULT_STAGE_TIMEOUT_MS,
  timeouts = {},
  allowPartialFailure = true,
  fallbackOnError = false,
  fetchImpl = globalThis.fetch,
  services = {},
} = {}) {
  const pipelineStart = Date.now();
  const stageTimingsMs = {};
  const warnings = [];
  const errors = [];

  const sttFn = services.transcribeSpeech || transcribeSpeech;
  const lidFn = services.detectLanguage || detectLanguage;
  const translateFn = services.translateText || translateText;
  const aiFn = services.answerPilgrimQuestion || answerPilgrimQuestion;
  const ttsFn = services.synthesizeSpeech || synthesizeSpeech;

  // 1-3. Speech-to-Text
  const sttStart = Date.now();
  let sttResult;
  try {
    sttResult = await withStageTimeout(
      sttFn({
        audioBuffer,
        audioBase64,
        mimeType,
        fileName,
        transcript,
        language: preferredLanguage,
        samplingRate,
        provider,
        mockTranscript,
        fallbackOnError,
        fetchImpl,
      }),
      timeouts.stt || timeoutMs,
      'stt'
    );
  } catch (err) {
    logPipelineEvent('error', 'stt_failed', { code: err.code || 'STT_ERROR' });
    throw err instanceof VoicePipelineError
      ? err
      : new VoicePipelineError(`Speech-to-text failed: ${err.message}`, {
          statusCode: err.statusCode || 502,
          code: err.code || 'STT_FAILED',
          stage: 'stt',
        });
  }
  stageTimingsMs.stt = Date.now() - sttStart;

  const originalTranscription = String(sttResult?.transcript || '').trim();
  if (!originalTranscription) {
    throw new VoicePipelineError('No speech or empty transcription detected from audio.', {
      statusCode: 422,
      code: 'EMPTY_TRANSCRIPTION',
      stage: 'stt',
    });
  }

  // 4-5. Language Detection & Validation
  const lidStart = Date.now();
  const lidResult = await withStageTimeout(
    lidFn({
      text: originalTranscription,
      preferredLanguage,
      sttDetectedLanguage: sttResult.language,
      provider,
      fetchImpl,
    }),
    timeouts.lid || timeoutMs,
    'languageDetection'
  );
  stageTimingsMs.languageDetection = Date.now() - lidStart;

  const detectedLanguage = lidResult?.language;
  if (!detectedLanguage || !isTargetVoiceLanguage(detectedLanguage)) {
    throw new VoicePipelineError(
      `Detected language "${detectedLanguage || 'unknown'}" is not supported by the voice pipeline.`,
      {
        statusCode: 400,
        code: 'UNSUPPORTED_DETECTED_LANGUAGE',
        stage: 'languageDetection',
      }
    );
  }

  if (lidResult.uncertain) {
    warnings.push(
      `Language detection was uncertain (${lidResult.reason || 'low confidence'}); proceeding with "${detectedLanguage}".`
    );
  }

  const detectedLanguageMeta = getLanguageMetadata(detectedLanguage);

  // 6. Forward Translation (User language -> AI service language 'en' when needed)
  const fwdStart = Date.now();
  let forwardTranslation;
  let translatedInput = originalTranscription;
  let skippedForwardTranslation = false;

  if (detectedLanguage === AI_SERVICE_LANGUAGE) {
    skippedForwardTranslation = true;
    forwardTranslation = {
      translatedText: originalTranscription,
      sourceLanguage: detectedLanguage,
      targetLanguage: AI_SERVICE_LANGUAGE,
      translated: false,
      skipped: true,
      provider: 'none-same-language',
      mode: 'direct',
      isMock: false,
    };
  } else {
    try {
      forwardTranslation = await withStageTimeout(
        translateFn({
          text: originalTranscription,
          sourceLanguage: detectedLanguage,
          targetLanguage: AI_SERVICE_LANGUAGE,
          provider,
          timeoutMs: timeouts.translation || timeoutMs,
          fallbackOnError,
          fetchImpl,
        }),
        timeouts.translation || timeoutMs,
        'forwardTranslation'
      );
      translatedInput = forwardTranslation.translatedText;
      if (forwardTranslation.isMock) {
        warnings.push('Forward translation ran in mock mode (no live translation API key).');
      }
    } catch (err) {
      logPipelineEvent('error', 'forward_translation_failed', {
        sourceLanguage: detectedLanguage,
        targetLanguage: AI_SERVICE_LANGUAGE,
        code: err.code || 'TRANSLATION_ERROR',
      });
      throw err instanceof VoicePipelineError
        ? err
        : new VoicePipelineError(`Forward translation failed: ${err.message}`, {
            statusCode: err.statusCode || 502,
            code: err.code || 'FORWARD_TRANSLATION_FAILED',
            stage: 'forwardTranslation',
          });
    }
  }
  stageTimingsMs.forwardTranslation = Date.now() - fwdStart;

  // 7-8. Central AI Service (always passes 'en' input so QA searches verified FAQs accurately)
  const aiStart = Date.now();
  let aiResult;
  try {
    aiResult = await withStageTimeout(
      aiFn({
        message: translatedInput,
        language: AI_SERVICE_LANGUAGE,
      }),
      timeouts.ai || timeoutMs,
      'aiService'
    );
  } catch (err) {
    logPipelineEvent('error', 'ai_service_failed', { code: err.code || 'AI_ERROR' });
    throw err instanceof VoicePipelineError
      ? err
      : new VoicePipelineError(`AI service failed: ${err.message}`, {
          statusCode: err.statusCode || 502,
          code: err.code || 'AI_SERVICE_FAILED',
          stage: 'aiService',
        });
  }
  stageTimingsMs.aiService = Date.now() - aiStart;

  const originalAiResponse = String(aiResult?.reply || '').trim();
  if (!originalAiResponse) {
    throw new VoicePipelineError('AI service returned an empty response.', {
      statusCode: 502,
      code: 'EMPTY_AI_RESPONSE',
      stage: 'aiService',
    });
  }

  // 9. Reverse Translation (AI response 'en' -> User language when needed)
  const revStart = Date.now();
  let reverseTranslation;
  let finalTranslatedResponse = originalAiResponse;
  let skippedReverseTranslation = false;
  let partialFailure = false;

  if (detectedLanguage === AI_SERVICE_LANGUAGE) {
    skippedReverseTranslation = true;
    reverseTranslation = {
      translatedText: originalAiResponse,
      sourceLanguage: AI_SERVICE_LANGUAGE,
      targetLanguage: detectedLanguage,
      translated: false,
      skipped: true,
      provider: 'none-same-language',
      mode: 'direct',
      isMock: false,
    };
  } else {
    try {
      reverseTranslation = await withStageTimeout(
        translateFn({
          text: originalAiResponse,
          sourceLanguage: AI_SERVICE_LANGUAGE,
          targetLanguage: detectedLanguage,
          provider,
          timeoutMs: timeouts.translation || timeoutMs,
          fallbackOnError,
          fetchImpl,
        }),
        timeouts.translation || timeoutMs,
        'reverseTranslation'
      );
      finalTranslatedResponse = reverseTranslation.translatedText;
      if (reverseTranslation.isMock) {
        warnings.push('Reverse translation ran in mock mode (no live translation API key).');
      }
    } catch (err) {
      logPipelineEvent('warn', 'reverse_translation_failed', {
        targetLanguage: detectedLanguage,
        code: err.code || 'REVERSE_TRANSLATION_FAILED',
      });
      if (!allowPartialFailure) {
        throw err instanceof VoicePipelineError
          ? err
          : new VoicePipelineError(`Reverse translation failed: ${err.message}`, {
              statusCode: err.statusCode || 502,
              code: err.code || 'REVERSE_TRANSLATION_FAILED',
              stage: 'reverseTranslation',
            });
      }
      partialFailure = true;
      errors.push({
        stage: 'reverseTranslation',
        code: err.code || 'REVERSE_TRANSLATION_FAILED',
        message: err.message,
      });
      warnings.push(
        `Could not translate AI response to "${detectedLanguage}"; returning original "${AI_SERVICE_LANGUAGE}" text.`
      );
      reverseTranslation = {
        translatedText: originalAiResponse,
        sourceLanguage: AI_SERVICE_LANGUAGE,
        targetLanguage: detectedLanguage,
        translated: false,
        skipped: false,
        provider: 'failed-fallback-to-source',
        mode: 'error-fallback',
        isMock: false,
      };
    }
  }
  stageTimingsMs.reverseTranslation = Date.now() - revStart;

  // 10. Text-to-Speech (using language matching finalTranslatedResponse)
  const ttsTargetLanguage =
    reverseTranslation.translated === false && !skippedReverseTranslation
      ? AI_SERVICE_LANGUAGE
      : detectedLanguage;

  const ttsStart = Date.now();
  let ttsResult = null;
  try {
    ttsResult = await withStageTimeout(
      ttsFn({
        text: finalTranslatedResponse,
        language: ttsTargetLanguage,
        voice,
        speaker,
        gender,
        provider,
        timeoutMs: timeouts.tts || timeoutMs,
        fallbackOnError,
        fetchImpl,
      }),
      timeouts.tts || timeoutMs,
      'tts'
    );
    if (ttsResult?.isMock) {
      warnings.push('Audio output is a mock development WAV tone (not real spoken speech).');
    }
  } catch (err) {
    logPipelineEvent('warn', 'tts_failed', {
      language: ttsTargetLanguage,
      code: err.code || 'TTS_FAILED',
    });
    if (!allowPartialFailure) {
      throw err instanceof VoicePipelineError
        ? err
        : new VoicePipelineError(`Text-to-speech failed: ${err.message}`, {
            statusCode: err.statusCode || 502,
            code: err.code || 'TTS_FAILED',
            stage: 'tts',
          });
    }
    partialFailure = true;
    errors.push({
      stage: 'tts',
      code: err.code || 'TTS_FAILED',
      message: err.message,
    });
    warnings.push('Speech synthesis failed; returning text response without server audio.');
  }
  stageTimingsMs.tts = Date.now() - ttsStart;

  const totalDurationMs = Date.now() - pipelineStart;
  logPipelineEvent('info', 'pipeline_completed', {
    detectedLanguage,
    matchedFaq: Boolean(aiResult.matched),
    partialFailure,
    totalDurationMs,
  });

  return {
    originalTranscription,
    detectedLanguage,
    detectedLanguageMeta: {
      code: detectedLanguageMeta.code,
      name: detectedLanguageMeta.name,
      nativeName: detectedLanguageMeta.nativeName,
      speechCode: detectedLanguageMeta.speechCode,
      confidence: lidResult.confidence,
      uncertain: Boolean(lidResult.uncertain),
    },
    aiInputLanguage: AI_SERVICE_LANGUAGE,
    translatedInput,
    originalAiResponse,
    finalTranslatedResponse,
    aiMetadata: {
      matched: Boolean(aiResult.matched),
      matchedFaqId: aiResult.matchedFaqId || null,
      confidence: aiResult.confidence || 0,
      source: aiResult.source || null,
      needsEscalation: Boolean(aiResult.needsEscalation),
      isDemoData: Boolean(aiResult.isDemoData),
      aiMode: aiResult.aiMode || null,
    },
    audio: ttsResult
      ? {
          audioUrl: ttsResult.audioUrl,
          temporaryAudioPath: ttsResult.temporaryAudioPath,
          audioId: ttsResult.audioId,
          audioBase64: ttsResult.audioBase64,
          mimeType: ttsResult.mimeType,
          audioFormat: ttsResult.audioFormat,
          byteLength: ttsResult.byteLength,
          voice: ttsResult.voice,
          gender: ttsResult.gender,
          isMock: Boolean(ttsResult.isMock),
          isRealSpeech: Boolean(ttsResult.isRealSpeech),
          expiresAt: ttsResult.expiresAt,
        }
      : null,
    processingMetadata: {
      totalDurationMs,
      stageTimingsMs,
      skippedForwardTranslation,
      skippedReverseTranslation,
      partialFailure,
    },
    providers: {
      stt: sttResult.provider,
      languageDetection: lidResult.provider,
      forwardTranslation: forwardTranslation.provider,
      ai: aiResult.aiMode || 'retrieval-only-mvp',
      reverseTranslation: reverseTranslation.provider,
      tts: ttsResult ? ttsResult.provider : 'unavailable',
    },
    errors,
    warnings,
  };
}
