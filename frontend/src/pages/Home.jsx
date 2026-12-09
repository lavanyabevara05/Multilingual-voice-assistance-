import { Link } from 'react-router-dom';
import { MessageSquare, PhoneCall, ShieldAlert, Languages, ArrowRight } from 'lucide-react';
import LanguageSelector from '../components/LanguageSelector';
import { BRAND } from '../assets/brandTheme';

const FEATURES = [
  {
    icon: Languages,
    title: 'Multilingual Guidance',
    description:
      'Designed to assist pilgrims in Telugu, Hindi, Tamil, Kannada, Marathi, Odia, and English.',
  },
  {
    icon: MessageSquare,
    title: 'Verified FAQ Retrieval',
    description:
      'Answers questions about ghats, water, toilets, transport, and medical aid without inventing facts.',
  },
  {
    icon: ShieldAlert,
    title: 'Human Helpdesk Escalation',
    description:
      'When verified data is unavailable, pilgrims are safely connected to human helpdesk tickets.',
  },
  {
    icon: PhoneCall,
    title: 'Voice & Omnichannel Ready',
    description:
      'Includes browser voice input/output fallback and modular stubs for BHASHINI, WhatsApp, and IVR.',
  },
];

export default function Home() {
  return (
    <div className="space-y-12">
      <section className="overflow-hidden rounded-3xl bg-gradient-to-br from-godavari-900 via-godavari-700 to-sky-600 px-6 py-12 text-white shadow-lg sm:px-10">
        <div className="grid items-center gap-8 md:grid-cols-2">
          <div className="space-y-5">
            <span className="inline-block rounded-full bg-white/15 px-3 py-1 text-xs font-semibold tracking-wide text-amber-200">
              {BRAND.event} • Hackathon MVP
            </span>
            <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
              {BRAND.name}
            </h1>
            <p className="text-lg font-medium text-sky-100">{BRAND.tagline}</p>
            <p className="text-sm leading-relaxed text-sky-100/90">
              A multilingual, voice-enabled pilgrim information assistant built to help visitors
              find reliable guidance on ghats, drinking water, sanitation, transport, medical aid,
              and emergency support.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Link
                to="/assistant"
                className="inline-flex items-center gap-2 rounded-xl bg-saffron-500 px-5 py-3 text-sm font-semibold text-white shadow hover:bg-saffron-600"
              >
                Open Assistant
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/emergency"
                className="inline-flex items-center gap-2 rounded-xl border border-white/30 bg-white/10 px-5 py-3 text-sm font-semibold text-white hover:bg-white/20"
              >
                Emergency Info
              </Link>
            </div>
          </div>

          <div className="rounded-2xl bg-white/95 p-6 text-slate-900 shadow-md">
            <img
              src="/images/pushkara-emblem.svg"
              alt="Pushkara Mitra river and sun emblem"
              className="mb-4 h-24 w-full rounded-xl object-cover"
            />
            <h2 className="text-sm font-bold text-slate-800">Choose Your Preferred Language</h2>
            <p className="mb-3 mt-1 text-xs text-slate-500">
              Your language selection carries directly into the voice and text assistant.
            </p>
            <LanguageSelector />
            <p className="mt-4 rounded-lg bg-amber-50 p-2.5 text-xs text-amber-800">
              {BRAND.demoNotice}
            </p>
          </div>
        </div>
      </section>

      <section>
        <h2 className="mb-6 text-xl font-bold text-slate-900">Platform Highlights</h2>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map((feature) => {
            const Icon = feature.icon;
            return (
              <div
                key={feature.title}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
              >
                <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-godavari-50 text-godavari-700">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="text-sm font-bold text-slate-900">{feature.title}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                  {feature.description}
                </p>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
