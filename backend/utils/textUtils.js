const DEFAULT_STOP_WORDS = new Set([
  'a',
  'an',
  'and',
  'any',
  'are',
  'at',
  'can',
  'do',
  'does',
  'for',
  'from',
  'get',
  'how',
  'i',
  'in',
  'is',
  'it',
  'me',
  'my',
  'of',
  'on',
  'or',
  'please',
  'tell',
  'the',
  'there',
  'this',
  'to',
  'us',
  'was',
  'we',
  'were',
  'what',
  'when',
  'where',
  'which',
  'who',
  'will',
  'with',
]);

/**
 * Unicode-safe text normalization preserving Latin, Telugu, Hindi, Tamil, Odia,
 * Kannada, Marathi characters, combining marks (\p{M}), and numbers (\p{N}).
 */
export function normalizeText(text = '') {
  return String(text)
    .normalize('NFC')
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function tokenizeText(text = '', { removeStopWords = true, minLength = 2 } = {}) {
  const normalized = normalizeText(text);
  if (!normalized) return [];

  const tokens = normalized.split(' ').filter((token) => {
    if (!token) return false;
    if (token.length < minLength) return false;
    if (removeStopWords && DEFAULT_STOP_WORDS.has(token)) return false;
    return true;
  });

  return [...new Set(tokens)];
}

export function generateTicketCode() {
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `PM-${Date.now().toString().slice(-4)}-${rand}`;
}
