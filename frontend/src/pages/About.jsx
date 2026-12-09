import { Info } from 'lucide-react';

const MODULES = [
  { name: 'Backend & MongoDB API', status: 'MVP Starter Ready', owner: 'Hajarabee' },
  { name: 'AI, Speech & Translation (BHASHINI / Gemini)', status: 'Modular Stubs / Demo Fallback', owner: 'Sudhiksha' },
  { name: 'Frontend & Pilgrim UI', status: 'MVP Starter Ready', owner: 'Lavanya' },
  { name: 'WhatsApp & Telephony (Twilio)', status: 'Integration Stubs (In Development)', owner: 'Keerthi' },
  { name: 'FAQ Data, Helpdesk & Admin Dashboard', status: 'Demo Store & Dashboard Placeholder', owner: 'Samatha' },
];

export default function About() {
  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-3 flex items-center gap-2 text-godavari-700">
          <Info className="h-5 w-5" />
          <h1 className="text-2xl font-bold text-slate-900">About Pushkara Mitra</h1>
        </div>
        <p className="text-sm leading-relaxed text-slate-700">
          <strong>Pushkara Mitra</strong> (*Every Pilgrim. Every Language. One Assistant.*) is a
          hackathon initiative for Godavari Pushkaralu 2027. It aims to provide accurate,
          accessible, multilingual guidance to pilgrims while strictly preventing AI fabrication of
          official schedules, locations, or emergency numbers.
        </p>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="mb-4 text-lg font-bold text-slate-900">Module Ownership & Status</h2>
        <div className="divide-y divide-slate-100">
          {MODULES.map((mod) => (
            <div key={mod.name} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
              <div>
                <p className="font-semibold text-slate-900">{mod.name}</p>
                <p className="text-xs text-slate-500">Module Owner: {mod.owner}</p>
              </div>
              <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700">
                {mod.status}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
