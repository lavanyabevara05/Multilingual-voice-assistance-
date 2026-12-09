import { Loader2 } from 'lucide-react';

export default function LoadingIndicator({ label = 'Searching verified pilgrim info...' }) {
  return (
    <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-600 shadow-sm">
      <Loader2 className="h-4 w-4 animate-spin text-godavari-600" />
      <span>{label}</span>
    </div>
  );
}
