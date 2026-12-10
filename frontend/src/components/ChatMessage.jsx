import { Bot, User, LifeBuoy, ShieldCheck } from 'lucide-react';
import AudioPlayer from './AudioPlayer';

export default function ChatMessage({ message, onEscalate }) {
  const isUser = message.sender === 'pilgrim';

  return (
    <div className={`animate-fade-up flex gap-3 ${isUser ? 'justify-end' : 'justify-start'}`}>
      {!isUser && (
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-deepteal-700 to-godavari-700 text-white shadow-sm">
          <Bot className="h-4 w-4" />
        </div>
      )}

      <div
        className={`max-w-[85%] rounded-2xl px-4 py-3.5 text-sm shadow-sm sm:max-w-[78%] ${
          isUser
            ? 'rounded-tr-sm bg-gradient-to-br from-deepteal-700 to-godavari-700 text-white'
            : 'rounded-tl-sm border border-sandstone-200 bg-white text-slate-800'
        }`}
      >
        {!isUser && (
          <div className="mb-1.5 flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-deepteal-700">
              <ShieldCheck className="h-3.5 w-3.5" />
              Pushkara Sahayak
            </span>
            {message.isDemoData && (
              <span className="rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-amber-800">
                DEMO DATA
              </span>
            )}
          </div>
        )}

        <p className="whitespace-pre-wrap text-[15px] leading-relaxed">{message.text}</p>

        {!isUser && <AudioPlayer text={message.text} language={message.language} />}

        {!isUser && message.needsEscalation && onEscalate && (
          <div className="mt-3.5 border-t border-sandstone-100 pt-3">
            <button
              type="button"
              onClick={() => onEscalate(message.originalQuestion || '')}
              className="btn-saffron px-3.5 py-2 text-xs"
            >
              <LifeBuoy className="h-3.5 w-3.5" />
              Request Human Helpdesk
            </button>
          </div>
        )}
      </div>

      {isUser && (
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-saffron-100 text-saffron-700 ring-1 ring-saffron-200">
          <User className="h-4 w-4" />
        </div>
      )}
    </div>
  );
}
