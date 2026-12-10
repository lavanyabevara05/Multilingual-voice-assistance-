import { normalizeLanguageCode, TARGET_VOICE_LANGUAGES } from './languageService.js';

/**
 * Modular Translation Service for Pushkara Mitra.
 * Supports Telugu (te), Hindi (hi), Tamil (ta), Odia (or), and English (en) via:
 * 1. BHASHINI NMT pipeline (when BHASHINI_API_KEY + BHASHINI_USER_ID are set)
 * 2. Sarvam AI Mayura translation (when SARVAM_API_KEY is set)
 * 3. Mock translator fallback (clearly labeled for local development without API keys)
 */

const DEFAULT_REQUEST_TIMEOUT_MS = 15000;
const MAX_TRANSLATION_CHARS = 5000;
const BHASHINI_DEFAULT_CONFIG_URL =
  'https://meity-auth.ulcacontrib.org/ulca/apis/v0/model/getModelsPipeline';
const SARVAM_TRANSLATE_URL = 'https://api.sarvam.ai/translate';

const SARVAM_LANG_CODES = {
  te: 'te-IN',
  hi: 'hi-IN',
  ta: 'ta-IN',
  or: 'od-IN',
  en: 'en-IN',
};

// Demo phrasebook so mock mode produces authentic Indic text for common pilgrim queries/answers
// Order longer/answer needles before short question keywords so FAQ answers never match question entries.
const MOCK_PHRASEBOOK = [
  {
    match: ['drinking water stations are planned', 'water kiosk'],
    translations: {
      en: 'DEMO DATA: Drinking water stations are planned near major pilgrim corridors and ghat entry points.',
      te: 'డెమో డేటా: ప్రధాన యాత్రికుల మార్గాలు మరియు ఘాట్ ప్రవేశ ద్వారాల వద్ద తాగునీటి కేంద్రాలు ఏర్పాటు చేయబడ్డాయి.',
      hi: 'डेमो डेटा: प्रमुख तीर्थयात्री मार्गों और घाट प्रवेश बिंदुओं के पास पीने के पानी के केंद्र बनाए गए हैं।',
      ta: 'டெமோ தகவல்: முக்கிய யாத்ரீகர் பாதைகள் மற்றும் காட் நுழைவாயில்களுக்கு அருகில் குடிநீர் நிலையங்கள் திட்டமிடப்பட்டுள்ளன.',
      or: 'ଡେମୋ ତଥ୍ୟ: ପ୍ରମୁଖ ତୀର୍ଥଯାତ୍ରୀ ମାର୍ଗ ଏବଂ ଘାଟ ପ୍ରବେଶ ପଥ ନିକଟରେ ପାନୀୟ ଜଳ କେନ୍ଦ୍ର ଯୋଜନା କରାଯାଇଛି।',
    },
  },
  {
    match: ['temporary sanitation blocks', 'exact 2027 block locations'],
    translations: {
      en: 'DEMO DATA: Temporary sanitation blocks and changing rooms are planned along ghat zones.',
      te: 'డెమో డేటా: ఘాట్ ప్రాంతాల వెంబడి తాత్కాలిక పారిశుద్ధ్య బ్లాకులు మరియు దుస్తులు మార్చుకునే గదులు ఏర్పాటు చేయబడ్డాయి.',
      hi: 'डेमो डेटा: घाट क्षेत्रों के पास अस्थायी शौचालय और वस्त्र बदलने के कक्ष बनाए गए हैं।',
      ta: 'டெமோ தகவல்: காட் பகுதிகளில் தற்காலிக கழிப்பறைகள் மற்றும் உடை மாற்றும் அறைகள் திட்டமிடப்பட்டுள்ளன.',
      or: 'ଡେମୋ ତଥ୍ୟ: ଘାଟ ଅଞ୍ଚଳରେ ଅସ୍ଥାୟୀ ଶୌଚାଳୟ ଏବଂ ପୋଷାକ ବଦଳାଇବା କକ୍ଷ ଯୋଜନା କରାଯାଇଛି।',
    },
  },
  {
    match: ['official 2027 ghat lists', 'bathing schedules have not yet been published'],
    translations: {
      en: 'DEMO DATA: Official 2027 ghat lists and bathing schedules will be updated from district notifications.',
      te: 'డెమో డేటా: 2027 అధికారిక ఘాట్ల జాబితా మరియు స్నాన సమయాలు జిల్లా ప్రకటనల తర్వాత నవీకరించబడతాయి.',
      hi: 'डेमो डेटा: 2027 के आधिकारिक घाटों की सूची और स्नान समय जिला सूचनाओं के बाद अपडेट किए जाएंगे।',
      ta: 'டெமோ தகவல்: 2027 அதிகாரப்பூர்வ காட் பட்டியல் மற்றும் நீராடல் அட்டவணை மாவட்ட அறிவிப்புகளுக்குப் பிறகு புதுப்பிக்கப்படும்.',
      or: 'ଡେମୋ ତଥ୍ୟ: 2027 ର ସରକାରୀ ଘାଟ ତାଲିକା ଏବଂ ସ୍ନାନ ସମୟ ଜିଲ୍ଲା ସୂଚନା ପରେ ଅପଡେଟ୍ ହେବ।',
    },
  },
  {
    match: ['medical aid posts and ambulance points', 'official health advisories'],
    translations: {
      en: 'DEMO DATA: Medical aid posts and ambulance points are planned across major pilgrim sectors.',
      te: 'డెమో డేటా: ప్రధాన యాత్రికుల విభాగాలలో వైద్య సహాయ కేంద్రాలు మరియు అంబులెన్స్ పాయింట్లు ఏర్పాటు చేయబడ్డాయి.',
      hi: 'डेमो डेटा: प्रमुख तीर्थयात्री क्षेत्रों में चिकित्सा सहायता केंद्र और एम्बुलेंस पॉइंट बनाए गए हैं।',
      ta: 'டெமோ தகவல்: முக்கிய யாத்ரீகர் பகுதிகளில் மருத்துவ உதவி மையங்கள் மற்றும் ஆம்புலன்ஸ் நிலையங்கள் திட்டமிடப்பட்டுள்ளன.',
      or: 'ଡେମୋ ତଥ୍ୟ: ପ୍ରମୁଖ ତୀର୍ଥଯାତ୍ରୀ ଅଞ୍ଚଳରେ ଚିକିତ୍ସା ସହାୟତା କେନ୍ଦ୍ର ଏବଂ ଆମ୍ବୁଲାନ୍ସ ପଏଣ୍ଟ ଯୋଜନା କରାଯାଇଛି।',
    },
  },
  {
    match: ['verified information for this question is currently unavailable', 'human helpdesk'],
    translations: {
      en: 'Verified information for this question is currently unavailable in Pushkara Mitra. Would you like to escalate this question to our human helpdesk?',
      te: 'ఈ ప్రశ్నకు ధృవీకరించబడిన సమాచారం ప్రస్తుతం పుష్కర మిత్రలో అందుబాటులో లేదు. దీన్ని మా మానవ సహాయ కేంద్రానికి పంపమంటారా?',
      hi: 'इस प्रश्न के लिए सत्यापित जानकारी वर्तमान में पुष्कर मित्र में उपलब्ध नहीं है। क्या आप इसे हमारे हेल्पडेस्क पर भेजना चाहेंगे?',
      ta: 'இந்தக் கேள்விக்கான சரிபார்க்கப்பட்ட தகவல் தற்போது புஷ்கர மித்ராவில் இல்லை. இதை எங்கள் உதவி மையத்திற்கு அனுப்பலாமா?',
      or: 'ଏହି ପ୍ରଶ୍ନ ପାଇଁ ଯାଞ୍ଚ ହୋଇଥିବା ସୂଚନା ବର୍ତ୍ତମାନ ପୁଷ୍କର ମିତ୍ରରେ ଉପଲବ୍ଧ ନାହିଁ। ଆପଣ ଏହାକୁ ଆମ ହେଲ୍ପଡେସ୍କକୁ ପଠାଇବାକୁ ଚାହୁଁଛନ୍ତି କି?',
    },
  },
  {
    match: ['drinking water', 'water', 'తాగునీరు', 'पानी', 'குடிநீர்', 'ପାଣି'],
    translations: {
      en: 'Where can pilgrims find drinking water?',
      te: 'యాత్రికులకు తాగునీరు ఎక్కడ దొరుకుతుంది?',
      hi: 'तीर्थयात्रियों को पीने का पानी कहाँ मिलेगा?',
      ta: 'யாத்ரீகர்களுக்கு குடிநீர் எங்கே கிடைக்கும்?',
      or: 'ତୀର୍ଥଯାତ୍ରୀମାନଙ୍କୁ ପିଇବା ପାଣି କେଉଁଠି ମିଳିବ?',
    },
  },
  {
    match: ['toilet', 'sanitation', 'శౌచాలయ', 'शौचालय', 'கழிப்பறை', 'ଶୌଚାଳୟ'],
    translations: {
      en: 'Where are public toilets and sanitation facilities located?',
      te: 'ప్రజా శౌచాలయాలు మరియు పారిశుద్ధ్య సౌకర్యాలు ఎక్కడ ఉన్నాయి?',
      hi: 'सार्वजनिक शौचालय और स्वच्छता सुविधाएँ कहाँ स्थित हैं?',
      ta: 'பொது கழிப்பறைகள் மற்றும் சுகாதார வசதிகள் எங்கே உள்ளன?',
      or: 'ସର୍ବସାଧାରଣ ଶୌଚାଳୟ ଏବଂ ପରିମଳ ସୁବିଧା କେଉଁଠି ଅଛି?',
    },
  },
  {
    match: ['ghat', 'bathing', 'snanam', 'ఘాట్', 'స్నానం', 'घाट', 'काट्', 'குளியல்', 'ଘାଟ'],
    translations: {
      en: 'Which ghats are open for Pushkaralu bathing?',
      te: 'పుష్కరాల స్నానానికి ఏ ఘాట్లు తెరిచి ఉన్నాయి?',
      hi: 'पुष्करालु स्नान के लिए कौन से घाट खुले हैं?',
      ta: 'புஷ்கராலு நீராடலுக்கு எந்த காட்கள் திறக்கப்பட்டுள்ளன?',
      or: 'ପୁଷ୍କରାଲୁ ସ୍ନାନ ପାଇଁ କେଉଁ ଘାଟଗୁଡ଼ିକ ଖୋଲା ଅଛି?',
    },
  },
  {
    match: ['medical', 'first aid', 'doctor', 'hospital', 'వైద్య', 'चिकित्सा', 'மருத்துவ', 'ଚିକିତ୍ସା'],
    translations: {
      en: 'Are first aid and medical camps available?',
      te: 'ప్రథమ చికిత్స మరియు వైద్య శిబిరాలు అందుబాటులో ఉన్నాయా?',
      hi: 'क्या प्राथमिक चिकित्सा और मेडिकल कैंप उपलब्ध हैं?',
      ta: 'முதலுதவி மற்றும் மருத்துவ முகாம்கள் உள்ளனவா?',
      or: 'ପ୍ରାଥମିକ ଚିକିତ୍ସା ଏବଂ ମେଡିକାଲ କ୍ୟାମ୍ପ ଉପଲବ୍ଧ ଅଛି କି?',
    },
  },
];

const bhashiniNmtCache = new Map();
const BHASHINI_CACHE_TTL_MS = 10 * 60 * 1000;

/**
 * Custom error for translation validation, timeouts, rate limits, and provider failures.
 */
export class TranslationServiceError extends Error {
  constructor(message, { statusCode = 500, code = 'TRANSLATION_ERROR', provider = 'translation' } = {}) {
    super(message);
    this.name = 'TranslationServiceError';
    this.statusCode = statusCode;
    this.code = code;
    this.provider = provider;
  }
}

/**
 * Validates and normalizes a translation language code against the 5 target languages.
 */
export function validateTranslationLanguage(code, role = 'language') {
  const normalized = normalizeLanguageCode(code);
  if (!normalized || !TARGET_VOICE_LANGUAGES.includes(normalized)) {
    throw new TranslationServiceError(
      `Unsupported ${role} "${code}". Supported languages: ${TARGET_VOICE_LANGUAGES.join(', ')}.`,
      { statusCode: 400, code: 'UNSUPPORTED_LANGUAGE' }
    );
  }
  return normalized;
}

/**
 * Selects active translation provider based on env config or explicit override.
 */
export function resolveTranslationProvider(preferredProvider) {
  const explicit = String(
    preferredProvider || process.env.TRANSLATION_PROVIDER || process.env.VOICE_PROVIDER || ''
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

export function clearTranslationCache() {
  bhashiniNmtCache.clear();
}

function mapHttpError(status, provider) {
  if (status === 429) {
    return new TranslationServiceError(`${provider} translation rate limit exceeded (HTTP 429).`, {
      statusCode: 429,
      code: 'RATE_LIMITED',
      provider,
    });
  }
  if (status === 401 || status === 403) {
    return new TranslationServiceError(
      `${provider} translation authentication failed (HTTP ${status}).`,
      { statusCode: 502, code: 'PROVIDER_AUTH_FAILED', provider }
    );
  }
  return new TranslationServiceError(`${provider} translation failed with HTTP ${status}.`, {
    statusCode: 502,
    code: 'PROVIDER_HTTP_ERROR',
    provider,
  });
}

function normalizeFetchError(error, provider, timeoutMs) {
  if (error instanceof TranslationServiceError) return error;
  if (error?.name === 'TimeoutError' || error?.name === 'AbortError') {
    return new TranslationServiceError(
      `${provider} translation timed out after ${timeoutMs}ms.`,
      { statusCode: 504, code: 'TRANSLATION_TIMEOUT', provider }
    );
  }
  return new TranslationServiceError(`${provider} translation request failed: ${error.message}`, {
    statusCode: 502,
    code: 'TRANSLATION_NETWORK_ERROR',
    provider,
  });
}

async function getBhashiniNmtConfig(sourceLanguage, targetLanguage, timeoutMs, fetchImpl) {
  const cacheKey = `${sourceLanguage}->${targetLanguage}`;
  const cached = bhashiniNmtCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.value;
  }

  const userID = process.env.BHASHINI_USER_ID?.trim();
  const ulcaApiKey = process.env.BHASHINI_API_KEY?.trim();
  if (!userID || !ulcaApiKey) {
    throw new TranslationServiceError(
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
          taskType: 'translation',
          config: {
            language: { sourceLanguage, targetLanguage },
          },
        },
      ],
      pipelineRequestConfig: { hardwareId: '' },
    }),
    signal: AbortSignal.timeout(timeoutMs),
  });

  if (!response.ok) {
    throw mapHttpError(response.status, 'bhashini');
  }

  const data = await response.json();
  const nmtConfig = data?.pipelineResponseConfig?.find((item) => item.taskType === 'translation');
  const serviceId = nmtConfig?.config?.[0]?.serviceId;
  const endpoint = data?.pipelineInferenceAPIEndPoint;
  const callbackUrl = endpoint?.callbackUrl;
  const authHeaderName = endpoint?.inferenceApiKey?.name || 'Authorization';
  const authHeaderValue = endpoint?.inferenceApiKey?.value;

  if (!serviceId || !callbackUrl || !authHeaderValue) {
    throw new TranslationServiceError('BHASHINI config response missing NMT service details.', {
      statusCode: 502,
      code: 'BHASHINI_INVALID_CONFIG',
      provider: 'bhashini',
    });
  }

  const value = { serviceId, callbackUrl, authHeaderName, authHeaderValue };
  bhashiniNmtCache.set(cacheKey, { value, expiresAt: Date.now() + BHASHINI_CACHE_TTL_MS });
  return value;
}

async function translateWithBhashini({ text, sourceLanguage, targetLanguage, timeoutMs, fetchImpl }) {
  const cfg = await getBhashiniNmtConfig(sourceLanguage, targetLanguage, timeoutMs, fetchImpl);

  const response = await fetchImpl(cfg.callbackUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      [cfg.authHeaderName]: cfg.authHeaderValue,
    },
    body: JSON.stringify({
      pipelineTasks: [
        {
          taskType: 'translation',
          config: {
            language: { sourceLanguage, targetLanguage },
            serviceId: cfg.serviceId,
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
    throw mapHttpError(response.status, 'bhashini');
  }

  const data = await response.json();
  const translatedText = data?.pipelineResponse?.[0]?.output?.[0]?.target;
  if (typeof translatedText !== 'string' || !translatedText.trim()) {
    throw new TranslationServiceError('BHASHINI NMT response did not include translated text.', {
      statusCode: 502,
      code: 'INVALID_PROVIDER_RESPONSE',
      provider: 'bhashini',
    });
  }

  return {
    translatedText: translatedText.trim(),
    sourceLanguage,
    targetLanguage,
    translated: true,
    skipped: false,
    provider: 'bhashini-nmt',
    mode: 'bhashini-nmt',
    isMock: false,
    fallbackUsed: false,
  };
}

async function translateWithSarvam({ text, sourceLanguage, targetLanguage, timeoutMs, fetchImpl }) {
  const apiKey = process.env.SARVAM_API_KEY?.trim();
  if (!apiKey) {
    throw new TranslationServiceError('Sarvam AI credentials are missing. Set SARVAM_API_KEY.', {
      statusCode: 500,
      code: 'MISSING_CREDENTIALS',
      provider: 'sarvam',
    });
  }

  const response = await fetchImpl(SARVAM_TRANSLATE_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'api-subscription-key': apiKey,
    },
    body: JSON.stringify({
      input: text,
      source_language_code: SARVAM_LANG_CODES[sourceLanguage],
      target_language_code: SARVAM_LANG_CODES[targetLanguage],
      model: process.env.SARVAM_TRANSLATION_MODEL?.trim() || 'mayura:v1',
    }),
    signal: AbortSignal.timeout(timeoutMs),
  });

  if (!response.ok) {
    throw mapHttpError(response.status, 'sarvam');
  }

  const data = await response.json();
  if (typeof data?.translated_text !== 'string' || !data.translated_text.trim()) {
    throw new TranslationServiceError('Sarvam AI translation response missing translated_text.', {
      statusCode: 502,
      code: 'INVALID_PROVIDER_RESPONSE',
      provider: 'sarvam',
    });
  }

  return {
    translatedText: data.translated_text.trim(),
    sourceLanguage,
    targetLanguage,
    translated: true,
    skipped: false,
    provider: 'sarvam-mayura',
    mode: 'sarvam-mayura',
    isMock: false,
    fallbackUsed: false,
    requestId: data.request_id || null,
  };
}

function translateWithMock({ text, sourceLanguage, targetLanguage, fallbackReason = null }) {
  const lower = text.toLowerCase();
  const matchedEntry = MOCK_PHRASEBOOK.find((entry) =>
    entry.match.some((needle) => lower.includes(needle.toLowerCase()))
  );

  const translatedText = matchedEntry?.translations?.[targetLanguage]
    ? matchedEntry.translations[targetLanguage]
    : `[Mock ${sourceLanguage}->${targetLanguage}] ${text}`;

  return {
    translatedText,
    sourceLanguage,
    targetLanguage,
    translated: true,
    skipped: false,
    provider: 'mock-translator',
    mode: 'mock-fallback',
    isMock: true,
    fallbackUsed: Boolean(fallbackReason),
    ...(fallbackReason ? { fallbackReason } : {}),
    warning:
      'Translated using mock fallback (not a live translation API). Configure BHASHINI or SARVAM_API_KEY for live translation.',
  };
}

/**
 * Translates text between Telugu (te), Hindi (hi), Tamil (ta), Odia (or), and English (en).
 * Skips external calls when sourceLanguage === targetLanguage.
 */
export async function translateText({
  text,
  sourceLanguage = 'en',
  targetLanguage = 'en',
  provider,
  timeoutMs = DEFAULT_REQUEST_TIMEOUT_MS,
  fallbackOnError = false,
  fetchImpl = globalThis.fetch,
} = {}) {
  if (typeof text !== 'string' || !text.trim()) {
    throw new TranslationServiceError('Text is required for translation.', {
      statusCode: 400,
      code: 'EMPTY_TEXT',
    });
  }

  const trimmed = text.trim();
  if (trimmed.length > MAX_TRANSLATION_CHARS) {
    throw new TranslationServiceError(
      `Text exceeds maximum translation length of ${MAX_TRANSLATION_CHARS} characters.`,
      { statusCode: 400, code: 'TEXT_TOO_LONG' }
    );
  }

  const normalizedSource = validateTranslationLanguage(sourceLanguage, 'sourceLanguage');
  const normalizedTarget = validateTranslationLanguage(targetLanguage, 'targetLanguage');

  if (normalizedSource === normalizedTarget) {
    return {
      translatedText: trimmed,
      sourceLanguage: normalizedSource,
      targetLanguage: normalizedTarget,
      translated: false,
      skipped: true,
      provider: 'none-same-language',
      mode: 'direct',
      isMock: false,
      fallbackUsed: false,
    };
  }

  const activeProvider = resolveTranslationProvider(provider);
  if (activeProvider === 'mock') {
    return translateWithMock({
      text: trimmed,
      sourceLanguage: normalizedSource,
      targetLanguage: normalizedTarget,
    });
  }

  try {
    if (activeProvider === 'bhashini') {
      return await translateWithBhashini({
        text: trimmed,
        sourceLanguage: normalizedSource,
        targetLanguage: normalizedTarget,
        timeoutMs,
        fetchImpl,
      });
    }
    return await translateWithSarvam({
      text: trimmed,
      sourceLanguage: normalizedSource,
      targetLanguage: normalizedTarget,
      timeoutMs,
      fetchImpl,
    });
  } catch (rawError) {
    const error = normalizeFetchError(rawError, activeProvider, timeoutMs);
    console.error(`[Translation:${activeProvider}] Error:`, error.message);

    if (fallbackOnError) {
      return translateWithMock({
        text: trimmed,
        sourceLanguage: normalizedSource,
        targetLanguage: normalizedTarget,
        fallbackReason: error.message,
      });
    }

    throw error;
  }
}
