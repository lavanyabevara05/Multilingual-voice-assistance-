import { Link } from 'react-router-dom';
import { Mic, Compass, ShieldCheck, Users, Globe2 } from 'lucide-react';
import SystemWorkflow from '../components/SystemWorkflow';
import { BRAND } from '../assets/brandTheme';

export default function About() {
  return (
    <div className="bg-cream-50">
      <section className="border-b border-sandstone-200 bg-white py-10 sm:py-14">
        <div className="page-container space-y-10">
          <div className="max-w-3xl space-y-3">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-saffron-200 bg-saffron-50 px-3.5 py-1 text-xs font-semibold text-saffron-800">
              About {BRAND.name}
            </span>
            <h1 className="font-display text-3xl font-bold text-stone-900 sm:text-4xl">
              {BRAND.tagline}
            </h1>
            <p className="text-base leading-relaxed text-stone-600">
              {BRAND.name} is a multilingual AI-powered pilgrim assistance platform designed for{' '}
              <strong>{BRAND.event}</strong>. It helps devotees—especially elderly citizens and
              first-time visitors—navigate bathing ghats, essential facilities, and helpdesk
              services using natural speech or text in their own language.
            </p>
          </div>

          <div className="grid items-center gap-8 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-6">
              <div className="overflow-hidden rounded-3xl border border-sandstone-200 bg-sandstone-50 shadow-card">
                <img
                  src="/images/pilgrim-support.jpg"
                  alt="Trained volunteers at a riverside pilgrim helpdesk assisting elderly visitors"
                  className="h-72 w-full object-cover sm:h-80"
                />
                <p className="border-t border-sandstone-200 bg-white px-4 py-2.5 text-xs text-stone-500">
                  Designed around compassionate human helpdesk support for senior pilgrims.
                </p>
              </div>
            </div>

            <div className="space-y-5 lg:col-span-6">
              <h2 className="font-display text-2xl font-bold text-stone-900">
                Built for Trust, Clarity &amp; Accessibility
              </h2>
              <p className="text-sm leading-relaxed text-stone-600 sm:text-base">
                During Godavari Pushkaralu, millions of pilgrims arrive from across Andhra Pradesh,
                Telangana, and neighboring states. Language barriers and scattered information often
                make simple tasks—finding drinking water, medical booths, or shuttle buses—stressful.
              </p>

              <div className="grid gap-4 sm:grid-cols-3">
                <div className="card-clean p-4">
                  <Users className="h-5 w-5 text-saffron-600" />
                  <h3 className="mt-2 text-sm font-bold text-stone-900">Elderly-First UI</h3>
                  <p className="mt-1 text-xs text-stone-600">
                    Large voice controls, clear audio playback, and uncluttered cards.
                  </p>
                </div>
                <div className="card-clean p-4">
                  <Globe2 className="h-5 w-5 text-deepteal-700" />
                  <h3 className="mt-2 text-sm font-bold text-stone-900">Multilingual</h3>
                  <p className="mt-1 text-xs text-stone-600">
                    Seamless switching across English, తెలుగు, and हिन्दी.
                  </p>
                </div>
                <div className="card-clean p-4">
                  <ShieldCheck className="h-5 w-5 text-godavari-700" />
                  <h3 className="mt-2 text-sm font-bold text-stone-900">Verified Only</h3>
                  <p className="mt-1 text-xs text-stone-600">
                    No fabricated dates or numbers; escalates gaps to human volunteers.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-3 pt-2">
                <Link to="/assistant" className="btn-saffron px-5 py-2.5 text-sm">
                  <Mic className="h-4 w-4" />
                  Try AI Voice Assistant
                </Link>
                <Link to="/information" className="btn-outline px-5 py-2.5 text-sm">
                  <Compass className="h-4 w-4 text-deepteal-700" />
                  Pilgrim Information
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      <SystemWorkflow />
    </div>
  );
}
