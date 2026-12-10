import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const LANGUAGES_PATH = path.resolve(__dirname, '../data/languages.json');
const LANGUAGES = JSON.parse(fs.readFileSync(LANGUAGES_PATH, 'utf-8'));

const DEFAULT_REQUEST_TIMEOUT_MS = 10000;
const SARVAM_LID_URL = 'https://api.sarvam.ai/text-lid';
const BHASHINI_DEFAULT_CONFIG_URL =
  'https://meity-auth.ulcacontrib.org/ulca/apis/v0/model/getModelsPipeline';

export const TARGET_VOICE_LANGUAGES = ['te', 'hi', 'ta', 'or', 'en'];

const LANGUAGE_ALIASES = new Map([
  ['te', 'te'],
  ['te-in', 'te'],
  ['telugu', 'te'],
  ['hi', 'hi'],
  ['hi-in', 'hi'],
  ['hindi', 'hi'],
  ['ta', 'ta'],
  ['ta-in', 'ta'],
  ['tamil', 'ta'],
  ['or', 'or'],
  ['or-in', 'or'],
  ['od', 'or'],
  ['od-in', 'or'],
  ['odia', 'or'],
  ['oriya', 'or'],
  ['en', 'en'],
  ['en-in', 'en'],
  ['en-us', 'en'],
  ['en-gb', 'en'],
  ['english', 'en'],
  ['kn', 'kn'],
  ['kn-in', 'kn'],
  ['kannada', 'kn'],
  ['mr', 'mr'],
  ['mr-in', 'mr'],
  ['marathi', 'mr'],
]);

const SCRIPT_PATTERNS = [
  { code: 'te', script: 'Telu', regex: /[\u0C00-\u0C7F]/g },
  { code: 'hi', script: 'Deva', regex: /[\u0900-\u097F]/g },
  { code: 'ta', script: 'Taml', regex: /[\u0B80-\u0BFF]/g },
  { code: 'or', script: 'Orya', regex: /[\u0B00-\u0B7F]/g },
  { code: 'kn', script: 'Knda', regex: /[\u0C80-\u0CFF]/g },
  { code: 'en', script: 'Latn', regex: /[A-Za-z]/g },
];

/**
 * Returns all language metadata entries from languages.json.
 */
export function getSupportedLanguages() {
  return LANGUAGES;
}

/**
 * Checks whether a language code exists in languages.json.
 */
export function isSupportedLanguage(code) {
  const normalized = normalizeLanguageCode(code);
  return Boolean(normalized && LANGUAGES.some((lang) => lang.code === normalized));
}

/**
 * Checks whether a code is one of the 5 core voice assistant languages (te, hi, ta, or, en).
 */
export function isTargetVoiceLanguage(code) {
  const normalized = normalizeLanguageCode(code);
  return Boolean(normalized && TARGET_VOICE_LANGUAGES.includes(normalized));
}

/**
 * Normalizes variants like "te-IN", "od-IN", "Telugu", "EN" into canonical ISO codes.
 * Returns null for empty, "auto"/"unknown", or unrecognized codes.
 */
export function normalizeLanguageCode(code) {
  const raw = String(code || '').trim().toLowerCase();
  if (!raw || raw === 'auto' || raw === 'unknown') {
    return null;
  }
  if (LANGUAGE_ALIASES.has(raw)) {
    return LANGUAGE_ALIASES.get(raw);
  }
  const base = raw.split('-')[0];
  return LANGUAGE_ALIASES.get(base) || null;
}

/**
 * Looks up metadata (name, nativeName, speechCode) for a language code.
 */
export function getLanguageMetadata(code) {
  const normalized = normalizeLanguageCode(code) || 'en';
  return (
    LANGUAGES.find((lang) => lang.code === normalized) || {
      code: 'en',
      name: 'English',
      nativeName: 'English',
      speechCode: 'en-IN',
      supported: true,
    }
  );
}

function resolvePreferredFallback(preferredLanguage) {
  const normalized = normalizeLanguageCode(preferredLanguage);
  if (normalized && TARGET_VOICE_LANGUAGES.includes(normalized)) {
    return normalized;
  }
  return 'en';
}

function analyzeScriptDistribution(text) {
  const counts = [];
  let totalMatchedChars = 0;

  for (const entry of SCRIPT_PATTERNS) {
    const matches = text.match(entry.regex);
    const count = matches ? matches.length : 0;
    if (count > 0) {
      counts.push({ code: entry.code, script: entry.script, count });
      totalMatchedChars += count;
    }
  }

  counts.sort((a, b) => b.count - a.count);
  return { counts, totalMatchedChars };
}

function detectLocally(text, preferredLanguage, sttDetectedLanguage) {
  const trimmed = String(text || '').trim();
  const safePreferred = resolvePreferredFallback(preferredLanguage);
  const normalizedStt = normalizeLanguageCode(sttDetectedLanguage);
  const validStt =
    normalizedStt && TARGET_VOICE_LANGUAGES.includes(normalizedStt) ? normalizedStt : null;

  if (!trimmed) {
    const meta = getLanguageMetadata(validStt || safePreferred);
    return {
      language: meta.code,
      speechCode: meta.speechCode,
      name: meta.name,
      script: null,
      confidence: 0,
      uncertain: true,
      supported: true,
      provider: 'local-script-detector',
      isMock: true,
      reason: 'Empty text input; fell back to preferred/default language.',
    };
  }

  const { counts, totalMatchedChars } = analyzeScriptDistribution(trimmed);

  // Only numbers, punctuation, or emojis (no letters in supported scripts)
  if (totalMatchedChars === 0) {
    const hasForeignLetters = /\p{L}/u.test(trimmed);
    const fallbackCode = validStt || safePreferred;
    const meta = getLanguageMetadata(fallbackCode);
    return {
      language: meta.code,
      speechCode: meta.speechCode,
      name: meta.name,
      script: 'Unknown',
      confidence: 0.1,
      uncertain: true,
      supported: !hasForeignLetters,
      provider: 'local-script-detector',
      isMock: true,
      reason: hasForeignLetters
        ? 'Input contains an unsupported script; fell back safely.'
        : 'Input contains no alphabetic characters; fell back safely.',
    };
  }

  // Prefer native Indic script over incidental Latin characters in code-mixed queries
  const indicWinner = counts.find((item) => item.code !== 'en');
  if (indicWinner) {
    if (!TARGET_VOICE_LANGUAGES.includes(indicWinner.code)) {
      const meta = getLanguageMetadata(safePreferred);
      return {
        language: meta.code,
        speechCode: meta.speechCode,
        name: meta.name,
        script: indicWinner.script,
        confidence: 0.3,
        uncertain: true,
        supported: false,
        provider: 'local-script-detector',
        isMock: true,
        reason: `Detected script "${indicWinner.script}" (${indicWinner.code}), which is outside the 5 target voice languages; fell back safely.`,
      };
    }

    const ratio = indicWinner.count / totalMatchedChars;
    const meta = getLanguageMetadata(indicWinner.code);
    return {
      language: meta.code,
      speechCode: meta.speechCode,
      name: meta.name,
      script: indicWinner.script,
      confidence: Number(Math.min(0.99, 0.65 + ratio * 0.34).toFixed(2)),
      uncertain: ratio < 0.3,
      supported: true,
      provider: 'local-script-detector',
      isMock: true,
      reason: 'Detected from Unicode script characters.',
    };
  }

  // Latin script: trust STT language hint if it came from a non-English audio detection
  if (validStt && validStt !== 'en') {
    const meta = getLanguageMetadata(validStt);
    return {
      language: meta.code,
      speechCode: meta.speechCode,
      name: meta.name,
      script: 'Latn',
      confidence: 0.7,
      uncertain: true,
      supported: true,
      provider: 'stt-hint-fallback',
      isMock: true,
      reason: 'Latin-script text paired with STT language detection.',
    };
  }

  const enMeta = getLanguageMetadata('en');
  const isVeryShort = trimmed.length < 3;
  return {
    language: enMeta.code,
    speechCode: enMeta.speechCode,
    name: enMeta.name,
    script: 'Latn',
    confidence: isVeryShort ? 0.45 : 0.85,
    uncertain: isVeryShort,
    supported: true,
    provider: 'local-script-detector',
    isMock: true,
    reason: isVeryShort
      ? 'Text is very short; Latin script tentatively classified as English.'
      : 'Detected Latin script; classified as English.',
  };
}

async function detectWithSarvam(text, fetchImpl) {
  const apiKey = process.env.SARVAM_API_KEY?.trim();
  const response = await fetchImpl(SARVAM_LID_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'api-subscription-key': apiKey,
    },
    body: JSON.stringify({ input: String(text).slice(0, 1000) }),
    signal: AbortSignal.timeout(DEFAULT_REQUEST_TIMEOUT_MS),
  });

  if (!response.ok) {
    throw new Error(`Sarvam text-lid failed with HTTP ${response.status}`);
  }

  const data = await response.json();
  const normalized = normalizeLanguageCode(data?.language_code);
  const supported = Boolean(normalized && TARGET_VOICE_LANGUAGES.includes(normalized));
  if (!normalized || !supported) {
    return null;
  }

  const meta = getLanguageMetadata(normalized);
  return {
    language: meta.code,
    speechCode: meta.speechCode,
    name: meta.name,
    script: data.script_code || null,
    confidence: 0.92,
    uncertain: false,
    supported: true,
    provider: 'sarvam-text-lid',
    isMock: false,
    reason: 'Detected via Sarvam AI text-lid API.',
  };
}

async function detectWithBhashini(text, fetchImpl) {
  const userID = process.env.BHASHINI_USER_ID?.trim();
  const ulcaApiKey = process.env.BHASHINI_API_KEY?.trim();
  const configUrl = process.env.BHASHINI_CONFIG_URL?.trim() || BHASHINI_DEFAULT_CONFIG_URL;

  const configResp = await fetchImpl(configUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      userID,
      ulcaApiKey,
    },
    body: JSON.stringify({
      pipelineTasks: [{ taskType: 'txt-lang-detection', config: {} }],
      pipelineRequestConfig: { hardwareId: '' },
    }),
    signal: AbortSignal.timeout(DEFAULT_REQUEST_TIMEOUT_MS),
  });

  if (!configResp.ok) {
    throw new Error(`BHASHINI config request failed with HTTP ${configResp.status}`);
  }

  const configData = await configResp.json();
  const taskCfg = configData?.pipelineResponseConfig?.find(
    (item) => item.taskType === 'txt-lang-detection'
  );
  const serviceId = taskCfg?.config?.[0]?.serviceId;
  const endpoint = configData?.pipelineInferenceAPIEndPoint;
  const callbackUrl = endpoint?.callbackUrl;
  const authHeaderName = endpoint?.inferenceApiKey?.name || 'Authorization';
  const authHeaderValue = endpoint?.inferenceApiKey?.value;

  if (!callbackUrl || !authHeaderValue) {
    throw new Error('BHASHINI config response missing txt-lang-detection endpoint details');
  }

  const inferenceResp = await fetchImpl(callbackUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      [authHeaderName]: authHeaderValue,
    },
    body: JSON.stringify({
      pipelineTasks: [
        {
          taskType: 'txt-lang-detection',
          config: serviceId ? { serviceId } : {},
        },
      ],
      inputData: {
        input: [{ source: String(text) }],
      },
    }),
    signal: AbortSignal.timeout(DEFAULT_REQUEST_TIMEOUT_MS),
  });

  if (!inferenceResp.ok) {
    throw new Error(`BHASHINI txt-lang-detection failed with HTTP ${inferenceResp.status}`);
  }

  const inferenceData = await inferenceResp.json();
  const prediction = inferenceData?.pipelineResponse?.[0]?.output?.[0]?.langPrediction?.[0];
  const normalized = normalizeLanguageCode(prediction?.langCode);
  if (!normalized || !TARGET_VOICE_LANGUAGES.includes(normalized)) {
    return null;
  }

  const meta = getLanguageMetadata(normalized);
  const score = typeof prediction?.langScore === 'number' ? prediction.langScore : 0.9;
  return {
    language: meta.code,
    speechCode: meta.speechCode,
    name: meta.name,
    script: prediction?.scriptCode || null,
    confidence: Number(score.toFixed(2)),
    uncertain: score < 0.5,
    supported: true,
    provider: 'bhashini-txt-lang-detection',
    isMock: false,
    reason: 'Detected via BHASHINI text language detection API.',
  };
}

/**
 * Detects language across Telugu (te), Hindi (hi), Tamil (ta), Odia (or), and English (en).
 * Uses fast local Unicode script detection by default, with optional Sarvam/BHASHINI API lookup
 * when credentials are configured and text is non-empty.
 */
export async function detectLanguage({
  text = '',
  preferredLanguage = 'en',
  sttDetectedLanguage = null,
  provider,
  fetchImpl = globalThis.fetch,
} = {}) {
  const localResult = detectLocally(text, preferredLanguage, sttDetectedLanguage);
  const trimmed = String(text || '').trim();

  if (!trimmed) {
    return localResult;
  }

  const explicitProvider = String(provider || process.env.LID_PROVIDER || '')
    .trim()
    .toLowerCase();

  if (explicitProvider === 'local' || explicitProvider === 'mock') {
    return localResult;
  }

  const hasSarvam = Boolean(process.env.SARVAM_API_KEY?.trim());
  const hasBhashini = Boolean(
    process.env.BHASHINI_API_KEY?.trim() && process.env.BHASHINI_USER_ID?.trim()
  );

  // Use remote API if explicitly chosen, or when credentials exist and text is Latin/uncertain
  const shouldUseRemote =
    explicitProvider === 'sarvam' ||
    explicitProvider === 'bhashini' ||
    ((hasSarvam || hasBhashini) && (localResult.script === 'Latn' || localResult.uncertain));

  if (!shouldUseRemote) {
    return localResult;
  }

  const selectedRemote =
    explicitProvider === 'bhashini' || (!explicitProvider && hasBhashini && !hasSarvam)
      ? 'bhashini'
      : 'sarvam';

  try {
    const remoteResult =
      selectedRemote === 'bhashini'
        ? await detectWithBhashini(trimmed, fetchImpl)
        : await detectWithSarvam(trimmed, fetchImpl);

    if (remoteResult) {
      return remoteResult;
    }
  } catch (error) {
    console.warn(`[LanguageDetection:${selectedRemote}] Falling back to local detector:`, error.message);
  }

  return localResult;
}

/**
 * Synchronous lightweight Unicode script detection fallback (used by aiService.js).
 */
export function detectLanguageFallback(text = '', preferredLanguage = 'en') {
  if (/[\u0C00-\u0C7F]/.test(text)) return 'te';
  if (/[\u0900-\u097F]/.test(text)) return 'hi';
  if (/[\u0B80-\u0BFF]/.test(text)) return 'ta';
  if (/[\u0C80-\u0CFF]/.test(text)) return 'kn';
  if (/[\u0B00-\u0B7F]/.test(text)) return 'or';
  const normalizedPreferred = normalizeLanguageCode(preferredLanguage);
  return normalizedPreferred && isSupportedLanguage(normalizedPreferred)
    ? normalizedPreferred
    : 'en';
}
