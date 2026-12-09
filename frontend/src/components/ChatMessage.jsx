import { Bot, User, LifeBuoy } from 'lucide-react';
import AudioPlayer from './AudioPlayer';

export default function ChatMessage({ message, onEscalate }) {
  const isUser = message.sender === 'pilgrim';

  return (
    <div className={`flex gap-3 ${isUser ? 'justify-end' : 'justify-start'}`}>
      {!isUser && (
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-godavari-700 text-white">
          <Bot className="h-4 w-4" />
        </div>
      )}

      <div
        className={`max-w-[82%] rounded-2xl px-4 py-3 text-sm shadow-sm ${
          isUser
            ? 'bg-godavari-700 text-white'
            : 'border border-slate-200 bg-white text-slate-800'
        }`}
      >
        <p className="whitespace-pre-wrap leading-relaxed">{message.text}</p>

        {!isUser && message.isDemoData && (
          <span className="mt-2 inline-block rounded bg-amber-100 px-2 py-0.5 text-[11px] font-medium text-amber-800">
            DEMO DATA
          </span>
        )}

        {!isUser && <AudioPlayer text={message.text} language={message.language} />}

        {!isUser && message.needsEscalation && onEscalate && (
          <div className="mt-3 border-t border-slate-100 pt-2.5">
            <button
              type="button"
              onClick={() => onEscalate(message.originalQuestion || '')}
              className="inline-flex items-center gap-1.5 rounded-lg bg-saffron-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-saffron-700"
            >
              <LifeBuoy className="h-3.5 w-3.5" />
              Request Human Helpdesk
            </button>
          </div>
        )}
      </div>

      {isUser && (
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-saffron-100 text-saffron-700">
          <User className="h-4 w-4" />
        </div>
      )}
    </div>
  );
}
