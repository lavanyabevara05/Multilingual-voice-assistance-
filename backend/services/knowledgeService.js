import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import FAQ from '../models/FAQ.js';
import { isDatabaseConnected } from '../config/database.js';
import { normalizeText, tokenizeText } from '../utils/textUtils.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const FAQ_DATA_PATH = path.resolve(__dirname, '../data/faqs.json');
const LANGUAGES_DATA_PATH = path.resolve(__dirname, '../data/languages.json');

const MAX_QUERY_LENGTH = 500;
const MAX_CANDIDATES = 100;
// Heuristic lexical acceptance threshold (not a calibrated probability).
const DEFAULT_ACCEPTANCE_THRESHOLD = 0.35;
const AMBIGUITY_MARGIN = 0.08;

const VALID_CATEGORIES = new Set([
  'ghats',
  'transport',
  'parking',
  'facilities',
  'medical',
  'emergency',
  'general',
]);

const LOCATION_DEPENDENT_PATTERNS = [
  /\bnear\s+me\b/i,
  /\bnearest\b/i,
  /\bclosest\b/i,
  /\bnearby\b/i,
  /\baround\s+here\b/i,
  /\bfrom\s+here\b/i,
  /\bmy\s+location\b/i,
  /\bwhere\s+am\s+i\b/i,
];

const KNOWN_PLACE_HINTS = [
  'rajahmundry',
  'rajamahendravaram',
  'kovvur',
  'kotilingala',
  'pushkar',
  'saraswati',
  'gautami',
  'markandeya',
  'bhadra',
  'papikondalu',
  'sector',
  'zone',
  'gate',
  'railway',
  'bus stand',
];

function loadSupportedLanguageCodes() {
  try {
    const raw = fs.readFileSync(LANGUAGES_DATA_PATH, 'utf-8');
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return new Set(parsed.map((item) => String(item.code || '').trim().toLowerCase()).filter(Boolean));
    }
  } catch (err) {
    console.warn(`[KnowledgeBase] Unable to load languages.json (${err.message}). Using default language codes.`);
  }
  return new Set(['en', 'te', 'hi', 'ta', 'kn', 'mr', 'or']);
}

const VALID_LANGUAGES = loadSupportedLanguageCodes();

function isValidHttpUrl(value) {
  if (!value) return true;
  return /^https?:\/\/\S+$/i.test(String(value).trim());
}

export function isVerifiedFaqRecord(record) {
  if (!record || typeof record !== 'object') return false;
  if (record.verified !== true || record.isDemoData === true) return false;
  const hasSource = Boolean(String(record.sourceName || '').trim() || String(record.sourceUrl || '').trim());
  if (!hasSource || !isValidHttpUrl(record.sourceUrl)) return false;
  return String(record.sourceNote || '').trim().toUpperCase() !== 'DEMO DATA';
}

export function validateFaqRecord(record) {
  const errors = [];
  const warnings = [];

  if (!record || typeof record !== 'object') {
    return { valid: false, verified: false, errors: ['FAQ record must be an object.'], warnings };
  }

  const question = String(record.question || '').trim();
  const answer = String(record.answer || '').trim();
  const category = record.category ? String(record.category).trim().toLowerCase() : 'general';
  const language = record.language ? String(record.language).trim().toLowerCase() : '';

  if (!question) errors.push('Missing required question.');
  if (!answer) errors.push('Missing required answer.');
  if (!VALID_CATEGORIES.has(category)) errors.push(`Invalid category: ${category}`);

  if (!language) {
    errors.push('Missing language code.');
  } else if (!VALID_LANGUAGES.has(language)) {
    errors.push(`Unsupported language code: ${language}`);
  }

  if (record.sourceUrl && !isValidHttpUrl(record.sourceUrl)) {
    errors.push('Invalid sourceUrl format.');
  }

  const hasSource = Boolean(String(record.sourceName || '').trim() || String(record.sourceUrl || '').trim());
  if (!hasSource) {
    warnings.push('Missing official source attribution.');
  }
  if (!isVerifiedFaqRecord(record)) {
    warnings.push('Record is unverified or demonstration data.');
  }

  return {
    valid: errors.length === 0,
    verified: errors.length === 0 && isVerifiedFaqRecord(record),
    errors,
    warnings,
  };
}

export function detectDuplicateFaqs(records = []) {
  const seen = new Map();
  const duplicates = [];

  for (const item of records) {
    if (!item || typeof item !== 'object') continue;
    const key = `${String(item.language || 'en').trim().toLowerCase()}::${normalizeText(item.question || '')}`;
    if (!key.endsWith('::')) {
      if (seen.has(key)) {
        duplicates.push({ first: seen.get(key), duplicate: item });
      } else {
        seen.set(key, item);
      }
    }
  }

  return duplicates;
}

function sanitizeFaqRecord(item) {
  const verified = isVerifiedFaqRecord(item);
  return {
    ...item,
    category: item.category ? String(item.category).trim().toLowerCase() : 'general',
    language: item.language ? String(item.language).trim().toLowerCase() : 'en',
    keywords: Array.isArray(item.keywords) ? item.keywords : [],
    sourceName: String(item.sourceName || '').trim(),
    sourceUrl: String(item.sourceUrl || '').trim(),
    sourceNote: String(item.sourceNote || (item.isDemoData === false ? '' : 'DEMO DATA')).trim(),
    verified,
    verifiedAt: verified ? item.verifiedAt || null : null,
    isDemoData: item.isDemoData !== undefined ? Boolean(item.isDemoData) : !verified,
  };
}

function loadDemoFaqsSafely() {
  try {
    if (!fs.existsSync(FAQ_DATA_PATH)) {
      console.warn('[KnowledgeBase] faqs.json not found. Starting with empty demo FAQ store.');
      return [];
    }
    const parsed = JSON.parse(fs.readFileSync(FAQ_DATA_PATH, 'utf-8'));
    if (!Array.isArray(parsed)) {
      console.warn('[KnowledgeBase] faqs.json is not an array. Starting with empty demo FAQ store.');
      return [];
    }
    return parsed
      .filter((item) => validateFaqRecord(item).valid)
      .map((item) => sanitizeFaqRecord({ ...item, verified: false, isDemoData: true }));
  } catch (err) {
    console.warn(`[KnowledgeBase] Failed to parse faqs.json (${err.message}). Using empty store.`);
    return [];
  }
}

let inMemoryFaqs = loadDemoFaqsSafely();

function defaultVerifiedOnlyFlag(explicitFlag) {
  if (explicitFlag !== undefined) return Boolean(explicitFlag);
  return process.env.NODE_ENV === 'production';
}

async function getRawFaqSource({ verifiedOnly, category, language, recordsOverride } = {}) {
  if (Array.isArray(recordsOverride)) {
    const valid = recordsOverride.filter((item) => validateFaqRecord(item).valid).map(sanitizeFaqRecord);
    return {
      source: 'fixture-override',
      items: verifiedOnly ? valid.filter((item) => isVerifiedFaqRecord(item)) : valid,
    };
  }

  if (isDatabaseConnected()) {
    const mongoFilter = {};
    if (verifiedOnly) {
      mongoFilter.verified = true;
      mongoFilter.isDemoData = { $ne: true };
    }
    if (category) mongoFilter.category = String(category).trim().toLowerCase();
    if (language) mongoFilter.language = String(language).trim().toLowerCase();

    const dbItems = await FAQ.find(mongoFilter).limit(MAX_CANDIDATES).lean();
    const validDbItems = dbItems.filter((item) => validateFaqRecord(item).valid).map(sanitizeFaqRecord);
    const filteredDb = verifiedOnly
      ? validDbItems.filter((item) => isVerifiedFaqRecord(item))
      : validDbItems;

    if (filteredDb.length > 0) {
      return { source: 'mongodb', items: filteredDb };
    }
    if (verifiedOnly) {
      return { source: 'mongodb-empty', items: [] };
    }
  }

  if (verifiedOnly) {
    return { source: 'database-unavailable', items: [] };
  }

  return { source: 'json-demo-fallback', items: inMemoryFaqs };
}

export async function getKnowledgeBaseStatus() {
  const { source, items } = await getRawFaqSource({ verifiedOnly: false });
  const verifiedCount = items.filter((item) => isVerifiedFaqRecord(item)).length;
  return {
    source,
    databaseConnected: isDatabaseConnected(),
    total: items.length,
    verifiedCount,
    unverifiedCount: items.length - verifiedCount,
    categories: [...new Set(items.map((item) => item.category))],
    languages: [...new Set(items.map((item) => item.language))],
  };
}

export async function listFaqs({ category, language, q, verifiedOnly } = {}) {
  const strictVerified = defaultVerifiedOnlyFlag(verifiedOnly);
  const { items } = await getRawFaqSource({
    verifiedOnly: strictVerified,
    category,
    language,
  });

  const normCategory = category ? String(category).trim().toLowerCase() : '';
  const normLanguage = language ? String(language).trim().toLowerCase() : '';
  const normQ = q ? normalizeText(String(q).slice(0, MAX_QUERY_LENGTH)) : '';

  return items.filter((item) => {
    if (strictVerified && !isVerifiedFaqRecord(item)) return false;
    if (normCategory && item.category !== normCategory) return false;
    if (normLanguage && item.language !== normLanguage) return false;
    if (normQ) {
      const haystack = normalizeText(
        `${item.question} ${item.answer} ${(item.keywords || []).join(' ')}`
      );
      if (!haystack.includes(normQ)) return false;
    }
    return true;
  });
}

export async function addFaq(payload) {
  const candidate = {
    question: payload?.question,
    answer: payload?.answer,
    category: payload?.category || 'general',
    language: payload?.language || 'en',
    keywords: Array.isArray(payload?.keywords) ? payload.keywords : [],
    sourceName: payload?.sourceName || '',
    sourceUrl: payload?.sourceUrl || '',
    sourceNote: payload?.sourceNote || (payload?.isDemoData === false ? '' : 'DEMO DATA'),
    isDemoData: payload?.isDemoData !== undefined ? Boolean(payload.isDemoData) : true,
    verified: Boolean(payload?.verified),
    verifiedAt: payload?.verifiedAt || null,
  };

  const validation = validateFaqRecord(candidate);
  if (!validation.valid) {
    const err = new Error(validation.errors.join(' '));
    err.statusCode = 400;
    throw err;
  }

  const sanitized = sanitizeFaqRecord({
    id: `demo-faq-${Date.now()}`,
    ...candidate,
    verified: validation.verified,
  });

  if (isDatabaseConnected()) {
    const { id: _unusedId, ...dbPayload } = sanitized;
    const saved = await FAQ.create(dbPayload);
    return sanitizeFaqRecord(saved.toObject());
  }

  inMemoryFaqs = [sanitized, ...inMemoryFaqs];
  return sanitized;
}

export function isLocationDependentWithoutContext(query = '') {
  const text = String(query || '').trim();
  if (!text) return false;
  const asksRelativeLocation = LOCATION_DEPENDENT_PATTERNS.some((pattern) => pattern.test(text));
  if (!asksRelativeLocation) return false;
  const normalized = normalizeText(text);
  const hasPlaceContext = KNOWN_PLACE_HINTS.some((place) => normalized.includes(place));
  return !hasPlaceContext;
}

export function scoreFaqCandidate(faq, queryContext) {
  const { normalizedQuery, tokens, category, language } = queryContext;
  const normQuestion = normalizeText(faq.question);

  if (normalizedQuery && normQuestion === normalizedQuery) {
    return {
      score: 1,
      matchType: 'exact-question',
      matchedTokenCount: tokens.length || 1,
      keywordHits: 1,
      questionHits: tokens.length || 1,
    };
  }

  const keywordPhrases = (faq.keywords || []).map((k) => normalizeText(k)).filter(Boolean);
  const keywordTokens = new Set(keywordPhrases.flatMap((phrase) => tokenizeText(phrase)));
  const questionTokens = new Set(tokenizeText(faq.question));
  const answerTokens = new Set(tokenizeText(faq.answer));

  let points = 0;
  let keywordHits = 0;
  let questionHits = 0;
  const matchedTokens = new Set();

  for (const phrase of keywordPhrases) {
    if (phrase.includes(' ') && normalizedQuery.includes(phrase)) {
      points += 2.5;
      keywordHits += 1;
    }
  }

  for (const token of tokens) {
    if (keywordTokens.has(token)) {
      points += 2;
      keywordHits += 1;
      matchedTokens.add(token);
    } else if (questionTokens.has(token)) {
      points += 1.25;
      questionHits += 1;
      matchedTokens.add(token);
    } else if (answerTokens.has(token)) {
      points += 0.4;
    }
  }

  if (category && faq.category === category) {
    points += 0.25;
  }
  if (language && faq.language === language) {
    points += 0.1;
  }

  // Require substantive evidence: single-word queries must hit a keyword or exact question;
  // multi-word queries must match at least 2 meaningful tokens or at least 1 keyword.
  if (tokens.length === 1 && keywordHits === 0) {
    return {
      score: 0,
      matchType: 'insufficient-single-token',
      matchedTokenCount: matchedTokens.size,
      keywordHits,
      questionHits,
    };
  }
  if (tokens.length >= 2 && matchedTokens.size < 2 && keywordHits === 0) {
    return {
      score: 0,
      matchType: 'insufficient-overlap',
      matchedTokenCount: matchedTokens.size,
      keywordHits,
      questionHits,
    };
  }

  const denominator = Math.max(1, tokens.length * 1.6);
  const rawScore = Math.min(0.99, points / denominator);

  return {
    score: Number(rawScore.toFixed(2)),
    matchType: keywordHits > 0 ? 'keyword-and-token' : 'question-token',
    matchedTokenCount: matchedTokens.size,
    keywordHits,
    questionHits,
  };
}

export async function retrieveFaqResult(
  query,
  {
    verifiedOnly,
    language,
    category,
    threshold = DEFAULT_ACCEPTANCE_THRESHOLD,
    recordsOverride,
  } = {}
) {
  const rawQuery = String(query || '').trim();
  if (!rawQuery) {
    return {
      matched: false,
      status: 'empty-query',
      needsEscalation: false,
      clarificationPrompt: 'Please enter or speak a question.',
      candidates: [],
    };
  }

  if (rawQuery.length > MAX_QUERY_LENGTH) {
    return {
      matched: false,
      status: 'query-too-long',
      needsEscalation: true,
      clarificationPrompt: 'Please shorten your question so Pushkara Mitra can search accurately.',
      candidates: [],
    };
  }

  if (isLocationDependentWithoutContext(rawQuery)) {
    return {
      matched: false,
      status: 'missing-location',
      needsEscalation: true,
      clarificationPrompt:
        'Please share which ghat, sector, or landmark you are near so we can look up accurate information.',
      candidates: [],
    };
  }

  const normLanguage = language ? String(language).trim().toLowerCase() : '';
  if (normLanguage && !VALID_LANGUAGES.has(normLanguage)) {
    return {
      matched: false,
      status: 'unsupported-language',
      needsEscalation: true,
      clarificationPrompt: `Language "${normLanguage}" is not currently supported in the knowledge base.`,
      candidates: [],
    };
  }

  const strictVerified = defaultVerifiedOnlyFlag(verifiedOnly);
  const { source, items } = await getRawFaqSource({
    verifiedOnly: strictVerified,
    category,
    language: normLanguage || undefined,
    recordsOverride,
  });

  if (source === 'database-unavailable') {
    return {
      matched: false,
      status: 'database-unavailable',
      needsEscalation: true,
      clarificationPrompt: 'Verified database is currently unavailable.',
      candidates: [],
    };
  }

  if (items.length === 0) {
    return {
      matched: false,
      status: 'empty-knowledge-base',
      needsEscalation: true,
      clarificationPrompt: 'No verified FAQ records are currently available.',
      candidates: [],
    };
  }

  const languageFiltered = normLanguage
    ? items.filter((item) => item.language === normLanguage)
    : items;

  if (normLanguage && languageFiltered.length === 0) {
    return {
      matched: false,
      status: 'no-records-for-language',
      needsEscalation: true,
      clarificationPrompt: `No FAQ records are available yet for language "${normLanguage}".`,
      candidates: [],
    };
  }

  const normalizedQuery = normalizeText(rawQuery);
  const tokens = tokenizeText(rawQuery);
  if (tokens.length === 0 && !normalizedQuery) {
    return {
      matched: false,
      status: 'empty-query',
      needsEscalation: false,
      clarificationPrompt: 'Please provide specific keywords for your question.',
      candidates: [],
    };
  }

  const queryTokensForScore = tokens.length > 0 ? tokens : normalizedQuery.split(' ').filter(Boolean);
  const scored = languageFiltered
    .slice(0, MAX_CANDIDATES)
    .map((faq) => {
      const evaluation = scoreFaqCandidate(faq, {
        normalizedQuery,
        tokens: queryTokensForScore,
        category: category ? String(category).trim().toLowerCase() : '',
        language: normLanguage,
      });
      return { faq, ...evaluation };
    })
    .filter((entry) => entry.score >= threshold)
    .sort((a, b) => b.score - a.score);

  if (scored.length === 0) {
    return {
      matched: false,
      status: 'no-match',
      needsEscalation: true,
      clarificationPrompt: null,
      candidates: [],
    };
  }

  const [top, second] = scored;
  if (
    second &&
    top.score < 1 &&
    top.score - second.score < AMBIGUITY_MARGIN &&
    normalizeText(top.faq.question) !== normalizeText(second.faq.question)
  ) {
    return {
      matched: false,
      status: 'ambiguous',
      needsEscalation: true,
      clarificationPrompt:
        'Multiple topics partially match your question. Please clarify which service or location you mean.',
      candidates: scored.slice(0, 3).map((item) => ({
        id: item.faq.id || item.faq._id || null,
        question: item.faq.question,
        category: item.faq.category,
        score: item.score,
      })),
    };
  }

  return {
    matched: true,
    status: 'matched',
    faq: top.faq,
    confidence: top.score,
    score: top.score,
    matchType: top.matchType,
    needsEscalation: false,
    candidates: scored.slice(0, 3).map((item) => ({
      id: item.faq.id || item.faq._id || null,
      question: item.faq.question,
      category: item.faq.category,
      score: item.score,
    })),
  };
}

export async function searchFaqMatch(query, options = {}) {
  const result = await retrieveFaqResult(query, options);
  if (!result.matched || !result.faq) {
    return null;
  }

  return {
    faq: result.faq,
    confidence: result.confidence,
    score: result.score,
    matchType: result.matchType,
  };
}
