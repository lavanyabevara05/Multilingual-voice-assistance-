import { Link } from 'react-router-dom';
import { Globe, MessageCircle, PhoneCall, ArrowRight, Info } from 'lucide-react';
import { useLanguage } from '../hooks/useLanguage';
import { UI_TRANSLATIONS } from '../data/translations';

const CARD_META = {
  website: {
    icon: Globe,
    bg: 'bg-saffron-50 text-saffron-700 ring-saffron-200',
    border: 'border-saffron-200/80',
  },
  whatsapp: {
    icon: MessageCircle,
    bg: 'bg-deepteal-50 text-deepteal-700 ring-deepteal-200',
    border: 'border-deepteal-200/80',
  },
  phone: {
    icon: PhoneCall,
    bg: 'bg-godavari-50 text-godavari-700 ring-godavari-200',
    border: 'border-godavari-200/80',
  },
};

export default function AssistanceChannels() {
  const { language } = useLanguage();
  const t = (UI_TRANSLATIONS[language] || UI_TRANSLATIONS.en).channels;

  return (
    <section className="festival-pattern border-b border-sandstone-200 py-12 sm:py-16">
      <div className="page-container space-y-8">
        <div className="mx-auto max-w-2xl text-center">
          <span className="inline-flex items-center rounded-full border border-deepteal-200 bg-deepteal-50 px-3.5 py-1 text-xs font-semibold text-deepteal-800">
            {t.eyebrow}
          </span>
          <h2 className="mt-3 font-display text-2xl font-bold text-stone-900 sm:text-4xl">
            {t.title}
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-stone-600 sm:text-base">
            {t.subtitle}
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          {t.cards.map((card) => {
            const meta = CARD_META[card.id] || CARD_META.website;
            const Icon = meta.icon;

            return (
              <div
                key={card.id}
                className={`card-clean flex flex-col justify-between border ${meta.border} p-6 sm:p-7`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <div
                      className={`flex h-12 w-12 items-center justify-center rounded-2xl ring-1 ${meta.bg}`}
                    >
                      <Icon className="h-6 w-6" />
                    </div>
                    <span className="rounded-full bg-sandstone-100 px-3 py-1 text-[11px] font-semibold text-stone-700">
                      {card.badge}
                    </span>
                  </div>

                  <h3 className="mt-5 text-xl font-bold text-stone-900">{card.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-stone-600">{card.desc}</p>
                </div>

                <div className="mt-6 border-t border-sandstone-100 pt-4">
                  {card.id === 'website' ? (
                    <Link to="/assistant" className="btn-saffron w-full py-2.5 text-sm">
                      {card.cta}
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  ) : (
                    <div className="space-y-2">
                      <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-saffron-50/70 px-3 py-2 text-xs text-saffron-800">
                        <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                        <span>{card.placeholder}</span>
                      </div>
                      <Link
                        to="/about"
                        className="inline-flex items-center gap-1 text-xs font-semibold text-deepteal-700 hover:underline"
                      >
                        {card.cta}
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
