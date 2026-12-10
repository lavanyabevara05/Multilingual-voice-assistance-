import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Search,
  X,
  Waves,
  HeartPulse,
  Bus,
  Car,
  Utensils,
  Droplets,
  Bath,
  LifeBuoy,
  MapPin,
  ArrowRight,
  Info,
  Accessibility,
  Mic,
} from 'lucide-react';
import { useLanguage } from '../hooks/useLanguage';
import { UI_TRANSLATIONS } from '../data/translations';
import { PILGRIM_FACILITIES } from '../data/demoData';

const ICON_MAP = {
  Waves,
  HeartPulse,
  Bus,
  Car,
  Utensils,
  Droplets,
  Bath,
  LifeBuoy,
};

const ACCENT_CLASSES = {
  saffron: 'bg-saffron-50 text-saffron-700 ring-saffron-200',
  rose: 'bg-rose-50 text-rose-700 ring-rose-200',
  godavari: 'bg-godavari-50 text-godavari-700 ring-godavari-200',
  amber: 'bg-amber-50 text-amber-700 ring-amber-200',
  deepteal: 'bg-deepteal-50 text-deepteal-700 ring-deepteal-200',
};

export default function PilgrimInformation() {
  const { language } = useLanguage();
  const t = (UI_TRANSLATIONS[language] || UI_TRANSLATIONS.en).info;
  const [query, setQuery] = useState('');
  const [selectedFacility, setSelectedFacility] = useState(null);

  const filteredFacilities = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return PILGRIM_FACILITIES;
    return PILGRIM_FACILITIES.filter((item) => {
      const searchable = [
        item.title.en,
        item.title.te,
        item.title.hi,
        item.shortDesc.en,
        item.shortDesc.te,
        item.shortDesc.hi,
        item.details.en,
      ]
        .join(' ')
        .toLowerCase();
      return searchable.includes(q);
    });
  }, [query]);

  return (
    <section className="festival-pattern py-8 sm:py-12">
      <div className="page-container space-y-10">
        {/* Header & Search */}
        <div className="mx-auto max-w-3xl space-y-4 text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-deepteal-200 bg-deepteal-50 px-3.5 py-1 text-xs font-semibold text-deepteal-800">
            {t.eyebrow}
          </span>
          <h1 className="font-display text-3xl font-bold text-stone-900 sm:text-4xl">
            {t.title}
          </h1>
          <p className="text-sm leading-relaxed text-stone-600 sm:text-base">{t.subtitle}</p>

          <div className="inline-flex items-center gap-2 rounded-full border border-amber-200 bg-amber-50 px-4 py-1.5 text-xs font-semibold text-amber-900">
            <Info className="h-3.5 w-3.5 shrink-0 text-amber-700" />
            <span>{t.demoNotice}</span>
          </div>

          {/* Search Bar */}
          <div className="relative mx-auto mt-4 max-w-xl">
            <Search className="pointer-events-none absolute left-4 top-3.5 h-5 w-5 text-stone-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t.searchPlaceholder}
              aria-label={t.searchPlaceholder}
              className="w-full rounded-full border border-sandstone-300 bg-white py-3 pl-12 pr-11 text-sm text-stone-900 shadow-card placeholder:text-stone-400 focus:border-deepteal-700 focus:outline-none focus:ring-2 focus:ring-deepteal-700/15 sm:text-base"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Clear search"
                className="absolute right-3.5 top-2.5 rounded-full p-1 text-stone-400 hover:bg-sandstone-100 hover:text-stone-700"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>

        {/* 8 Facility Cards Grid */}
        {filteredFacilities.length === 0 ? (
          <div className="card-surface mx-auto max-w-lg p-8 text-center">
            <p className="text-sm font-medium text-stone-600">{t.noResults}</p>
            <button
              type="button"
              onClick={() => setQuery('')}
              className="btn-outline mt-4 px-4 py-2 text-xs"
            >
              Reset Search
            </button>
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {filteredFacilities.map((facility) => {
              const Icon = ICON_MAP[facility.iconName] || LifeBuoy;
              const accentClass = ACCENT_CLASSES[facility.accent] || ACCENT_CLASSES.saffron;
              const title = facility.title[language] || facility.title.en;
              const shortDesc = facility.shortDesc[language] || facility.shortDesc.en;

              return (
                <div
                  key={facility.id}
                  className="card-clean flex flex-col justify-between p-5 sm:p-6"
                >
                  <div>
                    <div
                      className={`inline-flex h-12 w-12 items-center justify-center rounded-2xl ring-1 ${accentClass}`}
                    >
                      <Icon className="h-6 w-6" />
                    </div>

                    <h2 className="mt-4 text-lg font-bold text-stone-900">{title}</h2>
                    <p className="mt-1.5 text-sm leading-relaxed text-stone-600">{shortDesc}</p>
                  </div>

                  <div className="mt-5 border-t border-sandstone-100 pt-4">
                    <button
                      type="button"
                      onClick={() => setSelectedFacility(facility)}
                      className="inline-flex w-full items-center justify-center gap-1.5 rounded-full border border-sandstone-300 bg-sandstone-50/70 px-4 py-2 text-xs font-bold text-stone-800 transition-colors hover:border-deepteal-600 hover:bg-deepteal-50 hover:text-deepteal-800"
                    >
                      <span>{t.viewDetails}</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Map Placeholder Section */}
        <div className="card-surface overflow-hidden p-6 sm:p-8">
          <div className="flex flex-col justify-between gap-4 border-b border-sandstone-200 pb-5 md:flex-row md:items-center">
            <div>
              <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-deepteal-700">
                <MapPin className="h-4 w-4" />
                <span>Navigation &amp; Sector Overview</span>
              </div>
              <h2 className="mt-1 font-display text-2xl font-bold text-stone-900">
                {t.mapTitle}
              </h2>
              <p className="mt-1 max-w-2xl text-sm text-stone-600">{t.mapSubtitle}</p>
            </div>

            <span className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-full border border-amber-300 bg-amber-50 px-3.5 py-1.5 text-xs font-bold text-amber-900">
              <Info className="h-3.5 w-3.5" />
              Awaiting Official GIS Data
            </span>
          </div>

          <div className="mt-6 flex min-h-[260px] flex-col items-center justify-center rounded-2xl border-2 border-dashed border-sandstone-300 bg-gradient-to-br from-sandstone-50 via-white to-deepteal-50/50 p-6 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-deepteal-100 text-deepteal-800">
              <MapPin className="h-7 w-7" />
            </div>
            <h3 className="mt-4 text-base font-bold text-stone-900">
              Interactive Festival Location Map Placeholder
            </h3>
            <p className="mt-1.5 max-w-lg text-xs leading-relaxed text-stone-600 sm:text-sm">
              Verified 2027 coordinates for Bathing Ghats, Medical Camps, Drinking Water Kiosks,
              Shuttle Stops, and Parking Zones are not yet published. Placeholder markers are
              intentionally omitted to ensure accuracy.
            </p>
            <div className="mt-4 flex flex-wrap justify-center gap-2 text-[11px] font-semibold text-stone-600">
              <span className="rounded-full border border-sandstone-200 bg-white px-3 py-1">
                Ghat Sector Layer (Pending)
              </span>
              <span className="rounded-full border border-sandstone-200 bg-white px-3 py-1">
                Medical &amp; Aid Layer (Pending)
              </span>
              <span className="rounded-full border border-sandstone-200 bg-white px-3 py-1">
                Shuttle &amp; Parking Layer (Pending)
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Facility Details Modal */}
      {selectedFacility && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/60 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="facility-modal-title"
        >
          <div className="animate-fade-up w-full max-w-lg overflow-hidden rounded-3xl border border-sandstone-200 bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-sandstone-200 bg-sandstone-50 px-6 py-4">
              <div className="flex items-center gap-3">
                {(() => {
                  const Icon = ICON_MAP[selectedFacility.iconName] || LifeBuoy;
                  const accentClass =
                    ACCENT_CLASSES[selectedFacility.accent] || ACCENT_CLASSES.saffron;
                  return (
                    <div
                      className={`flex h-10 w-10 items-center justify-center rounded-xl ring-1 ${accentClass}`}
                    >
                      <Icon className="h-5 w-5" />
                    </div>
                  );
                })()}
                <div>
                  <h3 id="facility-modal-title" className="text-lg font-bold text-stone-900">
                    {selectedFacility.title[language] || selectedFacility.title.en}
                  </h3>
                  <span className="text-[11px] font-semibold text-amber-700">
                    {selectedFacility.statusBadge}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedFacility(null)}
                aria-label="Close modal"
                className="rounded-full p-1.5 text-stone-500 hover:bg-sandstone-200/70 hover:text-stone-900"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-4 p-6">
              <p className="text-sm leading-relaxed text-stone-700">
                {selectedFacility.details[language] || selectedFacility.details.en}
              </p>

              <div className="flex items-start gap-2.5 rounded-2xl border border-deepteal-200 bg-deepteal-50/70 p-3.5 text-xs text-deepteal-900">
                <Accessibility className="mt-0.5 h-4 w-4 shrink-0 text-deepteal-700" />
                <div>
                  <span className="font-bold">Accessibility Note: </span>
                  <span>{selectedFacility.accessibility}</span>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setSelectedFacility(null)}
                  className="btn-outline px-4 py-2 text-xs"
                >
                  Close
                </button>
                <Link
                  to="/assistant"
                  onClick={() => setSelectedFacility(null)}
                  className="btn-saffron px-4 py-2 text-xs"
                >
                  <Mic className="h-3.5 w-3.5" />
                  Ask AI Assistant
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
