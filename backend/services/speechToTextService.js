/**
 * Modular Speech-to-Text (STT) Service.
 * TODO (Sudhiksha): Integrate BHASHINI ASR API when credentials are configured.
 */
export async function transcribeSpeech({ transcript, language = 'en' }) {
  const configured = Boolean(process.env.BHASHINI_API_KEY?.trim());

  return {
    transcript: transcript || '',
    language,
    provider: configured ? 'bhashini-stub' : 'browser-or-mock-fallback',
    inDevelopment: true,
    message:
      'Server-side ASR is in development. Browser Web Speech API or text input is used as fallback.',
  };
}
