import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, it } from 'node:test';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const backendEnvPath = path.resolve(__dirname, '../../backend/.env');
if (fs.existsSync(backendEnvPath) && typeof process.loadEnvFile === 'function') {
  process.loadEnvFile(backendEnvPath);
}
import assert from 'node:assert/strict';
import { transcribeSpeech } from '../../backend/services/speechToTextService.js';
import { detectLanguage } from '../../backend/services/languageService.js';
import {
  translateText,
  TranslationServiceError,
} from '../../backend/services/translationService.js';
import {
  synthesizeSpeech,
  generateMockToneWavBuffer,
  revokeTemporaryAudio,
  TtsServiceError,
} from '../../backend/services/textToSpeechService.js';
import { runVoicePipeline, VoicePipelineError } from '../../backend/services/voicePipeline.js';

const NATURAL_PILGRIM_SENTENCES = [
  {
    code: 'te',
    name: 'Telugu',
    query: 'యాత్రికులకు తాగునీరు ఎక్కడ దొరుకుతుంది?',
    expectedSnippet: 'తాగునీటి',
  },
  {
    code: 'hi',
    name: 'Hindi',
    query: 'तीर्थयात्रियों को पीने का पानी कहाँ मिलेगा?',
    expectedSnippet: 'पीने के पानी',
  },
  {
    code: 'ta',
    name: 'Tamil',
    query: 'யாத்ரீகர்களுக்கு குடிநீர் எங்கே கிடைக்கும்?',
    expectedSnippet: 'குடிநீர்',
  },
  {
    code: 'or',
    name: 'Odia',
    query: 'ତୀର୍ଥଯାତ୍ରୀମାନଙ୍କୁ ପିଇବା ପାଣି କେଉଁଠି ମିଳିବ?',
    expectedSnippet: 'ପାନୀୟ ଜଳ',
  },
  {
    code: 'en',
    name: 'English',
    query: 'Where can pilgrims find drinking water?',
    expectedSnippet: 'Drinking water',
  },
];

describe('PHASE 8 — MOCK TESTS: Five-Language Voice Engine Suite', () => {
  it('[MOCK][Telugu Priority] handles Telugu Unicode input, AI QA, reverse translation, and playable WAV output', async () => {
    const audio = generateMockToneWavBuffer({ durationSec: 0.1 });
    const res = await runVoicePipeline({
      audioBuffer: audio,
      mimeType: 'audio/wav',
      preferredLanguage: 'te',
      provider: 'mock',
      mockTranscript: 'యాత్రికులకు తాగునీరు ఎక్కడ దొరుకుతుంది?',
    });

    assert.equal(res.detectedLanguage, 'te');
    assert.equal(res.detectedLanguageMeta.speechCode, 'te-IN');
    assert.equal(res.aiInputLanguage, 'en');
    assert.ok(res.translatedInput.toLowerCase().includes('drinking water'));
    assert.equal(res.aiMetadata.matched, true);
    assert.ok(res.finalTranslatedResponse.includes('తాగునీటి'));
    assert.equal(res.audio.mimeType, 'audio/wav');
    assert.equal(res.audio.isMock, true);
    assert.equal(res.audio.isRealSpeech, false);
    assert.ok(res.audio.audioUrl.startsWith('data:audio/wav;base64,'));
    revokeTemporaryAudio(res.audio.audioId);
  });

  it('[MOCK][Telugu Priority] handles mixed Telugu-English input cleanly', async () => {
    const mixedText = 'Godavari పుష్కరాలకు drinking water మరియు ghat సౌకర్యాలు ఎక్కడ ఉన్నాయి?';
    const lid = await detectLanguage({ text: mixedText, provider: 'local' });
    assert.equal(lid.language, 'te');

    const pipelineRes = await runVoicePipeline({
      audioBuffer: generateMockToneWavBuffer({ durationSec: 0.1 }),
      mimeType: 'audio/wav',
      preferredLanguage: 'te',
      provider: 'mock',
      mockTranscript: mixedText,
    });
    assert.equal(pipelineRes.detectedLanguage, 'te');
    assert.equal(pipelineRes.aiMetadata.matched, true);
    assert.ok(pipelineRes.finalTranslatedResponse.includes('తాగునీటి'));
    revokeTemporaryAudio(pipelineRes.audio.audioId);
  });

  for (const sample of NATURAL_PILGRIM_SENTENCES) {
    it(`[MOCK][${sample.name}] executes full pipeline end-to-end (${sample.code})`, async () => {
      const audio = generateMockToneWavBuffer({ durationSec: 0.1 });
      const res = await runVoicePipeline({
        audioBuffer: audio,
        mimeType: 'audio/wav',
        preferredLanguage: sample.code,
        provider: 'mock',
        mockTranscript: sample.query,
      });

      assert.equal(res.originalTranscription, sample.query);
      assert.equal(res.detectedLanguage, sample.code);
      assert.equal(res.aiMetadata.matched, true);
      assert.ok(res.finalTranslatedResponse.includes(sample.expectedSnippet));
      assert.equal(res.audio.mimeType, 'audio/wav');
      assert.ok(res.audio.byteLength > 44);
      revokeTemporaryAudio(res.audio.audioId);
    });
  }

  it('[MOCK][Stage Handshakes] verifies STT -> LID -> Translation -> AI -> Reverse Translation -> TTS individually', async () => {
    const audio = generateMockToneWavBuffer({ durationSec: 0.1 });

    // 1. STT -> LID
    const stt = await transcribeSpeech({
      audioBuffer: audio,
      mimeType: 'audio/wav',
      language: 'hi',
      provider: 'mock',
      mockTranscript: 'पीने का पानी कहाँ मिलेगा?',
    });
    const lid = await detectLanguage({
      text: stt.transcript,
      sttDetectedLanguage: stt.language,
      provider: 'local',
    });
    assert.equal(lid.language, 'hi');

    // 2. LID -> Translation
    const fwd = await translateText({
      text: stt.transcript,
      sourceLanguage: lid.language,
      targetLanguage: 'en',
      provider: 'mock',
    });
    assert.equal(fwd.isMock, true);
    assert.ok(fwd.translatedText.toLowerCase().includes('drinking water'));

    // 3. Same-language bypass
    const same = await translateText({
      text: 'Where is drinking water?',
      sourceLanguage: 'en',
      targetLanguage: 'en',
      provider: 'mock',
    });
    assert.equal(same.skipped, true);
    assert.equal(same.translated, false);

    // 4. Reverse Translation -> TTS
    const tts = await synthesizeSpeech({
      text: 'डेमो डेटा: प्रमुख तीर्थयात्री मार्गों के पास पीने के पानी के केंद्र हैं।',
      language: lid.language,
      provider: 'mock',
    });
    assert.equal(tts.mimeType, 'audio/wav');
    assert.equal(tts.language, 'hi');
    revokeTemporaryAudio(tts.audioId);
  });

  it('[MOCK][Component Failures] verifies individual failure handling across every stage', async () => {
    const audio = generateMockToneWavBuffer({ durationSec: 0.05 });

    await assert.rejects(
      () =>
        runVoicePipeline({
          audioBuffer: audio,
          mimeType: 'audio/wav',
          services: {
            transcribeSpeech: async () => {
              throw new Error('STT down');
            },
          },
        }),
      (err) => err instanceof VoicePipelineError && err.stage === 'stt'
    );

    await assert.rejects(
      () =>
        runVoicePipeline({
          audioBuffer: audio,
          mimeType: 'audio/wav',
          preferredLanguage: 'te',
          services: {
            detectLanguage: async () => ({ language: 'fr', uncertain: true }),
          },
        }),
      (err) => err instanceof VoicePipelineError && err.stage === 'languageDetection'
    );

    await assert.rejects(
      () =>
        runVoicePipeline({
          audioBuffer: audio,
          mimeType: 'audio/wav',
          preferredLanguage: 'te',
          services: {
            translateText: async () => {
              throw new TranslationServiceError('Translation timeout', {
                statusCode: 504,
                code: 'TRANSLATION_TIMEOUT',
              });
            },
          },
        }),
      (err) => err instanceof VoicePipelineError && err.stage === 'forwardTranslation'
    );

    await assert.rejects(
      () =>
        runVoicePipeline({
          audioBuffer: audio,
          mimeType: 'audio/wav',
          preferredLanguage: 'te',
          allowPartialFailure: false,
          services: {
            synthesizeSpeech: async () => {
              throw new TtsServiceError('TTS failed', { statusCode: 502 });
            },
          },
        }),
      (err) => err instanceof VoicePipelineError && err.stage === 'tts'
    );
  });
});

// REAL API TESTS: Never fall back to mock! Skipped explicitly when credentials are not configured.
const hasRealBhashini = Boolean(
  process.env.BHASHINI_API_KEY?.trim() && process.env.BHASHINI_USER_ID?.trim()
);
const hasRealSarvam = Boolean(process.env.SARVAM_API_KEY?.trim());
const liveProvider = hasRealBhashini ? 'bhashini' : hasRealSarvam ? 'sarvam' : null;
const skipReason = liveProvider
  ? false
  : 'Skipped: No live BHASHINI or SARVAM_API_KEY credentials configured in environment.';

describe('PHASE 8 — REAL API TESTS: Five-Language Live Provider Verification', () => {
  it(
    '[REAL API][Telugu] translates and synthesizes Telugu without mock fallback',
    { skip: skipReason },
    async () => {
      const tr = await translateText({
        text: 'Where can pilgrims find drinking water?',
        sourceLanguage: 'en',
        targetLanguage: 'te',
        provider: liveProvider,
        fallbackOnError: false,
      });
      assert.equal(tr.isMock, false);
      assert.ok(tr.translatedText.length > 0);

      const tts = await synthesizeSpeech({
        text: tr.translatedText,
        language: 'te',
        provider: liveProvider,
        fallbackOnError: false,
      });
      assert.equal(tts.isMock, false);
      assert.equal(tts.isRealSpeech, true);
      assert.ok(tts.byteLength > 100);
      revokeTemporaryAudio(tts.audioId);
    }
  );

  for (const sample of NATURAL_PILGRIM_SENTENCES.filter((s) => s.code !== 'en')) {
    it(
      `[REAL API][${sample.name}] translates English FAQ to ${sample.code} and synthesizes audio`,
      { skip: skipReason },
      async () => {
        const tr = await translateText({
          text: 'Drinking water stations are available near the ghat entrance.',
          sourceLanguage: 'en',
          targetLanguage: sample.code,
          provider: liveProvider,
          fallbackOnError: false,
        });
        assert.equal(tr.isMock, false);

        const tts = await synthesizeSpeech({
          text: tr.translatedText,
          language: sample.code,
          provider: liveProvider,
          fallbackOnError: false,
        });
        assert.equal(tts.isMock, false);
        assert.equal(tts.isRealSpeech, true);
        revokeTemporaryAudio(tts.audioId);
      }
    );
  }
});
