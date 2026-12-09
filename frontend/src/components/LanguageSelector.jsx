import { Globe } from 'lucide-react';
import { SUPPORTED_LANGUAGES } from '../utils/languages';
import { useLanguage } from '../hooks/useLanguage';

export default function LanguageSelector({ compact = false }) {
  const { language, setLanguage } = useLanguage();

  return (
    <div className="flex items-center gap-2">
      <Globe className="h-4 w-4 text-godavari-700" aria-hidden="true" />
      <label htmlFor={compact ? 'lang-select-compact' : 'lang-select'} className="sr-only">
        Select Language
      </label>
      <select
        id={compact ? 'lang-select-compact' : 'lang-select'}
        value={language}
        onChange={(e) => setLanguage(e.target.value)}
        className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-slate-800 shadow-sm focus:border-godavari-600 focus:outline-none"
      >
        {SUPPORTED_LANGUAGES.map((lang) => (
          <option key={lang.code} value={lang.code}>
            {lang.nativeName} ({lang.name})
          </option>
        ))}
      </select>
    </div>
  );
}
