/**
 * Modular Translation Service.
 * TODO (Sudhiksha): Integrate BHASHINI NMT API using process.env.BHASHINI_API_KEY.
 */
export async function translateText({ text, sourceLanguage = 'en', targetLanguage = 'en' }) {
  const hasBhashiniKey = Boolean(process.env.BHASHINI_API_KEY?.trim());

  if (sourceLanguage === targetLanguage || !hasBhashiniKey) {
    return {
      translatedText: text,
      sourceLanguage,
      targetLanguage,
      mode: hasBhashiniKey ? 'direct' : 'mock-fallback',
      translated: false,
    };
  }

  // Placeholder until live BHASHINI pipeline is wired by feature/voice-ai.
  return {
    translatedText: text,
    sourceLanguage,
    targetLanguage,
    mode: 'bhashini-stub',
    translated: false,
  };
}
