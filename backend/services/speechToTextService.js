/**
 * Modular Speech-to-Text (STT) Service for Pushkara Mitra.
 * Supports:
 * 1. BHASHINI ULCA ASR pipeline (when BHASHINI_API_KEY + BHASHINI_USER_ID are set)
 * 2. Sarvam AI Saaras ASR (when SARVAM_API_KEY is set)
 * 3. Mock / Client-transcript fallback (immediate local testing without API keys)
 */

const DEFAULT_MAX_AUDIO_BYTES = 10 * 1024 * 1024; // 10 MB
const DEFAULT_REQUEST_TIMEOUT_MS = 20000;
const BHASHINI_DEFAULT_CONFIG_URL =
  'https://meity-auth.ulcacontrib.org/ulca/apis/v0/model/getModelsPipeline';
const SARVAM_STT_URL = 'https://api.sarvam.ai/speech-to-text';

const SUPPORTED_AUDIO_FORMATS = new Map([
  ['audio/wav', { format: 'wav', ext: 'wav', bhashiniFormat: 'wav' }],
  ['audio/wave', { format: 'wav', ext: 'wav', bhashiniFormat: 'wav' }],
  ['audio/x-wav', { format: 'wav', ext: 'wav', bhashiniFormat: 'wav' }],
  ['audio/flac', { format: 'flac', ext: 'flac', bhashiniFormat: 'flac' }],
  ['audio/x-flac', { format: 'flac', ext: 'flac', bhashiniFormat: 'flac' }],
  ['audio/mpeg', { format: 'mp3', ext: 'mp3', bhashiniFormat: 'mp3' }],
  ['audio/mp3', { format: 'mp3', ext: 'mp3', bhashiniFormat: 'mp3' }],
  ['audio/webm', { format: 'webm', ext: 'webm', bhashiniFormat: null }],
  ['audio/ogg', { format: 'ogg', ext: 'ogg', bhashiniFormat: null }],
  ['audio/opus', { format: 'opus', ext: 'opus', bhashiniFormat: null }],
  ['audio/mp4', { format: 'm4a', ext: 'm4a', bhashiniFormat: null }],
  ['audio/m4a', { format: 'm4a', ext: 'm4a', bhashiniFormat: null }],
  ['audio/aac', { format: 'aac', ext: 'aac', bhashiniFormat: null }],
]);

const EXTENSION_TO_MIME = new Map([
  ['.wav', 'audio/wav'],
  ['.flac', 'audio/flac'],
  ['.mp3', 'audio/mpeg'],
  ['.webm', 'audio/webm'],
  ['.ogg', 'audio/ogg'],
  ['.opus', 'audio/opus'],
  ['.m4a', 'audio/mp4'],
  ['.mp4', 'audio/mp4'],
  ['.aac', 'audio/aac'],
]);

const LANGUAGE_MAP = {
  te: { code: 'te', speechCode: 'te-IN', bhashiniCode: 'te', sarvamCode: 'te-IN' },
  hi: { code: 'hi', speechCode: 'hi-IN', bhashiniCode: 'hi', sarvamCode: 'hi-IN' },
  ta: { code: 'ta', speechCode: 'ta-IN', bhashiniCode: 'ta', sarvamCode: 'ta-IN' },
  or: { code: 'or', speechCode: 'or-IN', bhashiniCode: 'or', sarvamCode: 'od-IN' },
  en: { code: 'en', speechCode: 'en-IN', bhashiniCode: 'en', sarvamCode: 'en-IN' },
};

const MOCK_SAMPLE_TRANSCRIPTS = {
  te: 'తాగునీరు ఎక్కడ దొరుకుతుంది?',
  hi: 'पीने का पानी कहाँ मिलेगा?',
  ta: 'குடிநீர் எங்கே கிடைக்கும்?',
  or: 'ପିଇବା ପାଣି କେଉଁଠି ମିଳିବ?',
  en: 'Where can pilgrims find drinking water?',
};

// Short-lived cache for BHASHINI pipeline config (keyed by source language)
const bhashiniConfigCache = new Map();
const BHASHINI_CACHE_TTL_MS = 10 * 60 * 1000;

/**
 * Custom error for STT validation and upstream provider failures.
 */
export class SttServiceError extends Error {
  constructor(message, { statusCode = 500, code = 'STT_ERROR', provider = 'stt' } = {}) {
    super(message);
    this.name = 'SttServiceError';
    this.statusCode = statusCode;
    this.code = code;
    this.provider = provider;
  }
}

/**
 * Normalizes a language tag (e.g., "te-IN", "od-IN", "TE", "auto") into app canonical form.
 */
export function normalizeSttLanguage(language = 'en') {
  const raw = String(language || '').trim().toLowerCase();
  if (!raw || raw === 'auto' || raw === 'unknown') {
    return 'auto';
  }
  if (raw === 'od' || raw === 'od-in' || raw === 'or-in' || raw === 'odia' || raw === 'oriya') {
    return 'or';
  }
  const base = raw.split('-')[0];
  if (LANGUAGE_MAP[base]) {
    return base;
  }
  throw new SttServiceError(
    `Unsupported language "${language}" for STT. Supported languages: te, hi, ta, or, en, or auto.`,
    { statusCode: 400, code: 'UNSUPPORTED_LANGUAGE' }
  );
}

/**
 * Selects active STT provider based on env config or explicit override.
 */
export function resolveSttProvider(preferredProvider) {
  const explicit = String(
    preferredProvider || process.env.STT_PROVIDER || process.env.VOICE_PROVIDER || ''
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

/**
 * Extracts and validates audio bytes, MIME type, and size limits.
 */
export function parseAndValidateAudio({
  audioBuffer,
  audioBase64,
  mimeType = '',
  fileName = '',
  maxBytes,
} = {}) {
  const maxAudioBytes = Number(maxBytes || process.env.MAX_AUDIO_SIZE_BYTES) || DEFAULT_MAX_AUDIO_BYTES;

  let resolvedMime = String(mimeType || '').split(';')[0].trim().toLowerCase();
  let rawBase64 = audioBase64 ? String(audioBase64).trim() : '';

  if (rawBase64.startsWith('data:')) {
    const match = /^data:([^;,]+)(?:;[^,]*)?,(.*)$/s.exec(rawBase64);
    if (!match) {
      throw new SttServiceError('Invalid audio data URI format.', {
        statusCode: 400,
        code: 'INVALID_AUDIO_DATA_URI',
      });
    }
    if (!resolvedMime) {
      resolvedMime = match[1].trim().toLowerCase();
    }
    rawBase64 = match[2].trim();
  }

  if (!resolvedMime && fileName) {
    const extMatch = /(\.[a-z0-9]+)$/i.exec(String(fileName).trim());
    if (extMatch) {
      resolvedMime = EXTENSION_TO_MIME.get(extMatch[1].toLowerCase()) || '';
    }
  }

  let buffer = null;
  if (audioBuffer !== undefined && audioBuffer !== null) {
    buffer = Buffer.isBuffer(audioBuffer) ? audioBuffer : Buffer.from(audioBuffer);
  } else if (rawBase64) {
    buffer = Buffer.from(rawBase64, 'base64');
  }

  if (!buffer || buffer.length === 0) {
    throw new SttServiceError('Audio input is empty or missing.', {
      statusCode: 400,
      code: 'EMPTY_AUDIO',
    });
  }

  if (buffer.length > maxAudioBytes) {
    throw new SttServiceError(
      `Audio file exceeds maximum allowed size of ${Math.round(maxAudioBytes / (1024 * 1024))} MB.`,
      { statusCode: 413, code: 'AUDIO_TOO_LARGE' }
    );
  }

  const formatMeta = SUPPORTED_AUDIO_FORMATS.get(resolvedMime);
  if (!formatMeta) {
    throw new SttServiceError(
      `Unsupported audio format "${resolvedMime || 'unknown'}". Supported formats: wav, flac, mp3, webm, ogg, opus, m4a, aac.`,
      { statusCode: 400, code: 'UNSUPPORTED_AUDIO_FORMAT' }
    );
  }

  return {
    buffer,
    mimeType: resolvedMime,
    audioFormat: formatMeta.format,
    bhashiniFormat: formatMeta.bhashiniFormat,
    fileName: fileName || `audio.${formatMeta.ext}`,
    bytesReceived: buffer.length,
  };
}

async function getBhashiniAsrPipelineConfig(sourceLanguage, fetchImpl) {
  const cached = bhashiniConfigCache.get(sourceLanguage);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.value;
  }

  const userID = process.env.BHASHINI_USER_ID?.trim();
  const ulcaApiKey = process.env.BHASHINI_API_KEY?.trim();
  if (!userID || !ulcaApiKey) {
    throw new SttServiceError(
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
          taskType: 'asr',
          config: {
            language: { sourceLanguage },
          },
        },
      ],
      pipelineRequestConfig: {
        hardwareId: '',
      },
    }),
    signal: AbortSignal.timeout(DEFAULT_REQUEST_TIMEOUT_MS),
  });

  if (!response.ok) {
    throw new SttServiceError(`BHASHINI config request failed with HTTP ${response.status}.`, {
      statusCode: 502,
      code: 'BHASHINI_CONFIG_FAILED',
      provider: 'bhashini',
    });
  }

  const data = await response.json();
  const asrTaskConfig = data?.pipelineResponseConfig?.find((item) => item.taskType === 'asr');
  const serviceId = asrTaskConfig?.config?.[0]?.serviceId;
  const endpoint = data?.pipelineInferenceAPIEndPoint;
  const callbackUrl = endpoint?.callbackUrl;
  const authHeaderName = endpoint?.inferenceApiKey?.name || 'Authorization';
  const authHeaderValue = endpoint?.inferenceApiKey?.value;

  if (!serviceId || !callbackUrl || !authHeaderValue) {
    throw new SttServiceError('BHASHINI config response did not include ASR service details.', {
      statusCode: 502,
      code: 'BHASHINI_INVALID_CONFIG',
      provider: 'bhashini',
    });
  }

  const value = { serviceId, callbackUrl, authHeaderName, authHeaderValue };
  bhashiniConfigCache.set(sourceLanguage, {
    value,
    expiresAt: Date.now() + BHASHINI_CACHE_TTL_MS,
  });
  return value;
}

async function transcribeWithBhashini({ audio, language, samplingRate = 16000, fetchImpl }) {
  if (!audio.bhashiniFormat) {
    throw new SttServiceError(
      `BHASHINI ASR requires wav, flac, or mp3 audio (received "${audio.audioFormat}").`,
      { statusCode: 400, code: 'BHASHINI_UNSUPPORTED_FORMAT', provider: 'bhashini' }
    );
  }

  const targetLang = language === 'auto' ? 'te' : language;
  const bhashiniLang = LANGUAGE_MAP[targetLang].bhashiniCode;
  const config = await getBhashiniAsrPipelineConfig(bhashiniLang, fetchImpl);

  const response = await fetchImpl(config.callbackUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      [config.authHeaderName]: config.authHeaderValue,
    },
    body: JSON.stringify({
      pipelineTasks: [
        {
          taskType: 'asr',
          config: {
            language: { sourceLanguage: bhashiniLang },
            serviceId: config.serviceId,
            audioFormat: audio.bhashiniFormat,
            samplingRate,
          },
        },
      ],
      inputData: {
        audio: [{ audioContent: audio.buffer.toString('base64') }],
      },
    }),
    signal: AbortSignal.timeout(DEFAULT_REQUEST_TIMEOUT_MS),
  });

  if (!response.ok) {
    throw new SttServiceError(`BHASHINI inference failed with HTTP ${response.status}.`, {
      statusCode: 502,
      code: 'BHASHINI_INFERENCE_FAILED',
      provider: 'bhashini',
    });
  }

  const data = await response.json();
  const transcript = data?.pipelineResponse?.[0]?.output?.[0]?.source;
  if (typeof transcript !== 'string') {
    throw new SttServiceError('BHASHINI ASR response did not contain a transcript.', {
      statusCode: 502,
      code: 'BHASHINI_INVALID_RESPONSE',
      provider: 'bhashini',
    });
  }

  return {
    transcript: transcript.trim(),
    language: targetLang,
    speechCode: LANGUAGE_MAP[targetLang].speechCode,
    provider: 'bhashini-asr',
    isMock: false,
    inDevelopment: false,
    audioFormat: audio.audioFormat,
    bytesReceived: audio.bytesReceived,
  };
}

async function transcribeWithSarvam({ audio, language, fetchImpl }) {
  const apiKey = process.env.SARVAM_API_KEY?.trim();
  if (!apiKey) {
    throw new SttServiceError('Sarvam AI credentials are missing. Set SARVAM_API_KEY.', {
      statusCode: 500,
      code: 'MISSING_CREDENTIALS',
      provider: 'sarvam',
    });
  }

  const sarvamLang = language === 'auto' ? 'unknown' : LANGUAGE_MAP[language].sarvamCode;
  const formData = new FormData();
  formData.append('file', new Blob([audio.buffer], { type: audio.mimeType }), audio.fileName);
  formData.append('model', process.env.SARVAM_STT_MODEL?.trim() || 'saaras:v4');
  formData.append('language_code', sarvamLang);

  const response = await fetchImpl(SARVAM_STT_URL, {
    method: 'POST',
    headers: {
      'api-subscription-key': apiKey,
    },
    body: formData,
    signal: AbortSignal.timeout(DEFAULT_REQUEST_TIMEOUT_MS),
  });

  if (!response.ok) {
    throw new SttServiceError(`Sarvam AI STT request failed with HTTP ${response.status}.`, {
      statusCode: 502,
      code: 'SARVAM_STT_FAILED',
      provider: 'sarvam',
    });
  }

  const data = await response.json();
  if (typeof data?.transcript !== 'string') {
    throw new SttServiceError('Sarvam AI STT response did not contain a transcript.', {
      statusCode: 502,
      code: 'SARVAM_INVALID_RESPONSE',
      provider: 'sarvam',
    });
  }

  const detectedLang = data.language_code
    ? normalizeSttLanguage(data.language_code)
    : language === 'auto'
      ? 'en'
      : language;

  return {
    transcript: data.transcript.trim(),
    language: detectedLang,
    speechCode: LANGUAGE_MAP[detectedLang]?.speechCode || 'en-IN',
    provider: 'sarvam-saaras',
    isMock: false,
    inDevelopment: false,
    audioFormat: audio.audioFormat,
    bytesReceived: audio.bytesReceived,
    requestId: data.request_id || null,
  };
}

function transcribeWithMock({ audio, language, mockTranscript }) {
  const resolvedLang = language === 'auto' ? 'te' : language;
  const transcript =
    typeof mockTranscript === 'string' && mockTranscript.trim()
      ? mockTranscript.trim()
      : MOCK_SAMPLE_TRANSCRIPTS[resolvedLang] || MOCK_SAMPLE_TRANSCRIPTS.en;

  return {
    transcript,
    language: resolvedLang,
    speechCode: LANGUAGE_MAP[resolvedLang]?.speechCode || 'en-IN',
    provider: 'mock-stt',
    isMock: true,
    inDevelopment: false,
    audioFormat: audio.audioFormat,
    bytesReceived: audio.bytesReceived,
    message: 'Transcribed using mock STT fallback (no live STT API credentials configured).',
  };
}

/**
 * Clears cached BHASHINI pipeline configurations (useful in tests).
 */
export function clearSttCache() {
  bhashiniConfigCache.clear();
}

/**
 * Converts spoken audio (or backward-compatible client transcript) into text.
 */
export async function transcribeSpeech({
  audioBuffer,
  audioBase64,
  mimeType,
  fileName,
  transcript,
  language = 'en',
  samplingRate = 16000,
  provider,
  mockTranscript,
  fallbackOnError = false,
  fetchImpl = globalThis.fetch,
} = {}) {
  const normalizedLang = normalizeSttLanguage(language);

  // Backward-compatible path when browser Web Speech API already produced a transcript
  const hasAudio = Boolean(audioBuffer || audioBase64);
  if (!hasAudio && typeof transcript === 'string' && transcript.trim()) {
    const fallbackLang = normalizedLang === 'auto' ? 'en' : normalizedLang;
    return {
      transcript: transcript.trim(),
      language: fallbackLang,
      speechCode: LANGUAGE_MAP[fallbackLang].speechCode,
      provider: 'client-transcript-fallback',
      isMock: true,
      inDevelopment: false,
      message: 'Accepted transcript from client/browser fallback.',
    };
  }

  const audio = parseAndValidateAudio({ audioBuffer, audioBase64, mimeType, fileName });
  const activeProvider = resolveSttProvider(provider);

  if (activeProvider === 'mock') {
    return transcribeWithMock({ audio, language: normalizedLang, mockTranscript });
  }

  try {
    if (activeProvider === 'bhashini') {
      return await transcribeWithBhashini({
        audio,
        language: normalizedLang,
        samplingRate,
        fetchImpl,
      });
    }
    return await transcribeWithSarvam({
      audio,
      language: normalizedLang,
      fetchImpl,
    });
  } catch (error) {
    console.error(`[STT:${activeProvider}] Transcription error:`, error.message);

    if (fallbackOnError) {
      const mockResult = transcribeWithMock({ audio, language: normalizedLang, mockTranscript });
      return {
        ...mockResult,
        fallbackReason: error.message,
      };
    }

    if (error instanceof SttServiceError) {
      throw error;
    }
    throw new SttServiceError(`STT provider "${activeProvider}" failed: ${error.message}`, {
      statusCode: 502,
      code: 'STT_PROVIDER_FAILURE',
      provider: activeProvider,
    });
  }
}
