import { CalendarClock, Sparkles } from 'lucide-react';
import { useLanguage } from '../hooks/useLanguage';
import { UI_TRANSLATIONS } from '../data/translations';

export default function FestivalIntroduction() {
  const { language } = useLanguage();
  const t = (UI_TRANSLATIONS[language] || UI_TRANSLATIONS.en).intro;

  return (
    <section className="festival-pattern border-b border-indigo-100 py-12 sm:py-16">
      <div className="page-container">
        <div className="grid items-center gap-8 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-6">
            <div className="relative overflow-hidden rounded-3xl border border-sandstone-200 bg-sandstone-50 shadow-card">
              <img
                src="/images/about-godavari.jpg"
                alt="Sacred Kalash, marigold garlands, lotus blooms, and glowing diyas along Godavari ghat steps"
                className="h-72 w-full object-cover sm:h-96"
              />
              <div className="border-t border-sandstone-200 bg-white/95 px-5 py-3 text-xs font-medium text-stone-600">
                Sacred riverfront hospitality &amp; spiritual heritage along the Godavari
              </div>
            </div>
          </div>

          <div className="space-y-5 lg:col-span-6">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-saffron-200 bg-saffron-50 px-3.5 py-1 text-xs font-semibold text-saffron-800">
              <Sparkles className="h-3.5 w-3.5 text-saffron-600" />
              {t.eyebrow}
            </span>

            <h2 className="font-display text-2xl font-bold text-stone-900 sm:text-4xl">
              {t.title}
            </h2>

            <p className="text-base leading-relaxed text-stone-600">{t.p1}</p>
            <p className="text-base leading-relaxed text-stone-600">{t.p2}</p>

            {/* Editable Official Dates Placeholder */}
            <div className="rounded-2xl border border-amber-200 bg-gradient-to-r from-amber-50 to-sandstone-50 p-4 sm:p-5">
              <div className="flex items-start gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-saffron-700">
                  <CalendarClock className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-stone-900">{t.placeholderTitle}</h3>
                  <p className="mt-1 text-xs leading-relaxed text-stone-600 sm:text-sm">
                    {t.placeholderText}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
