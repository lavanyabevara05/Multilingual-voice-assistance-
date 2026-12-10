import { Link } from 'react-router-dom';
import { PhoneCall, MessageCircle, Mail, Sparkles } from 'lucide-react';
import { useLanguage } from '../hooks/useLanguage';
import { UI_TRANSLATIONS } from '../data/translations';
import { BRAND } from '../assets/brandTheme';

export default function Footer() {
  const { language } = useLanguage();
  const t = UI_TRANSLATIONS[language] || UI_TRANSLATIONS.en;

  return (
    <footer className="border-t border-indigo-200/70 bg-gradient-to-br from-[#1e1b4b] via-[#272462] to-[#4a1942] py-10 text-indigo-100">
      <div className="page-container">
        <div className="grid gap-8 md:grid-cols-12">
          <div className="space-y-3 md:col-span-5">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 to-pink-500 text-white shadow-sm">
                <Sparkles className="h-4 w-4" />
              </div>
              <div>
                <p className="text-base font-bold text-white">{t.brandName}</p>
                <p className="text-xs text-pink-200">{t.tagline}</p>
              </div>
            </div>
            <p className="text-xs leading-relaxed text-indigo-100/80">{t.footer.description}</p>
            <p className="rounded-xl border border-pink-300/30 bg-indigo-950/50 px-3 py-2 text-[11px] leading-relaxed text-pink-100">
              {BRAND.demoNotice}
            </p>
          </div>

          <div className="space-y-2.5 md:col-span-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-white">
              {t.footer.contactTitle}
            </h3>
            <ul className="space-y-2 text-xs text-indigo-100/90">
              <li className="flex items-start gap-2">
                <PhoneCall className="mt-0.5 h-3.5 w-3.5 shrink-0 text-pink-300" />
                <span>{t.footer.helplineLabel}</span>
              </li>
              <li className="flex items-start gap-2">
                <MessageCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-sky-300" />
                <span>{t.footer.whatsappLabel}</span>
              </li>
              <li className="flex items-start gap-2">
                <Mail className="mt-0.5 h-3.5 w-3.5 shrink-0 text-pink-200" />
                <span>{t.footer.emailLabel}</span>
              </li>
            </ul>
          </div>

          <div className="space-y-2.5 md:col-span-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-white">
              {t.footer.linksTitle}
            </h3>
            <nav className="flex flex-col gap-2 text-xs" aria-label="Footer navigation">
              <Link to="/" className="hover:text-pink-200">
                {t.nav.home}
              </Link>
              <Link to="/assistant" className="hover:text-pink-200">
                {t.nav.assistant}
              </Link>
              <Link to="/information" className="hover:text-pink-200">
                {t.nav.information}
              </Link>
              <Link to="/helpdesk" className="hover:text-pink-200">
                {t.nav.helpdesk}
              </Link>
              <Link to="/about" className="hover:text-pink-200">
                {t.nav.about}
              </Link>
            </nav>
          </div>
        </div>

        <div className="mt-8 border-t border-white/15 pt-5 text-center text-xs text-indigo-200/75 sm:flex sm:items-center sm:justify-between sm:text-left">
          <p>PUSHKARA MITRA • Godavari Pushkaralu 2027 Pilgrim Assistance Prototype</p>
          <p className="mt-1 sm:mt-0">Frontend Demonstration • Ready for Backend AI &amp; Official Data Sync</p>
        </div>
      </div>
    </footer>
  );
}
