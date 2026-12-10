import { Sparkles } from 'lucide-react';

export default function LoadingIndicator({ label = 'Finding verified pilgrim guidance...' }) {
  return (
    <div className="inline-flex items-center gap-3 rounded-2xl border border-deepteal-100 bg-white px-4 py-3 text-sm text-slate-700 shadow-soft">
      <div className="flex h-7 w-7 items-center justify-center rounded-full bg-deepteal-50 text-deepteal-700">
        <Sparkles className="h-4 w-4 animate-pulse" />
      </div>
      <div className="flex items-center gap-2">
        <span className="font-medium">{label}</span>
        <span className="flex items-center gap-1" aria-hidden="true">
          <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-saffron-500 [animation-delay:-0.3s]" />
          <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-deepteal-600 [animation-delay:-0.15s]" />
          <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-godavari-600" />
        </span>
      </div>
    </div>
  );
}
