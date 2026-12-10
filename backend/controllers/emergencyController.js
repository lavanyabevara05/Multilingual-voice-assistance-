import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { isSupportedLanguage } from '../services/languageService.js';
import { translateText } from '../services/translationService.js';
import { normalizeText } from '../utils/textUtils.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const EMERGENCY_PATH = path.resolve(__dirname, '../data/emergencyContacts.json');

const MAX_PARAM_LENGTH = 100;
const PHONE_NUMBER_REGEX = /^\+?[0-9][0-9\s-]{2,19}$/;

export const EMERGENCY_CATEGORIES = [
  'police',
  'ambulance',
  'medical',
  'fire_and_rescue',
  'missing_persons',
  'crowd_safety',
  'pilgrim_helpdesk',
];

const CATEGORY_ALIASES = new Map([
  ['police', 'police'],
  ['ambulance', 'ambulance'],
  ['medical', 'medical'],
  ['medical_assistance', 'medical'],
  ['fire_and_rescue', 'fire_and_rescue'],
  ['fire', 'fire_and_rescue'],
  ['rescue', 'fire_and_rescue'],
  ['missing_persons', 'missing_persons'],
  ['missing_person', 'missing_persons'],
  ['crowd_safety', 'crowd_safety'],
  ['pilgrim_helpdesk', 'pilgrim_helpdesk'],
  ['helpdesk', 'pilgrim_helpdesk'],
]);

const RELATIVE_LOCATION_PATTERN = /\b(nearest|near\s+me|closest|nearby|around\s+here|where\s+am\s+i)\b/i;

const IMMEDIATE_SAFETY_GUIDANCE =
  'If you are in immediate danger, contact nearby on-site police, festival safety personnel, or local emergency responders directly without waiting for online helpdesk processing. This service provides verified information lookup only and does not dispatch emergency responders.';

function buildValidationError(message) {
  const err = new Error(message);
  err.statusCode = 400;
  return err;
}

function isValidHttpUrl(value) {
  if (!value) return false;
  return /^https?:\/\/\S+$/i.test(String(value).trim());
}

function normalizeCategoryInput(raw) {
  const key = String(raw)
    .normalize('NFC')
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, '_');
  return CATEGORY_ALIASES.get(key) || null;
}

function validateOptionalQueryString(value, fieldName, maxLength = MAX_PARAM_LENGTH) {
  if (value === undefined) return '';
  if (typeof value !== 'string') {
    throw buildValidationError(`Query parameter "${fieldName}" must be a single text string.`);
  }
  const normalized = value.normalize('NFC').trim();
  if (normalized.length > maxLength) {
    throw buildValidationError(
      `Query parameter "${fieldName}" exceeds maximum allowed length of ${maxLength} characters.`
    );
  }
  return normalized;
}

export function isVerifiedEmergencyContact(record) {
  if (!record || typeof record !== 'object') return false;
  if (record.verified !== true || record.isDemoData === true) return false;

  const statusUpper = String(record.status || '').trim().toUpperCase();
  if (statusUpper === 'DEMO DATA' || statusUpper === 'UNVERIFIED' || statusUpper === 'PENDING') {
    return false;
  }

  const service = String(record.service || '').trim();
  const category = record.category ? normalizeCategoryInput(record.category) : null;
  const contactNumber = String(record.contactNumber || '').trim();
  const sourceName = String(record.sourceName || '').trim();
  const sourceUrl = String(record.sourceUrl || '').trim();
  const verifiedAt = record.verifiedAt ? new Date(record.verifiedAt) : null;

  if (!service || !category) return false;
  if (!contactNumber || !PHONE_NUMBER_REGEX.test(contactNumber)) return false;
  if (!sourceName) return false;
  if (sourceUrl && !isValidHttpUrl(sourceUrl)) return false;
  if (!verifiedAt || Number.isNaN(verifiedAt.getTime())) return false;

  return true;
}

export function sanitizeVerifiedEmergencyContact(record) {
  const category = normalizeCategoryInput(record.category);
  const language = record.language ? String(record.language).trim().toLowerCase() : 'en';
  return {
    id: record.id || record._id || null,
    service: String(record.service).normalize('NFC').trim(),
    category,
    contactNumber: String(record.contactNumber).trim(),
    district: String(record.district || '').normalize('NFC').trim() || null,
    location: String(record.location || '').normalize('NFC').trim() || null,
    ghat: String(record.ghat || '').normalize('NFC').trim() || null,
    language,
    sourceName: String(record.sourceName).trim(),
    sourceUrl: String(record.sourceUrl || '').trim() || null,
    verifiedAt: new Date(record.verifiedAt).toISOString(),
    verified: true,
    notes: String(record.notes || '').normalize('NFC').trim(),
  };
}

export function deduplicateEmergencyContacts(records = []) {
  const seen = new Set();
  const unique = [];

  for (const item of records) {
    const key = [
      item.category,
      normalizeText(item.service),
      String(item.contactNumber).replace(/[\s-]+/g, ''),
      normalizeText(item.district || ''),
      normalizeText(item.location || ''),
      normalizeText(item.ghat || ''),
      item.language,
    ].join('::');

    if (!seen.has(key)) {
      seen.add(key);
      unique.push(item);
    }
  }

  return unique;
}

function loadEmergencyContactsSafely(filePath = EMERGENCY_PATH) {
  try {
    if (!fs.existsSync(filePath)) {
      return { loaded: false, records: [], error: 'Emergency contact data file not found.' };
    }
    const parsed = JSON.parse(fs.readFileSync(filePath, 'utf-8'));
    if (!Array.isArray(parsed)) {
      return { loaded: false, records: [], error: 'Emergency contact data is malformed.' };
    }
    return { loaded: true, records: parsed, error: null };
  } catch (err) {
    return { loaded: false, records: [], error: err.message };
  }
}

function validateEmergencyQuery(query = {}) {
  const rawCategory = validateOptionalQueryString(query.category, 'category', 50);
  const rawLanguage = validateOptionalQueryString(query.language, 'language', 20);
  const district = validateOptionalQueryString(query.district, 'district');
  const location = validateOptionalQueryString(query.location, 'location');
  const ghat = validateOptionalQueryString(query.ghat, 'ghat');
  const service = validateOptionalQueryString(query.service, 'service');
  const q = validateOptionalQueryString(query.q, 'q');

  let category = null;
  if (rawCategory) {
    category = normalizeCategoryInput(rawCategory);
    if (!category) {
      throw buildValidationError(
        `Unsupported emergency category "${rawCategory}". Supported categories: ${EMERGENCY_CATEGORIES.join(', ')}.`
      );
    }
  }

  let language = 'en';
  if (rawLanguage) {
    const candidateLang = rawLanguage.toLowerCase();
    if (!isSupportedLanguage(candidateLang)) {
      throw buildValidationError(`Unsupported language code: ${candidateLang}`);
    }
    language = candidateLang;
  }

  return { category, language, district, location, ghat, service, q };
}

export function createEmergencyController(deps = {}) {
  const loadContactsFn = deps.loadContacts || (() => loadEmergencyContactsSafely());
  const translateFn = deps.translateText || translateText;

  return async function handleEmergencyContactsRequest(req, res, next) {
    try {
      const filters = validateEmergencyQuery(req.query || {});
      const loadResult = await loadContactsFn();

      if (!loadResult || loadResult.loaded === false || !Array.isArray(loadResult.records)) {
        return res.json({
          success: true,
          unavailable: true,
          verified: false,
          isDemoData: false,
          isEmergencyDispatch: false,
          requestedCategory: filters.category,
          requestedLocation: {
            district: filters.district || null,
            location: filters.location || null,
            ghat: filters.ghat || null,
          },
          language: filters.language,
          translation: {
            requestedLanguage: filters.language,
            responseLanguage: filters.language,
            translated: false,
            available: true,
          },
          clarificationRequired: false,
          clarificationPrompt: null,
          count: 0,
          data: [],
          sourceAttribution: [],
          notice:
            'Verified emergency contact directory is currently unavailable. No placeholder numbers are returned.',
          safetyGuidance: IMMEDIATE_SAFETY_GUIDANCE,
          locationLimitation:
            'Verified ghat-level coordinates, distances, and facility locations are unavailable.',
        });
      }

      const verifiedRecords = deduplicateEmergencyContacts(
        loadResult.records
          .filter((item) => isVerifiedEmergencyContact(item))
          .map(sanitizeVerifiedEmergencyContact)
      );

      const asksRelativeLocation =
        RELATIVE_LOCATION_PATTERN.test(filters.location) ||
        RELATIVE_LOCATION_PATTERN.test(filters.ghat) ||
        RELATIVE_LOCATION_PATTERN.test(filters.q);

      const hasVerifiedLocations = verifiedRecords.some(
        (item) => Boolean(item.district || item.location || item.ghat)
      );

      const missingLocationClarification =
        asksRelativeLocation && !filters.district && !filters.ghat;

      if (verifiedRecords.length === 0) {
        return res.json({
          success: true,
          unavailable: true,
          verified: false,
          isDemoData: false,
          isEmergencyDispatch: false,
          requestedCategory: filters.category,
          requestedLocation: {
            district: filters.district || null,
            location: filters.location || null,
            ghat: filters.ghat || null,
          },
          language: filters.language,
          translation: {
            requestedLanguage: filters.language,
            responseLanguage: filters.language,
            translated: false,
            available: true,
          },
          clarificationRequired: missingLocationClarification,
          clarificationPrompt: missingLocationClarification
            ? 'Please specify a district, ghat, or sector name. Nearest-facility distance calculation is not supported.'
            : null,
          count: 0,
          data: [],
          sourceAttribution: [],
          notice:
            'Verified Godavari Pushkaralu 2027 emergency contacts are not yet available. Unverified or demo placeholder contacts are excluded from public emergency responses.',
          safetyGuidance: IMMEDIATE_SAFETY_GUIDANCE,
          locationLimitation:
            'Verified facility locations, coordinates, and distances are not yet available in emergency contact data.',
        });
      }

      if (missingLocationClarification) {
        return res.json({
          success: true,
          unavailable: false,
          verified: false,
          isDemoData: false,
          isEmergencyDispatch: false,
          requestedCategory: filters.category,
          requestedLocation: {
            district: null,
            location: null,
            ghat: null,
          },
          language: filters.language,
          translation: {
            requestedLanguage: filters.language,
            responseLanguage: filters.language,
            translated: false,
            available: true,
          },
          clarificationRequired: true,
          clarificationPrompt:
            'Please provide your district, ghat, or sector name so we can filter available verified contacts without guessing your location.',
          count: 0,
          data: [],
          sourceAttribution: [],
          notice:
            'Location clarification is needed before filtering local emergency contacts. Do not delay urgent on-site assistance while clarifying.',
          safetyGuidance: IMMEDIATE_SAFETY_GUIDANCE,
          locationLimitation:
            'Distance and nearest-facility calculations are not supported; only explicit district, location, or ghat matching is available.',
        });
      }

      let filtered = verifiedRecords.filter((item) => {
        if (filters.category && item.category !== filters.category) return false;
        if (filters.district) {
          const dNorm = normalizeText(filters.district);
          if (!normalizeText(item.district || '').includes(dNorm)) return false;
        }
        if (filters.location) {
          const lNorm = normalizeText(filters.location);
          const locHaystack = normalizeText(`${item.location || ''} ${item.district || ''} ${item.ghat || ''}`);
          if (!locHaystack.includes(lNorm)) return false;
        }
        if (filters.ghat) {
          const gNorm = normalizeText(filters.ghat);
          if (!normalizeText(item.ghat || '').includes(gNorm)) return false;
        }
        if (filters.service) {
          const sNorm = normalizeText(filters.service);
          if (!normalizeText(item.service).includes(sNorm)) return false;
        }
        if (filters.q) {
          const qNorm = normalizeText(filters.q);
          const haystack = normalizeText(
            `${item.service} ${item.category} ${item.location || ''} ${item.district || ''} ${item.ghat || ''} ${item.notes}`
          );
          if (!haystack.includes(qNorm)) return false;
        }
        return true;
      });

      // Language filtering & non-deceptive translation check
      let languageMatches = filtered.filter((item) => item.language === filters.language);
      let translationMeta = {
        requestedLanguage: filters.language,
        responseLanguage: filters.language,
        translated: false,
        available: true,
      };

      if (languageMatches.length === 0 && filtered.length > 0 && filters.language !== 'en') {
        const englishMatches = filtered.filter((item) => item.language === 'en');
        if (englishMatches.length > 0) {
          const translatedItems = [];
          let anyTranslated = false;

          for (const item of englishMatches) {
            try {
              const serviceTr = await translateFn({
                text: item.service,
                sourceLanguage: 'en',
                targetLanguage: filters.language,
              });
              if (serviceTr?.translated && serviceTr.translatedText) {
                anyTranslated = true;
                translatedItems.push({
                  ...item,
                  service: serviceTr.translatedText,
                  language: filters.language,
                });
              }
            } catch {
              // Fall through to unavailable translation reporting
            }
          }

          if (anyTranslated && translatedItems.length > 0) {
            languageMatches = translatedItems;
            translationMeta = {
              requestedLanguage: filters.language,
              responseLanguage: filters.language,
              translated: true,
              available: true,
            };
          } else {
            // Preserve telephone numbers and source references without pretending translation occurred
            languageMatches = englishMatches;
            translationMeta = {
              requestedLanguage: filters.language,
              responseLanguage: 'en',
              translated: false,
              available: false,
            };
          }
        }
      }

      const sourceAttribution = [];
      const seenSources = new Set();
      for (const item of languageMatches) {
        const sKey = `${item.sourceName}::${item.sourceUrl || ''}`;
        if (!seenSources.has(sKey)) {
          seenSources.add(sKey);
          sourceAttribution.push({
            sourceName: item.sourceName,
            sourceUrl: item.sourceUrl,
            verifiedAt: item.verifiedAt,
          });
        }
      }

      const unavailable = languageMatches.length === 0;

      return res.json({
        success: true,
        unavailable,
        verified: !unavailable,
        isDemoData: false,
        isEmergencyDispatch: false,
        requestedCategory: filters.category,
        requestedLocation: {
          district: filters.district || null,
          location: filters.location || null,
          ghat: filters.ghat || null,
        },
        language: translationMeta.responseLanguage,
        translation: translationMeta,
        clarificationRequired: false,
        clarificationPrompt: null,
        count: languageMatches.length,
        data: languageMatches,
        sourceAttribution,
        notice: unavailable
          ? 'No verified emergency contacts matched the requested filters.'
          : 'Verified emergency contacts returned with official source attribution.',
        safetyGuidance: IMMEDIATE_SAFETY_GUIDANCE,
        locationLimitation: hasVerifiedLocations
          ? 'Distance and nearest-facility calculations are not supported; filtering uses verified district, location, and ghat fields only.'
          : 'Verified facility locations, coordinates, and distances are not yet available in emergency contact data.',
      });
    } catch (error) {
      return next(error);
    }
  };
}

export const handleGetEmergencyContacts = createEmergencyController();
