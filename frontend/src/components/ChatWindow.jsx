import { useEffect, useRef, useState } from 'react';
import { Send, Sparkles, MessageCircleQuestion } from 'lucide-react';
import ChatMessage from './ChatMessage';
import VoiceRecorder from './VoiceRecorder';
import LoadingIndicator from './LoadingIndicator';
import LanguageSelector from './LanguageSelector';
import { useLanguage } from '../hooks/useLanguage';

const SUGGESTED_QUESTIONS = [
  'Where can I find medical assistance?',
  'How do I reach the bathing ghats?',
  'Where can I find accommodation?',
  'What emergency services are available?',
  'How can I get assistance in Telugu?',
];

export default function ChatWindow({ messages, isLoading, onSendMessage, onEscalate }) {
  const [input, setInput] = useState('');
  const { language, languageMeta } = useLanguage();
  const scrollRef = useRef(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isLoading]);

  const handleSubmit = (e) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || isLoading) return;
    onSendMessage(trimmed);
    setInput('');
  };

  const handleTranscript = (transcript) => {
    setInput(transcript);
  };

  return (
    <div className="card-surface overflow-hidden border-sandstone-200 shadow-soft">
      {/* Assistant top bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-sandstone-200 bg-gradient-to-r from-deepteal-800 via-godavari-800 to-godavari-900 px-5 py-4 text-white">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/15 text-saffron-400 ring-1 ring-white/20">
            <Sparkles className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-white">Pushkara Sahayak AI</h2>
            <p className="text-xs text-deepteal-100">
              Active language: <span className="font-semibold text-white">{languageMeta.nativeName}</span> ({languageMeta.name})
            </p>
          </div>
        </div>
        <div className="text-slate-900">
          <LanguageSelector compact />
        </div>
      </div>

      {/* Suggested quick prompts */}
      <div className="border-b border-sandstone-200/80 bg-cream-50 px-5 py-3.5">
        <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-slate-600">
          <MessageCircleQuestion className="h-3.5 w-3.5 text-saffron-600" />
          <span>Suggested questions for pilgrims:</span>
        </div>
        <div className="flex flex-wrap gap-2">
          {SUGGESTED_QUESTIONS.map((prompt) => (
            <button
              key={prompt}
              type="button"
              onClick={() => onSendMessage(prompt)}
              disabled={isLoading}
              className="rounded-full border border-sandstone-200 bg-white px-3.5 py-1.5 text-xs font-medium text-slate-700 shadow-sm transition-all hover:border-deepteal-300 hover:bg-deepteal-50 hover:text-deepteal-800 disabled:opacity-50"
            >
              {prompt}
            </button>
          ))}
        </div>
      </div>

      {/* Message stream */}
      <div
        ref={scrollRef}
        className="flex min-h-[380px] max-h-[500px] flex-col gap-5 overflow-y-auto bg-gradient-to-b from-cream-50/60 to-white p-4 sm:p-6"
      >
        {messages.map((msg) => (
          <ChatMessage key={msg.id} message={msg} onEscalate={onEscalate} />
        ))}
        {isLoading && (
          <div className="self-start">
            <LoadingIndicator />
          </div>
        )}
      </div>

      {/* Input composer */}
      <form
        onSubmit={handleSubmit}
        className="flex flex-col gap-3 border-t border-sandstone-200 bg-white p-4 sm:flex-row sm:items-center"
      >
        <VoiceRecorder
          language={language}
          onTranscript={handleTranscript}
          disabled={isLoading}
        />
        <div className="flex flex-1 items-center gap-2">
          <label htmlFor="pilgrim-chat-input" className="sr-only">
            Type your pilgrim question
          </label>
          <input
            id="pilgrim-chat-input"
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask in simple words about ghats, water, medical aid, transport..."
            className="input-field py-3 text-[15px]"
          />
          <button
            type="submit"
            disabled={isLoading || !input.trim()}
            className="btn-primary shrink-0 px-5 py-3"
          >
            <Send className="h-4 w-4" />
            <span className="hidden sm:inline">Send</span>
          </button>
        </div>
      </form>
    </div>
  );
}
