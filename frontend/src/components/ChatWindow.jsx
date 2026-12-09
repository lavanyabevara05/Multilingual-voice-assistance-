import { useState } from 'react';
import { Send } from 'lucide-react';
import ChatMessage from './ChatMessage';
import VoiceRecorder from './VoiceRecorder';
import LoadingIndicator from './LoadingIndicator';
import { useLanguage } from '../hooks/useLanguage';

const SAMPLE_PROMPTS = [
  'Where is drinking water available?',
  'Are medical aid stations open?',
  'How do I find ghat parking?',
];

export default function ChatWindow({ messages, isLoading, onSendMessage, onEscalate }) {
  const [input, setInput] = useState('');
  const { language, languageMeta } = useLanguage();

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
    <div className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-slate-50 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-white px-4 py-3">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">Pilgrim Help Assistant</h2>
          <p className="text-xs text-slate-500">
            Active language: {languageMeta.nativeName} ({languageMeta.name})
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {SAMPLE_PROMPTS.map((prompt) => (
            <button
              key={prompt}
              type="button"
              onClick={() => onSendMessage(prompt)}
              disabled={isLoading}
              className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs text-slate-700 hover:bg-godavari-50 hover:text-godavari-700 disabled:opacity-50"
            >
              {prompt}
            </button>
          ))}
        </div>
      </div>

      <div className="flex min-h-[340px] max-h-[460px] flex-col gap-4 overflow-y-auto p-4">
        {messages.map((msg) => (
          <ChatMessage key={msg.id} message={msg} onEscalate={onEscalate} />
        ))}
        {isLoading && (
          <div className="self-start">
            <LoadingIndicator />
          </div>
        )}
      </div>

      <form
        onSubmit={handleSubmit}
        className="flex flex-col gap-2 border-t border-slate-200 bg-white p-3 sm:flex-row sm:items-center"
      >
        <VoiceRecorder
          language={language}
          onTranscript={handleTranscript}
          disabled={isLoading}
        />
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask about ghats, water, toilets, transport, or medical aid..."
          className="flex-1 rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-godavari-600 focus:outline-none"
        />
        <button
          type="submit"
          disabled={isLoading || !input.trim()}
          className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-godavari-700 px-4 py-2 text-sm font-semibold text-white hover:bg-godavari-900 disabled:opacity-50"
        >
          <Send className="h-4 w-4" />
          Send
        </button>
      </form>
    </div>
  );
}
