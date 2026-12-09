import { useCallback, useRef, useState } from 'react';

export function useSpeechRecognition(speechLang = 'en-IN') {
  const SpeechRecognition =
    typeof window !== 'undefined'
      ? window.SpeechRecognition || window.webkitSpeechRecognition
      : null;

  const isSupported = Boolean(SpeechRecognition);
  const [isListening, setIsListening] = useState(false);
  const [error, setError] = useState(null);
  const recognitionRef = useRef(null);

  const startListening = useCallback(
    (onTranscript) => {
      if (!SpeechRecognition) {
        setError('Voice recognition is not supported in this browser. Please type your question.');
        return;
      }

      setError(null);
      const recognition = new SpeechRecognition();
      recognition.lang = speechLang;
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;

      recognition.onstart = () => setIsListening(true);
      recognition.onend = () => setIsListening(false);
      recognition.onerror = (event) => {
        setIsListening(false);
        setError(`Voice input error (${event.error}). You can still type your question below.`);
      };
      recognition.onresult = (event) => {
        const transcript = event.results?.[0]?.[0]?.transcript || '';
        if (transcript && onTranscript) {
          onTranscript(transcript);
        }
      };

      recognitionRef.current = recognition;
      recognition.start();
    },
    [SpeechRecognition, speechLang]
  );

  const stopListening = useCallback(() => {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
      setIsListening(false);
    }
  }, []);

  return {
    isSupported,
    isListening,
    error,
    startListening,
    stopListening,
  };
}
