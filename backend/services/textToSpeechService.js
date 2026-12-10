import crypto from 'node:crypto';
import {
  getLanguageMetadata,
  normalizeLanguageCode,
  TARGET_VOICE_LANGUAGES,
} from './languageService.js';

/**
 * Modular Text-to-Speech (TTS) Service for Pushkara Mitra.
 * Supports Telugu (te), Hindi (hi), Tamil (ta), Odia (or), and English (en) via:
 * 1. BHASHINI TTS pipeline (when BHASHINI_API_KEY + BHASHINI_USER_ID are set)
 * 2. Sarvam AI Bulbul TTS (when SARVAM_API_KEY is set)
 * 3. Mock WAV chime fallback (valid RIFF/WAVE binary audio for dev, clearly marked not real speech)
 */

const DEFAULT_REQUEST_TIMEOUT_MS = 20000;
const MAX_TTS_CHARS = 2500;
const TEMP_AUDIO_TTL_MS = 5 * 60 * 1000; // 5 minutes
const MAX_TEMP_AUDIO_ENTRIES = 100;

const BHASHINI_DEFAULT_CONFIG_URL =
  'https://meity-auth.ulcacontrib.org/ulca/apis/v0/model/getModelsPipeline';
const SARVAM_TTS_URL = 'https://api.sarvam.ai/text-to-speech';

const SARVAM_LANG_CODES = {
  te: 'te-IN',
  hi: 'hi-IN',
  ta: 'ta-IN',
  or: 'od-IN',
  en: 'en-IN',
};

const MOCK_LANGUAGE_TONES_HZ = {
  te: 523.25, // C5
  hi: 587.33, // D5
  ta: 659.25, // E5
  or: 698.46, // F5
  en: 440.0, // A4
};

const bhashiniTtsCache = new Map();
const BHASHINI_CACHE_TTL_MS = 10 * 60 * 1000;

// Temporary in-memory audio store for binary streaming / cleanup without writing files to disk
const temporaryAudioStore = new Map();

/**
 * Custom error for TTS validation, timeouts, and upstream provider failures.
 */
export class TtsServiceError extends Error {
  constructor(message, { statusCode = 500, code = 'TTS_ERROR', provider = 'tts' } = {}) {
    super(message);
    this.name = 'TtsServiceError';
    this.statusCode = statusCode;
    this.code = code;
    this.provider = provider;
  }
}

/**
 * Validates target language against the 5 supported voice languages.
 */
export function validateTtsLanguage(language = 'en') {
  const normalized = normalizeLanguageCode(language);
  if (!normalized || !TARGET_VOICE_LANGUAGES.includes(normalized)) {
    throw new TtsServiceError(
      `Unsupported language "${language}" for TTS. Supported languages: ${TARGET_VOICE_LANGUAGES.join(', ')}.`,
      { statusCode: 400, code: 'UNSUPPORTED_LANGUAGE' }
    );
  }
  return normalized;
}

/**
 * Selects active TTS provider based on env config or explicit override.
 */
export function resolveTtsProvider(preferredProvider) {
  const explicit = String(
    preferredProvider || process.env.TTS_PROVIDER || process.env.VOICE_PROVIDER || ''
  )
    .trim()
    .toLowerCase();

  if (explicit === 'mock') return 'mock';
  if (explicit === 'bhashini') return 'bhashini';
  if (explicit === 'sarvam') return 'sarvam';

  const hasBhashini = Boolean(
    process.env.BHASHINI_API_KEY?.trim() && process.env.BHASHINI_USER_ID?.trim()
  );
  if (hasBhashini) return 'bhashini';

  if (process.env.SARVAM_API_KEY?.trim()) return 'sarvam';

  return 'mock';
}

export function clearTtsCache() {
  bhashiniTtsCache.clear();
}

/**
 * Generates a valid, playable 16kHz 16-bit mono PCM WAV buffer for mock development testing.
 * Clearly labeled as a non-speech tone so real speech is never spoofed.
 */
export function generateMockToneWavBuffer({ frequencyHz = 523.25, durationSec = 0.25 } = {}) {
  const sampleRate = 16000;
  const numChannels = 1;
  const bitsPerSample = 16;
  const numSamples = Math.max(1, Math.floor(sampleRate * durationSec));
  const dataSize = numSamples * numChannels * (bitsPerSample / 8);
  const buffer = Buffer.alloc(44 + dataSize);

  buffer.write('RIFF', 0);
  buffer.writeUInt32LE(36 + dataSize, 4);
  buffer.write('WAVE', 8);
  buffer.write('fmt ', 12);
  buffer.writeUInt32LE(16, 16); // PCM chunk size
  buffer.writeUInt16LE(1, 20); // PCM format
  buffer.writeUInt16LE(numChannels, 22);
  buffer.writeUInt32LE(sampleRate, 24);
  buffer.writeUInt32LE(sampleRate * numChannels * (bitsPerSample / 8), 28);
  buffer.writeUInt16LE(numChannels * (bitsPerSample / 8), 32);
  buffer.writeUInt16LE(bitsPerSample, 34);
  buffer.write('data', 36);
  buffer.writeUInt32LE(dataSize, 40);

  for (let i = 0; i < numSamples; i++) {
    const t = i / sampleRate;
    const envelope = Math.min(1, i / 400) * Math.min(1, (numSamples - i) / 400);
    const sample = Math.round(Math.sin(2 * Math.PI * frequencyHz * t) * 0.25 * 32767 * envelope);
    buffer.writeInt16LE(sample, 44 + i * 2);
  }

  return buffer;
}

/**
 * Removes expired temporary audio entries from memory.
 */
export function cleanupExpiredTemporaryAudio(now = Date.now()) {
  let removed = 0;
  for (const [id, entry] of temporaryAudioStore.entries()) {
    if (entry.expiresAt <= now) {
      temporaryAudioStore.delete(id);
      removed++;
    }
  }
  return removed;
}

function storeTemporaryAudio(buffer, mimeType) {
  cleanupExpiredTemporaryAudio();
  while (temporaryAudioStore.size >= MAX_TEMP_AUDIO_ENTRIES) {
    const oldestKey = temporaryAudioStore.keys().next().value;
    temporaryAudioStore.delete(oldestKey);
  }

  const audioId = crypto.randomUUID();
  const expiresAt = Date.now() + TEMP_AUDIO_TTL_MS;
  temporaryAudioStore.set(audioId, { buffer, mimeType, expiresAt });
  return { audioId, expiresAt };
}

/**
 * Retrieves a temporary audio buffer by ID if it has not expired.
 */
export function getTemporaryAudio(audioId) {
  cleanupExpiredTemporaryAudio();
  const entry = temporaryAudioStore.get(audioId);
  if (!entry) return null;
  return { buffer: entry.buffer, mimeType: entry.mimeType, expiresAt: entry.expiresAt };
}

/**
 * Explicitly revokes/deletes a temporary audio entry from memory.
 */
export function revokeTemporaryAudio(audioId) {
  return temporaryAudioStore.delete(audioId);
}

export function getTemporaryAudioCount() {
  cleanupExpiredTemporaryAudio();
  return temporaryAudioStore.size;
}

function decodeAndValidateAudioBase64(base64Str, provider) {
  if (typeof base64Str !== 'string' || !base64Str.trim()) {
    throw new TtsServiceError(`${provider} TTS returned empty audio content.`, {
      statusCode: 502,
      code: 'MALFORMED_AUDIO_RESPONSE',
      provider,
    });
  }

  const cleaned = base64Str.replace(/^data:[^;]+;base64,/, '').trim();
  const buffer = Buffer.from(cleaned, 'base64');

  // Minimum valid WAV header is 44 bytes; also check for recognized audio signatures
  if (buffer.length < 44) {
    throw new TtsServiceError(`${provider} TTS returned truncated or invalid audio data.`, {
      statusCode: 502,
      code: 'MALFORMED_AUDIO_RESPONSE',
      provider,
    });
  }

  const head4 = buffer.subarray(0, 4).toString('ascii');
  const head3 = buffer.subarray(0, 3).toString('ascii');
  const isWav = head4 === 'RIFF' && buffer.subarray(8, 12).toString('ascii') === 'WAVE';
  const isMp3 = head3 === 'ID3' || (buffer[0] === 0xff && (buffer[1] & 0xe0) === 0xe0);
  const isOgg = head4 === 'OggS';
  const isFlac = head4 === 'fLaC';

  if (!isWav && !isMp3 && !isOgg && !isFlac) {
    throw new TtsServiceError(
      `${provider} TTS response did not contain a valid audio header (expected WAV/MP3/OGG/FLAC).`,
      { statusCode: 502, code: 'MALFORMED_AUDIO_RESPONSE', provider }
    );
  }

  const mimeType = isMp3
    ? 'audio/mpeg'
    : isOgg
      ? 'audio/ogg'
      : isFlac
        ? 'audio/flac'
        : 'audio/wav';
  const audioFormat = isMp3 ? 'mp3' : isOgg ? 'ogg' : isFlac ? 'flac' : 'wav';

  return { buffer, base64: buffer.toString('base64'), mimeType, audioFormat };
}

function normalizeFetchError(error, provider, timeoutMs) {
  if (error instanceof TtsServiceError) return error;
  if (error?.name === 'TimeoutError' || error?.name === 'AbortError') {
    return new TtsServiceError(`${provider} TTS timed out after ${timeoutMs}ms.`, {
      statusCode: 504,
      code: 'TTS_TIMEOUT',
      provider,
    });
  }
  return new TtsServiceError(`${provider} TTS request failed: ${error.message}`, {
    statusCode: 502,
    code: 'TTS_NETWORK_ERROR',
    provider,
  });
}

async function getBhashiniTtsConfig(sourceLanguage, gender, timeoutMs, fetchImpl) {
  const cacheKey = `${sourceLanguage}:${gender}`;
  const cached = bhashiniTtsCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.value;
  }

  const userID = process.env.BHASHINI_USER_ID?.trim();
  const ulcaApiKey = process.env.BHASHINI_API_KEY?.trim();
  if (!userID || !ulcaApiKey) {
    throw new TtsServiceError(
      'BHASHINI credentials are missing. Set BHASHINI_USER_ID and BHASHINI_API_KEY.',
      { statusCode: 500, code: 'MISSING_CREDENTIALS', provider: 'bhashini' }
    );
  }

  const configUrl = process.env.BHASHINI_CONFIG_URL?.trim() || BHASHINI_DEFAULT_CONFIG_URL;
  const response = await fetchImpl(configUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      userID,
      ulcaApiKey,
    },
    body: JSON.stringify({
      pipelineTasks: [
        {
          taskType: 'tts',
          config: {
            language: { sourceLanguage },
            gender,
          },
        },
      ],
      pipelineRequestConfig: { hardwareId: '' },
    }),
    signal: AbortSignal.timeout(timeoutMs),
  });

  if (!response.ok) {
    throw new TtsServiceError(`BHASHINI TTS config failed with HTTP ${response.status}.`, {
      statusCode: response.status === 429 ? 429 : 502,
      code: 'BHASHINI_CONFIG_FAILED',
      provider: 'bhashini',
    });
  }

  const data = await response.json();
  const ttsTaskConfig = data?.pipelineResponseConfig?.find((item) => item.taskType === 'tts');
  const serviceId = ttsTaskConfig?.config?.[0]?.serviceId;
  const endpoint = data?.pipelineInferenceAPIEndPoint;
  const callbackUrl = endpoint?.callbackUrl;
  const authHeaderName = endpoint?.inferenceApiKey?.name || 'Authorization';
  const authHeaderValue = endpoint?.inferenceApiKey?.value;

  if (!serviceId || !callbackUrl || !authHeaderValue) {
    throw new TtsServiceError('BHASHINI config response missing TTS service details.', {
      statusCode: 502,
      code: 'BHASHINI_INVALID_CONFIG',
      provider: 'bhashini',
    });
  }

  const value = { serviceId, callbackUrl, authHeaderName, authHeaderValue };
  bhashiniTtsCache.set(cacheKey, { value, expiresAt: Date.now() + BHASHINI_CACHE_TTL_MS });
  return value;
}

async function synthesizeWithBhashini({
  text,
  language,
  gender,
  samplingRate,
  timeoutMs,
  fetchImpl,
}) {
  const cfg = await getBhashiniTtsConfig(language, gender, timeoutMs, fetchImpl);

  const response = await fetchImpl(cfg.callbackUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      [cfg.authHeaderName]: cfg.authHeaderValue,
    },
    body: JSON.stringify({
      pipelineTasks: [
        {
          taskType: 'tts',
          config: {
            language: { sourceLanguage: language },
            serviceId: cfg.serviceId,
            gender,
            samplingRate,
          },
        },
      ],
      inputData: {
        input: [{ source: text }],
      },
    }),
    signal: AbortSignal.timeout(timeoutMs),
  });

  if (!response.ok) {
    throw new TtsServiceError(`BHASHINI TTS inference failed with HTTP ${response.status}.`, {
      statusCode: response.status === 429 ? 429 : 502,
      code: 'BHASHINI_TTS_FAILED',
      provider: 'bhashini',
    });
  }

  const data = await response.json();
  const audioContent = data?.pipelineResponse?.[0]?.audio?.[0]?.audioContent;
  return {
    audio: decodeAndValidateAudioBase64(audioContent, 'bhashini'),
    provider: 'bhashini-tts',
    voice: gender,
    requestId: null,
  };
}

async function synthesizeWithSarvam({ text, language, speaker, timeoutMs, fetchImpl }) {
  const apiKey = process.env.SARVAM_API_KEY?.trim();
  if (!apiKey) {
    throw new TtsServiceError('Sarvam AI credentials are missing. Set SARVAM_API_KEY.', {
      statusCode: 500,
      code: 'MISSING_CREDENTIALS',
      provider: 'sarvam',
    });
  }

  const selectedSpeaker = speaker || process.env.SARVAM_TTS_SPEAKER?.trim() || 'shubh';
  const response = await fetchImpl(SARVAM_TTS_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'api-subscription-key': apiKey,
    },
    body: JSON.stringify({
      text,
      language_code: SARVAM_LANG_CODES[language],
      model: process.env.SARVAM_TTS_MODEL?.trim() || 'bulbul:v4-flash',
      speaker: selectedSpeaker,
    }),
    signal: AbortSignal.timeout(timeoutMs),
  });

  if (!response.ok) {
    throw new TtsServiceError(`Sarvam AI TTS failed with HTTP ${response.status}.`, {
      statusCode: response.status === 429 ? 429 : 502,
      code: 'SARVAM_TTS_FAILED',
      provider: 'sarvam',
    });
  }

  const data = await response.json();
  const audioBase64 = Array.isArray(data?.audios) ? data.audios[0] : null;
  return {
    audio: decodeAndValidateAudioBase64(audioBase64, 'sarvam'),
    provider: 'sarvam-bulbul',
    voice: selectedSpeaker,
    requestId: data.request_id || null,
  };
}

function buildAudioResponse({
  text,
  language,
  gender,
  voice,
  audio,
  provider,
  isMock,
  isRealSpeech,
  message,
  requestId = null,
  fallbackReason = null,
}) {
  const meta = getLanguageMetadata(language);
  const { audioId, expiresAt } = storeTemporaryAudio(audio.buffer, audio.mimeType);

  return {
    text,
    language: meta.code,
    speechCode: meta.speechCode,
    voice,
    gender,
    mimeType: audio.mimeType,
    audioFormat: audio.audioFormat,
    byteLength: audio.buffer.length,
    audioBase64: audio.base64,
    audioUrl: `data:${audio.mimeType};base64,${audio.base64}`,
    temporaryAudioPath: `/api/voice/audio/${audioId}`,
    audioId,
    expiresAt,
    provider,
    isMock,
    isRealSpeech,
    inDevelopment: false,
    requestId,
    ...(fallbackReason ? { fallbackReason } : {}),
    message,
  };
}

function synthesizeMockAudio({ text, language, gender, fallbackReason = null }) {
  const frequencyHz = MOCK_LANGUAGE_TONES_HZ[language] || 440.0;
  const buffer = generateMockToneWavBuffer({ frequencyHz, durationSec: 0.25 });

  return buildAudioResponse({
    text,
    language,
    gender,
    voice: 'mock-chime',
    audio: {
      buffer,
      base64: buffer.toString('base64'),
      mimeType: 'audio/wav',
      audioFormat: 'wav',
    },
    provider: 'mock-tts-tone',
    isMock: true,
    isRealSpeech: false,
    fallbackReason,
    message:
      'Generated mock WAV tone for development (not real spoken speech). Browser speechSynthesis or live TTS API should be used for real speech.',
  });
}

/**
 * Converts text into playable speech audio in the requested language.
 */
export async function synthesizeSpeech({
  text = '',
  language = 'en',
  voice,
  speaker,
  gender = 'female',
  samplingRate = 16000,
  provider,
  timeoutMs = DEFAULT_REQUEST_TIMEOUT_MS,
  fallbackOnError = false,
  fetchImpl = globalThis.fetch,
} = {}) {
  if (typeof text !== 'string' || !text.trim()) {
    throw new TtsServiceError('Text is required for speech synthesis.', {
      statusCode: 400,
      code: 'EMPTY_TEXT',
    });
  }

  const trimmedText = text.trim();
  if (trimmedText.length > MAX_TTS_CHARS) {
    throw new TtsServiceError(
      `Text exceeds maximum TTS length of ${MAX_TTS_CHARS} characters.`,
      { statusCode: 400, code: 'TEXT_TOO_LONG' }
    );
  }

  const normalizedLang = validateTtsLanguage(language);
  const normalizedGender = gender === 'male' ? 'male' : 'female';
  const activeProvider = resolveTtsProvider(provider);

  if (activeProvider === 'mock') {
    return synthesizeMockAudio({
      text: trimmedText,
      language: normalizedLang,
      gender: normalizedGender,
    });
  }

  try {
    const result =
      activeProvider === 'bhashini'
        ? await synthesizeWithBhashini({
            text: trimmedText,
            language: normalizedLang,
            gender: normalizedGender,
            samplingRate,
            timeoutMs,
            fetchImpl,
          })
        : await synthesizeWithSarvam({
            text: trimmedText,
            language: normalizedLang,
            speaker: speaker || voice,
            timeoutMs,
            fetchImpl,
          });

    return buildAudioResponse({
      text: trimmedText,
      language: normalizedLang,
      gender: normalizedGender,
      voice: result.voice,
      audio: result.audio,
      provider: result.provider,
      isMock: false,
      isRealSpeech: true,
      requestId: result.requestId,
      message: `Synthesized speech using ${result.provider}.`,
    });
  } catch (rawError) {
    const error = normalizeFetchError(rawError, activeProvider, timeoutMs);
    console.error(`[TTS:${activeProvider}] Error:`, error.message);

    if (fallbackOnError) {
      return synthesizeMockAudio({
        text: trimmedText,
        language: normalizedLang,
        gender: normalizedGender,
        fallbackReason: error.message,
      });
    }

    throw error;
  }
}
