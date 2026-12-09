import api from './api';

export async function transcribeAudioStub(payload) {
  const response = await api.post('/voice/transcribe', payload);
  return response.data;
}

export async function synthesizeSpeechStub({ text, language }) {
  const response = await api.post('/voice/synthesize', { text, language });
  return response.data;
}

export function speakWithBrowserTTS(text, speechLang = 'en-IN') {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return { supported: false };
  }

  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = speechLang;
  window.speechSynthesis.speak(utterance);
  return { supported: true };
}
