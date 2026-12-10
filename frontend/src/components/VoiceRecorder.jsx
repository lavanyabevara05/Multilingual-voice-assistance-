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
        className="inline-flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-medium text-amber-800"
        title="Browser Web Speech API is unavailable. Please type your question."
      >
        <MicOff className="h-4 w-4 shrink-0 text-amber-600" />
        <span>Voice unsupported — type below</span>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-start gap-1.5">
      <button
        type="button"
        onClick={handleToggle}
        disabled={disabled}
        className={`relative inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-all duration-200 disabled:opacity-50 ${
          isListening
            ? 'bg-red-600 text-white shadow-md hover:bg-red-700'
            : 'border border-deepteal-200 bg-deepteal-50 text-deepteal-800 hover:border-deepteal-300 hover:bg-deepteal-100'
        }`}
        aria-label={isListening ? 'Stop voice recording' : 'Start voice recording'}
      >
        {isListening && (
          <span
            className="animate-pulse-ring absolute inset-0 rounded-xl bg-red-500/40"
            aria-hidden="true"
          />
        )}
        <span className="relative flex items-center gap-2">
          {isListening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
          <span>{isListening ? 'Stop Listening' : 'Speak'}</span>
        </span>
      </button>
      {error && (
        <p className="flex items-center gap-1.5 text-xs text-amber-700">
          <AlertCircle className="h-3.5 w-3.5 shrink-0" />
          <span>{error}</span>
        </p>
      )}
    </div>
  );
}
