import { useEffect, useRef, useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { Menu, X, Globe, Sparkles, ChevronDown, Check } from 'lucide-react';
import { useLanguage } from '../hooks/useLanguage';
import { SUPPORTED_LANGUAGES } from '../utils/languages';
import { UI_TRANSLATIONS } from '../data/translations';

export default function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [langOpen, setLangOpen] = useState(false);
  const dropdownRef = useRef(null);
  const { language, setLanguage, languageMeta } = useLanguage();
  const t = UI_TRANSLATIONS[language] || UI_TRANSLATIONS.en;

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setLangOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const navLinks = [
    { to: '/', label: t.nav.home },
    { to: '/assistant', label: t.nav.assistant },
    { to: '/information', label: t.nav.information },
    { to: '/helpdesk', label: t.nav.helpdesk },
    { to: '/about', label: t.nav.about },
  ];

  return (
    <header className="sticky top-0 z-50 border-b border-indigo-100/90 bg-gradient-to-r from-[#eef4ff]/95 via-[#f7f5ff]/95 to-[#fff0fa]/95 backdrop-blur-md">
      {/* Periwinkle Sky -> Lavender -> Pastel Pink Top Accent Ribbon */}
      <div className="h-1.5 w-full bg-gradient-to-r from-blue-500 via-indigo-500 to-pink-500" />

      <div className="page-container flex items-center justify-between gap-3 py-3">
        {/* Brand Identity */}
        <Link to="/" className="group flex items-center gap-3" onClick={() => setMenuOpen(false)}>
          <div className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-500 via-indigo-500 to-pink-500 text-white shadow-sm ring-2 ring-pink-200/80 transition-transform group-hover:scale-105">
            <Sparkles className="h-5 w-5" />
          </div>
          <div>
            <span className="block text-base font-extrabold tracking-tight text-indigo-950 sm:text-lg">
              {t.brandName}
            </span>
            <span className="hidden text-[11px] font-semibold text-indigo-600 sm:block">
              Godavari Pushkaralu 2027
            </span>
          </div>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden items-center gap-1 lg:flex" aria-label="Main navigation">
          {navLinks.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) =>
                `rounded-full px-3.5 py-2 text-sm font-semibold transition-all ${
                  isActive
                    ? 'bg-gradient-to-r from-indigo-600 to-pink-500 text-white shadow-sm'
                    : 'text-indigo-900/80 hover:bg-white/80 hover:text-indigo-950'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        {/* Desktop Neat Language Dropdown */}
        <div ref={dropdownRef} className="relative hidden md:block">
          <button
            type="button"
            onClick={() => setLangOpen((prev) => !prev)}
            aria-haspopup="listbox"
            aria-expanded={langOpen}
            aria-label="Select language"
            className="inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-white/90 px-3.5 py-1.5 text-xs font-bold text-indigo-950 shadow-sm transition-all hover:border-pink-300 hover:bg-white"
          >
            <Globe className="h-3.5 w-3.5 text-indigo-600" aria-hidden="true" />
            <span>{languageMeta.nativeName}</span>
            <ChevronDown
              className={`h-3.5 w-3.5 text-pink-600 transition-transform duration-200 ${
                langOpen ? 'rotate-180' : ''
              }`}
            />
          </button>

          {langOpen && (
            <ul
              role="listbox"
              aria-label="Supported languages"
              className="animate-fade-up absolute right-0 z-50 mt-2 w-52 overflow-hidden rounded-2xl border border-indigo-100 bg-white p-1.5 shadow-xl ring-1 ring-indigo-900/5"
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
                        setLangOpen(false);
                      }}
                      className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs font-semibold transition-colors ${
                        selected
                          ? 'bg-gradient-to-r from-indigo-600 to-pink-500 text-white shadow-sm'
                          : 'text-indigo-950 hover:bg-gradient-to-r hover:from-blue-50 hover:to-pink-50'
                      }`}
                    >
                      <span>
                        {lang.nativeName}{' '}
                        <span className={selected ? 'text-pink-100' : 'text-slate-400'}>
                          ({lang.name})
                        </span>
                      </span>
                      {selected && <Check className="h-3.5 w-3.5 text-white" />}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Mobile Menu Button */}
        <button
          type="button"
          onClick={() => setMenuOpen((prev) => !prev)}
          className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-sandstone-300 bg-white text-stone-700 hover:bg-sandstone-50 lg:hidden"
          aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={menuOpen}
        >
          {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile Navigation Drawer */}
      {menuOpen && (
        <div className="border-t border-sandstone-200 bg-white px-4 py-4 shadow-lg lg:hidden">
          <nav className="flex flex-col gap-1.5" aria-label="Mobile navigation">
            {navLinks.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                onClick={() => setMenuOpen(false)}
                className={({ isActive }) =>
                  `rounded-xl px-3.5 py-2.5 text-sm font-semibold ${
                    isActive
                      ? 'bg-saffron-50 text-saffron-800 ring-1 ring-saffron-200'
                      : 'text-stone-700 hover:bg-sandstone-50'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="mt-4 border-t border-sandstone-100 pt-3">
            <label
              htmlFor="mobile-lang-select"
              className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-stone-500"
            >
              <Globe className="h-3.5 w-3.5 text-deepteal-700" />
              Language / భాష / भाषा / தமிழ் / ଓଡ଼ିଆ
            </label>
            <select
              id="mobile-lang-select"
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              className="w-full rounded-2xl border border-saffron-200 bg-saffron-50/50 px-3.5 py-2.5 text-sm font-semibold text-stone-800 focus:border-deepteal-700 focus:outline-none"
            >
              {SUPPORTED_LANGUAGES.map((lang) => (
                <option key={lang.code} value={lang.code}>
                  {lang.nativeName} ({lang.name})
                </option>
              ))}
            </select>
          </div>
        </div>
      )}
    </header>
  );
}
