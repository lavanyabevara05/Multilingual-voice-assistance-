import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const LANGUAGES_PATH = path.resolve(__dirname, '../data/languages.json');
const LANGUAGES = JSON.parse(fs.readFileSync(LANGUAGES_PATH, 'utf-8'));

export function getSupportedLanguages() {
  return LANGUAGES;
}

export function isSupportedLanguage(code) {
  return LANGUAGES.some((lang) => lang.code === code);
}

/**
 * Lightweight Unicode script detection fallback.
 * TODO (Sudhiksha): Connect BHASHINI or dedicated language identification API.
 */
export function detectLanguageFallback(text = '', preferredLanguage = 'en') {
  if (/[\u0C00-\u0C7F]/.test(text)) return 'te';
  if (/[\u0900-\u097F]/.test(text)) return 'hi';
  if (/[\u0B80-\u0BFF]/.test(text)) return 'ta';
  if (/[\u0C80-\u0CFF]/.test(text)) return 'kn';
  if (/[\u0B00-\u0B7F]/.test(text)) return 'or';
  return isSupportedLanguage(preferredLanguage) ? preferredLanguage : 'en';
}
