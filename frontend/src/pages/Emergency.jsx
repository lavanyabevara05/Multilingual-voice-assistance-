import { useEffect, useState } from 'react';
import { AlertTriangle, PhoneCall, MapPin, ShieldAlert } from 'lucide-react';
import { fetchEmergencyContacts } from '../services/chatService';

const HELPLINE_NUMBER = (import.meta.env.VITE_HELPLINE_NUMBER || '').trim();

export default function Emergency() {
  const [contacts, setContacts] = useState([]);
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    fetchEmergencyContacts()
      .then((res) => {
        if (!active) return;
        setContacts(res.data || []);
        setNotice(res.notice || '');
      })
      .catch(() => {
        if (!active) return;
        setNotice(
          'Unable to connect to the backend service. Verified 2027 emergency contacts are pending official publication.'
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const telUrl = HELPLINE_NUMBER
    ? `tel:${HELPLINE_NUMBER.replace(/\s+/g, '')}`
    : null;

  return (
    <div className="bg-white py-10 sm:py-14">
      <div className="page-container space-y-10">
        {/* Heading & Call-for-Help Banner */}
        <section className="rounded-xl border border-red-200 bg-red-50/60 p-6 sm:p-8">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
            <div className="max-w-2xl space-y-2">
              <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-red-700">
                <AlertTriangle className="h-4 w-4" />
                <span>Verified Emergency Information</span>
              </div>
              <h1 className="text-3xl font-bold text-slate-900">Emergency Assistance</h1>
              <p className="text-sm leading-relaxed text-slate-700">
                {notice ||
                  'Only verified official Godavari Pushkaralu 2027 emergency contacts and help points will be published here.'}
              </p>
            </div>

            <div className="shrink-0">
              {telUrl ? (
                <a
                  href={telUrl}
                  className="inline-flex items-center gap-2 rounded-lg bg-red-700 px-5 py-3 text-sm font-semibold text-white hover:bg-red-800"
                >
                  <PhoneCall className="h-4 w-4" />
                  Call for Help ({HELPLINE_NUMBER})
                </a>
              ) : (
                <div className="rounded-lg border border-red-200 bg-white px-4 py-3 text-xs text-red-800">
                  <strong>Call for Help:</strong> Verified emergency helpline number pending
                  administrator configuration.
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Verified Emergency Contacts */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xl font-bold text-slate-900">Emergency Contacts</h2>
            <span className="rounded-md border border-amber-200 bg-saffron-50 px-2.5 py-1 text-xs font-semibold text-saffron-700">
              Administrator Placeholder Notice
            </span>
          </div>

          {loading ? (
            <div className="card-clean p-6 text-sm text-slate-600">
              Loading emergency contact records...
            </div>
          ) : contacts.length === 0 ? (
            <div className="card-clean p-6 text-sm text-slate-600">
              No verified emergency contacts are loaded. Administrators can populate verified
              contacts once official 2027 numbers are issued.
            </div>
          ) : (
            <div className="grid gap-5 sm:grid-cols-2">
              {contacts.map((item) => (
                <div key={item.id} className="card-clean p-6">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-base font-bold text-slate-900">{item.service}</h3>
                    <span className="rounded bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
                      {item.status || 'PENDING VERIFICATION'}
                    </span>
                  </div>
                  <p className="mt-2.5 flex items-center gap-2 text-sm font-semibold text-deepteal-800">
                    <PhoneCall className="h-4 w-4 shrink-0" />
                    <span>{item.contactPlaceholder}</span>
                  </p>
                  <p className="mt-2 text-xs leading-relaxed text-slate-600">{item.notes}</p>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Important Help Points Placeholder */}
        <section className="card-clean p-6 sm:p-8">
          <div className="flex items-center gap-2 text-slate-900">
            <MapPin className="h-5 w-5 text-deepteal-700" />
            <h2 className="text-xl font-bold">Important Help Points</h2>
          </div>
          <div className="mt-4 flex items-start gap-3 rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm text-slate-700">
            <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-saffron-600" />
            <div>
              <p className="font-semibold text-slate-900">
                Verified Help-Point Locations Unavailable (Admin Placeholder)
              </p>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                Official medical camp, police assistance booth, and river safety desk locations for
                Godavari Pushkaralu 2027 have not been published yet. Administrators will update
                this section through the Emergency Information module once verified coordinates are
                confirmed.
              </p>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
