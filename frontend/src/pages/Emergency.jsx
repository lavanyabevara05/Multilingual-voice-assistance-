import { useEffect, useState } from 'react';
import { AlertTriangle, Phone } from 'lucide-react';
import { fetchEmergencyContacts } from '../services/chatService';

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
          'Unable to load emergency directory from backend. Official 2027 emergency numbers are pending verification.'
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-amber-300 bg-amber-50 p-5 text-amber-900">
        <div className="flex items-start gap-3">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
          <div>
            <h1 className="text-xl font-bold">Emergency Information Directory</h1>
            <p className="mt-1 text-sm">
              {notice ||
                'DEMO DATA ONLY: Official Godavari Pushkaralu 2027 emergency contacts will be populated exclusively from verified government and festival authorities.'}
            </p>
          </div>
        </div>
      </div>

      {loading ? (
        <p className="text-sm text-slate-600">Loading emergency placeholders...</p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {contacts.map((item) => (
            <div
              key={item.id}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-base font-bold text-slate-900">{item.service}</h2>
                <span className="rounded bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
                  {item.status || 'DEMO PLACEHOLDER'}
                </span>
              </div>
              <p className="mt-2 flex items-center gap-2 text-sm font-semibold text-godavari-700">
                <Phone className="h-4 w-4" />
                {item.contactPlaceholder}
              </p>
              <p className="mt-2 text-xs text-slate-600">{item.notes}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
