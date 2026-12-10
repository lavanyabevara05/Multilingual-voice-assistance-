import { transcribeSpeech } from '../services/speechToTextService.js';
import { detectLanguage } from '../services/languageService.js';
import { translateText } from '../services/translationService.js';
import {
  synthesizeSpeech,
  getTemporaryAudio,
  revokeTemporaryAudio,
} from '../services/textToSpeechService.js';
import { runVoicePipeline } from '../services/voicePipeline.js';

function extractAudioPayload(req) {
  const uploadedFile =
    req.file || (Array.isArray(req.files) && req.files.length > 0 ? req.files[0] : null);
  const body = req.body || {};

  return {
    audioBuffer: uploadedFile?.buffer,
    audioBase64: body.audioBase64,
    mimeType: uploadedFile?.mimetype || body.mimeType,
    fileName: uploadedFile?.originalname || body.fileName,
    transcript: body.transcript,
  };
}

export async function handleTranscribe(req, res, next) {
  try {
    const body = req.body || {};
    const audioPayload = extractAudioPayload(req);

    if (
      !audioPayload.audioBuffer &&
      !audioPayload.audioBase64 &&
      (typeof audioPayload.transcript !== 'string' || !audioPayload.transcript.trim())
    ) {
      return res.status(400).json({
        success: false,
        error: 'Audio upload (audio/file), audioBase64, or transcript text is required.',
      });
    }

    const result = await transcribeSpeech({
      ...audioPayload,
      language: body.language || body.preferredLanguage || 'en',
      samplingRate: body.samplingRate ? Number(body.samplingRate) : 16000,
      mockTranscript: body.mockTranscript,
    });

    return res.json({
      success: true,
      data: result,
    });
  } catch (error) {
    return next(error);
  }
}

export async function handleDetectLanguage(req, res, next) {
  try {
    const { text, preferredLanguage = 'en' } = req.body || {};
    if (typeof text !== 'string') {
      return res.status(400).json({
        success: false,
        error: 'A string "text" field is required for language detection.',
      });
    }

    const result = await detectLanguage({ text, preferredLanguage });
    return res.json({
      success: true,
      data: result,
    });
  } catch (error) {
    return next(error);
  }
}

export async function handleTranslate(req, res, next) {
  try {
    const { text, sourceLanguage = 'en', targetLanguage = 'en' } = req.body || {};
    const result = await translateText({
      text,
      sourceLanguage,
      targetLanguage,
    });

    return res.json({
      success: true,
      data: result,
    });
  } catch (error) {
    return next(error);
  }
}

export async function handleSynthesize(req, res, next) {
  try {
    const { text = '', language = 'en', voice, speaker, gender = 'female' } = req.body || {};
    const result = await synthesizeSpeech({
      text,
      language,
      voice,
      speaker,
      gender,
    });

    if (req.query?.format === 'audio') {
      const buffer = Buffer.from(result.audioBase64, 'base64');
      res.setHeader('Content-Type', result.mimeType);
      res.setHeader('Cache-Control', 'no-store');
      return res.status(200).send(buffer);
    }

    return res.json({
      success: true,
      data: result,
    });
  } catch (error) {
    return next(error);
  }
}

export async function handleVoicePipeline(req, res, next) {
  try {
    const body = req.body || {};
    const audioPayload = extractAudioPayload(req);

    if (
      !audioPayload.audioBuffer &&
      !audioPayload.audioBase64 &&
      (typeof audioPayload.transcript !== 'string' || !audioPayload.transcript.trim())
    ) {
      return res.status(400).json({
        success: false,
        error: 'Audio upload (audio/file), audioBase64, or transcript text is required.',
      });
    }

    const result = await runVoicePipeline({
      ...audioPayload,
      preferredLanguage: body.language || body.preferredLanguage || 'en',
      samplingRate: body.samplingRate ? Number(body.samplingRate) : 16000,
      voice: body.voice,
      speaker: body.speaker,
      gender: body.gender || 'female',
      mockTranscript: body.mockTranscript,
    });

    return res.json({
      success: true,
      data: result,
    });
  } catch (error) {
    return next(error);
  }
}

export function handleGetTemporaryAudio(req, res) {
  const entry = getTemporaryAudio(req.params.audioId);
  if (!entry) {
    return res.status(404).json({
      success: false,
      error: 'Temporary audio file was not found or has expired.',
    });
  }

  res.setHeader('Content-Type', entry.mimeType);
  res.setHeader('Cache-Control', 'no-store');
  return res.status(200).send(entry.buffer);
}

export function handleRevokeTemporaryAudio(req, res) {
  const revoked = revokeTemporaryAudio(req.params.audioId);
  return res.json({
    success: true,
    data: { revoked },
  });
}
