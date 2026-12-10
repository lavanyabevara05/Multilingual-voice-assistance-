import { useEffect, useRef, useState } from 'react';
import { Globe, ChevronDown, Check } from 'lucide-react';
import { SUPPORTED_LANGUAGES, getLanguageMeta } from '../utils/languages';
import { useLanguage } from '../hooks/useLanguage';

export default function LanguageSelector({ compact = false }) {
  const { language, setLanguage } = useLanguage();
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);
  const active = getLanguageMeta(language);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div ref={containerRef} className="relative inline-block text-left">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label="Select language"
        className={`inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white font-medium text-slate-800 transition-colors hover:border-deepteal-700 ${
          compact ? 'px-3 py-1.5 text-xs' : 'px-3.5 py-2 text-sm'
        }`}
      >
        <Globe className="h-4 w-4 text-deepteal-700" aria-hidden="true" />
        <span>{compact ? active.nativeName : `${active.nativeName} (${active.name})`}</span>
        <ChevronDown className="h-3.5 w-3.5 text-slate-500" />
      </button>

      {open && (
        <ul
          role="listbox"
          aria-label="Supported languages"
          className="absolute right-0 z-50 mt-1.5 w-52 rounded-lg border border-slate-200 bg-white p-1 shadow-lg"
        >
          {SUPPORTED_LANGUAGES.map((lang) => {
            const selected = lang.code === language;
            return (
              <li key={lang.code}>
                <button
                  type="button"
                  role="option"
                  aria-selected={selected}
                  onClick={() => {
                    setLanguage(lang.code);
                    setOpen(false);
                  }}
                  className={`flex w-full items-center justify-between rounded-md px-3 py-2 text-left text-sm ${
                    selected
                      ? 'bg-deepteal-50 font-semibold text-deepteal-800'
                      : 'text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <span>
                    {lang.nativeName} <span className="text-xs text-slate-500">({lang.name})</span>
                  </span>
                  {selected && <Check className="h-4 w-4 text-deepteal-700" />}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
