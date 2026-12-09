import { useEffect, useState } from 'react';
import { ClipboardList, BookOpen } from 'lucide-react';
import {
  fetchHelpdeskTickets,
  fetchFaqs,
  updateHelpdeskTicket,
} from '../services/chatService';

export default function Dashboard() {
  const [tickets, setTickets] = useState([]);
  const [faqs, setFaqs] = useState([]);
  const [error, setError] = useState('');

  const loadData = async () => {
    try {
      const [ticketRes, faqRes] = await Promise.all([
        fetchHelpdeskTickets(),
        fetchFaqs(),
      ]);
      setTickets(ticketRes.data || []);
      setFaqs(faqRes.data || []);
      setError('');
    } catch {
      setError('Backend offline — start the Express server on port 5000 to view tickets and FAQs.');
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleResolve = async (id) => {
    try {
      await updateHelpdeskTicket(id, { status: 'resolved' });
      loadData();
    } catch {
      setError('Failed to update ticket status.');
    }
  };

  return (
    <div className="space-y-8">
      <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
        <strong>Admin Dashboard Placeholder (Samatha — feature/helpdesk):</strong> Role-based
        authentication and full FAQ editing controls are in development. Connected below to live
        backend ticket & demo FAQ endpoints.
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-4 flex items-center gap-2">
          <ClipboardList className="h-5 w-5 text-godavari-700" />
          <h1 className="text-lg font-bold text-slate-900">Helpdesk Escalation Queue</h1>
        </div>

        {tickets.length === 0 ? (
          <p className="text-sm text-slate-500">
            No helpdesk tickets yet. Unmatched queries in Assistant can create tickets here.
          </p>
        ) : (
          <div className="space-y-3">
            {tickets.map((ticket) => (
              <div
                key={ticket._id || ticket.ticketCode}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 p-4"
              >
                <div>
                  <p className="text-sm font-semibold text-slate-900">{ticket.question}</p>
                  <p className="text-xs text-slate-500">
                    {ticket.ticketCode} • {ticket.pilgrimName} • Lang: {ticket.language} • Status:{' '}
                    <span className="font-semibold uppercase">{ticket.status}</span>
                  </p>
                </div>
                {ticket.status !== 'resolved' && (
                  <button
                    type="button"
                    onClick={() => handleResolve(ticket._id || ticket.ticketCode)}
                    className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                  >
                    Mark Resolved
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-4 flex items-center gap-2">
          <BookOpen className="h-5 w-5 text-saffron-600" />
          <h2 className="text-lg font-bold text-slate-900">Demo FAQ Knowledge Base ({faqs.length})</h2>
        </div>
        <div className="space-y-3">
          {faqs.map((faq) => (
            <div key={faq.id || faq._id} className="rounded-xl border border-slate-100 bg-slate-50 p-4">
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-semibold text-slate-900">{faq.question}</p>
                <span className="rounded bg-amber-100 px-2 py-0.5 text-[11px] font-medium text-amber-800">
                  {faq.category} • DEMO DATA
                </span>
              </div>
              <p className="mt-1 text-xs text-slate-600">{faq.answer}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
