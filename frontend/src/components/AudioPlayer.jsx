import { useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { speakWithBrowserTTS } from '../services/voiceService';
import { getLanguageMeta } from '../utils/languages';

export default function AudioPlayer({ text, language = 'en', audioUrl = null }) {
  const [statusMessage, setStatusMessage] = useState('');
  const langMeta = getLanguageMeta(language);

  const handlePlay = () => {
    if (audioUrl) {
      const audio = new Audio(audioUrl);
      audio.play().catch(() => {
        setStatusMessage('Unable to play generated audio file.');
      });
      return;
    }

    const result = speakWithBrowserTTS(text, langMeta.speechCode);
    if (!result.supported) {
      setStatusMessage('Audio playback is not supported in this browser.');
    } else {
      setStatusMessage('');
    }
  };

  const handleStop = () => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  };

  return (
    <div className="mt-2 flex flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={handlePlay}
        className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
      >
        <Volume2 className="h-3.5 w-3.5 text-godavari-700" />
        Listen
      </button>
      <button
        type="button"
        onClick={handleStop}
        className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs text-slate-500 hover:bg-slate-100"
        title="Stop playback"
      >
        <VolumeX className="h-3.5 w-3.5" />
      </button>
      {statusMessage && <span className="text-xs text-amber-700">{statusMessage}</span>}
    </div>
  );
}
