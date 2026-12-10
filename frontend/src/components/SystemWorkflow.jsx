import { Link } from 'react-router-dom';
import {
  Globe,
  MessageCircle,
  PhoneCall,
  Cpu,
  Database,
  Languages,
  LifeBuoy,
  ArrowDown,
  ArrowRight,
} from 'lucide-react';
import { useLanguage } from '../hooks/useLanguage';
import { UI_TRANSLATIONS } from '../data/translations';

const CHANNEL_ICONS = [Globe, MessageCircle, PhoneCall];
const CORE_ICONS = [Cpu, Database, Languages];

export default function SystemWorkflow() {
  const { language } = useLanguage();
  const t = (UI_TRANSLATIONS[language] || UI_TRANSLATIONS.en).workflow;

  return (
    <section className="festival-pattern border-b border-indigo-100 py-12 sm:py-16">
      <div className="page-container space-y-8">
        <div className="mx-auto max-w-2xl text-center">
          <span className="inline-flex items-center rounded-full border border-pink-200 bg-pink-50 px-3.5 py-1 text-xs font-semibold text-pink-700">
            {t.eyebrow}
          </span>
          <h2 className="mt-3 font-display text-2xl font-bold text-indigo-950 sm:text-4xl">
            {t.title}
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-600 sm:text-base">
            {t.subtitle}
          </p>
        </div>

        {/* Visual Flow Diagram */}
        <div className="rounded-3xl border border-indigo-100 bg-white/85 p-5 shadow-card backdrop-blur-sm sm:p-8">
          {/* Step 1: Three Input Channels */}
          <div className="grid gap-4 md:grid-cols-3">
            {t.channels.map((ch, idx) => {
              const Icon = CHANNEL_ICONS[idx] || Globe;
              return (
                <div
                  key={ch.title}
                  className="flex items-center gap-3.5 rounded-2xl border border-sandstone-200 bg-white p-4 shadow-sm"
                >
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-saffron-50 text-saffron-700 ring-1 ring-saffron-200">
                    <Icon className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-xs font-extrabold tracking-wider text-saffron-700">
                      {ch.title}
                    </p>
                    <p className="text-sm font-semibold text-stone-800">{ch.sub}</p>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Converging Arrows */}
          <div className="my-4 flex items-center justify-center gap-12 text-deepteal-600" aria-hidden="true">
            <ArrowDown className="hidden h-5 w-5 md:block" />
            <ArrowDown className="h-6 w-6 animate-bounce" />
            <ArrowDown className="hidden h-5 w-5 md:block" />
          </div>

          {/* Step 2: Unified Processing Pipeline */}
          <div className="grid gap-4 lg:grid-cols-3">
            {t.coreSteps.map((step, idx) => {
              const Icon = CORE_ICONS[idx] || Cpu;
              return (
                <div key={step.title} className="relative flex items-stretch">
                  <div className="flex w-full items-center gap-3.5 rounded-2xl border border-deepteal-200 bg-gradient-to-br from-deepteal-50/70 to-white p-4 shadow-sm">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-deepteal-700 text-white shadow-sm">
                      <Icon className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="text-xs font-extrabold tracking-wide text-deepteal-800">
                        {step.title}
                      </p>
                      <p className="mt-0.5 text-xs text-stone-600">{step.sub}</p>
                    </div>
                  </div>
                  {idx < t.coreSteps.length - 1 && (
                    <ArrowRight
                      className="hidden shrink-0 self-center text-deepteal-500 lg:mx-1 lg:block"
                      aria-hidden="true"
                    />
                  )}
                </div>
              );
            })}
          </div>

          {/* Step 3: Human Helpdesk Fallback */}
          <div className="mt-5 flex flex-col items-start justify-between gap-4 rounded-2xl border border-amber-200 bg-amber-50/70 p-4 sm:flex-row sm:items-center sm:p-5">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-saffron-600 text-white">
                <LifeBuoy className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-bold text-stone-900">{t.fallbackTitle}</p>
                <p className="mt-0.5 text-xs leading-relaxed text-stone-700 sm:text-sm">
                  {t.fallbackDesc}
                </p>
              </div>
            </div>
            <Link to="/helpdesk" className="btn-outline shrink-0 border-amber-300 text-xs">
              View Helpdesk
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
