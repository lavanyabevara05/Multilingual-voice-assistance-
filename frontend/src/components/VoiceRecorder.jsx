import { Mic, MicOff, AlertCircle } from 'lucide-react';
import { useSpeechRecognition } from '../hooks/useSpeechRecognition';
import { getLanguageMeta } from '../utils/languages';

export default function VoiceRecorder({ language = 'en', onTranscript, disabled = false }) {
  const langMeta = getLanguageMeta(language);
  const { isSupported, isListening, error, startListening, stopListening } =
    useSpeechRecognition(langMeta.speechCode);

  const handleToggle = () => {
    if (isListening) {
      stopListening();
    } else {
      startListening(onTranscript);
    }
  };

  if (!isSupported) {
    return (
      <div
        className="inline-flex items-center gap-1.5 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800"
        title="Browser Web Speech API is unavailable. Please type your question."
      >
        <MicOff className="h-4 w-4 shrink-0" />
        <span>Voice input unavailable in this browser</span>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-start gap-1">
      <button
        type="button"
        onClick={handleToggle}
        disabled={disabled}
        className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors disabled:opacity-50 ${
          isListening
            ? 'bg-red-600 text-white hover:bg-red-700'
            : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
        }`}
        aria-label={isListening ? 'Stop voice recording' : 'Start voice recording'}
      >
        {isListening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4 text-godavari-700" />}
        <span>{isListening ? 'Listening...' : 'Speak'}</span>
      </button>
      {error && (
        <p className="flex items-center gap-1 text-xs text-amber-700">
          <AlertCircle className="h-3.5 w-3.5 shrink-0" />
          <span>{error}</span>
        </p>
      )}
    </div>
  );
}
