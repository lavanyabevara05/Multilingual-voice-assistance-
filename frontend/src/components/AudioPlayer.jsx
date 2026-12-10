import { useState } from 'react';
import { Volume2, Square } from 'lucide-react';
import { speakWithBrowserTTS } from '../services/voiceService';
import { getLanguageMeta } from '../utils/languages';

export default function AudioPlayer({ text, language = 'en', audioUrl = null }) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');
  const langMeta = getLanguageMeta(language);

  const handlePlay = () => {
    if (audioUrl) {
      const audio = new Audio(audioUrl);
      setIsPlaying(true);
      audio.onended = () => setIsPlaying(false);
      audio.play().catch(() => {
        setIsPlaying(false);
        setStatusMessage('Unable to play generated audio file.');
      });
      return;
    }

    const result = speakWithBrowserTTS(text, langMeta.speechCode);
    if (!result.supported) {
      setStatusMessage('Audio playback unavailable in this browser.');
    } else {
      setStatusMessage('');
      setIsPlaying(true);
      setTimeout(() => setIsPlaying(false), Math.min(8000, Math.max(2000, text.length * 45)));
    }
  };

  const handleStop = () => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setIsPlaying(false);
  };

  return (
    <div className="mt-3 flex flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={handlePlay}
        className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${
          isPlaying
            ? 'border-deepteal-300 bg-deepteal-50 text-deepteal-800'
            : 'border-sandstone-200 bg-cream-50 text-slate-700 hover:border-deepteal-200 hover:bg-deepteal-50/60'
        }`}
      >
        <Volume2 className={`h-3.5 w-3.5 ${isPlaying ? 'animate-pulse text-deepteal-700' : 'text-deepteal-700'}`} />
        <span>{isPlaying ? 'Speaking...' : 'Listen'}</span>
      </button>

      {isPlaying && (
        <button
          type="button"
          onClick={handleStop}
          className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100"
          title="Stop playback"
        >
          <Square className="h-3 w-3 fill-current" />
          <span>Stop</span>
        </button>
      )}

      {statusMessage && <span className="text-xs text-amber-700">{statusMessage}</span>}
    </div>
  );
}
