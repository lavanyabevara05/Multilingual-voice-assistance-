/**
 * Modular Text-to-Speech (TTS) Service.
 * TODO (Sudhiksha): Integrate BHASHINI TTS API when credentials are configured.
 */
export async function synthesizeSpeech({ text, language = 'en' }) {
  const configured = Boolean(process.env.BHASHINI_API_KEY?.trim());

  return {
    text,
    language,
    audioUrl: null,
    provider: configured ? 'bhashini-stub' : 'browser-speech-synthesis-fallback',
    inDevelopment: true,
    message: 'Use browser speechSynthesis fallback while server-side TTS is in development.',
  };
}
