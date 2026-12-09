import { BRAND } from '../assets/brandTheme';

export default function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-white py-6 text-sm text-slate-600">
      <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="font-semibold text-slate-800">{BRAND.name}</p>
          <p className="text-xs text-slate-500">{BRAND.tagline}</p>
        </div>
        <p className="text-xs text-amber-700">{BRAND.demoNotice}</p>
      </div>
    </footer>
  );
}
