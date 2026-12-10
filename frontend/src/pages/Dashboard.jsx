import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  LayoutDashboard,
  MessageSquare,
  ClipboardList,
  BookOpen,
  ShieldAlert,
  RefreshCw,
  LogOut,
  Plus,
  Pencil,
  Trash2,
  AlertCircle,
} from 'lucide-react';
import {
  fetchHelpdeskTickets,
  updateHelpdeskTicket,
  fetchFaqs,
  createFaq,
  fetchEmergencyContacts,
} from '../services/chatService';

const MODULES = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'conversations', label: 'Conversations', icon: MessageSquare },
  { id: 'tickets', label: 'Helpdesk Tickets', icon: ClipboardList },
  { id: 'faqs', label: 'FAQ Management', icon: BookOpen },
  { id: 'emergency', label: 'Emergency Information', icon: ShieldAlert },
];

export default function Dashboard() {
  const [activeModule, setActiveModule] = useState('dashboard');
  const [tickets, setTickets] = useState([]);
  const [faqs, setFaqs] = useState([]);
  const [emergencyContacts, setEmergencyContacts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [apiError, setApiError] = useState('');
  const [actionNotice, setActionNotice] = useState('');

  const [newFaq, setNewFaq] = useState({
    question: '',
    answer: '',
    category: 'general',
    language: 'en',
  });

  const loadAllData = async () => {
    setLoading(true);
    try {
      const [ticketRes, faqRes, emergencyRes] = await Promise.all([
        fetchHelpdeskTickets(),
        fetchFaqs(),
        fetchEmergencyContacts(),
      ]);
      setTickets(ticketRes.data || []);
      setFaqs(faqRes.data || []);
      setEmergencyContacts(emergencyRes.data || []);
      setApiError('');
    } catch {
      setApiError(
        'Backend API unavailable — start the Express server (`npm run dev` in `backend/`) to load live Helpdesk Tickets, FAQs, and Emergency records.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAllData();
  }, []);

  const handleTicketStatus = async (id, status) => {
    try {
      await updateHelpdeskTicket(id, { status });
      setActionNotice(`Ticket updated to "${status}".`);
      loadAllData();
    } catch {
      setActionNotice('Unable to update ticket status while backend is offline.');
    }
  };

  const handleAddFaq = async (e) => {
    e.preventDefault();
    if (!newFaq.question.trim() || !newFaq.answer.trim()) {
      setActionNotice('Both question and answer are required to add an FAQ.');
      return;
    }

    try {
      await createFaq({
        question: newFaq.question.trim(),
        answer: newFaq.answer.trim(),
        category: newFaq.category,
        language: newFaq.language,
      });
      setNewFaq({ question: '', answer: '', category: 'general', language: 'en' });
      setActionNotice('Demo FAQ added via POST /api/faqs.');
      loadAllData();
    } catch {
      setActionNotice('Unable to add FAQ while backend is offline.');
    }
  };

  const pendingTickets = tickets.filter((t) => t.status !== 'resolved').length;

  return (
    <div className="bg-white py-8 sm:py-10">
      <div className="page-container">
        <div className="grid gap-8 lg:grid-cols-12">
          {/* Sidebar Navigation */}
          <aside className="lg:col-span-3">
            <div className="card-clean p-4">
              <div className="mb-4 border-b border-slate-100 pb-3">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-deepteal-700">
                  Admin Console
                </p>
                <h1 className="text-lg font-bold text-slate-900">Pushkara Sahayak</h1>
              </div>

              <nav className="flex flex-wrap gap-1.5 lg:flex-col" aria-label="Admin modules">
                {MODULES.map((mod) => {
                  const Icon = mod.icon;
                  const isActive = activeModule === mod.id;
                  return (
                    <button
                      key={mod.id}
                      type="button"
                      onClick={() => {
                        setActiveModule(mod.id);
                        setActionNotice('');
                      }}
                      className={`flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                        isActive
                          ? 'bg-deepteal-700 font-semibold text-white'
                          : 'text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      <span>{mod.label}</span>
                    </button>
                  );
                })}
              </nav>

              <div className="mt-5 border-t border-slate-100 pt-3">
                <Link
                  to="/admin/login"
                  className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Sign Out (Demo)
                </Link>
              </div>
            </div>
          </aside>

          {/* Main Workspace */}
          <div className="space-y-6 lg:col-span-9">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
              <div>
                <h2 className="text-2xl font-bold text-slate-900">
                  {MODULES.find((m) => m.id === activeModule)?.label}
                </h2>
                <p className="text-xs text-slate-500">
                  Admin &amp; Helpdesk Management Interface (Development Preview)
                </p>
              </div>
              <button type="button" onClick={loadAllData} className="btn-outline px-3.5 py-2 text-xs">
                <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
                Refresh Data
              </button>
            </div>

            {apiError && (
              <div className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 p-4 text-xs text-red-700">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{apiError}</span>
              </div>
            )}

            {actionNotice && (
              <div className="rounded-lg border border-amber-200 bg-saffron-50 px-4 py-3 text-xs font-medium text-saffron-700">
                {actionNotice}
              </div>
            )}

            {/* MODULE 1: DASHBOARD */}
            {activeModule === 'dashboard' && (
              <div className="space-y-6">
                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                  <div className="card-clean p-5">
                    <p className="text-xs font-medium text-slate-500">Total conversations</p>
                    <p className="mt-2 text-xl font-bold text-slate-900">—</p>
                    <p className="mt-1 text-[11px] text-saffron-700">
                      Placeholder: Conversations API pending
                    </p>
                  </div>

                  <div className="card-clean p-5">
                    <p className="text-xs font-medium text-slate-500">Active conversations</p>
                    <p className="mt-2 text-xl font-bold text-slate-900">—</p>
                    <p className="mt-1 text-[11px] text-saffron-700">
                      Placeholder: WhatsApp/Call stream pending
                    </p>
                  </div>

                  <div className="card-clean p-5">
                    <p className="text-xs font-medium text-slate-500">Unanswered questions</p>
                    <p className="mt-2 text-xl font-bold text-slate-900">
                      {apiError ? '—' : pendingTickets}
                    </p>
                    <p className="mt-1 text-[11px] text-slate-500">
                      Tracked via open escalations
                    </p>
                  </div>

                  <div className="card-clean p-5">
                    <p className="text-xs font-medium text-slate-500">Pending helpdesk tickets</p>
                    <p className="mt-2 text-2xl font-bold text-deepteal-700">
                      {apiError ? '—' : pendingTickets}
                    </p>
                    <p className="mt-1 text-[11px] text-slate-500">Live from GET /api/tickets</p>
                  </div>
                </div>

                <div className="card-clean p-6">
                  <h3 className="text-base font-bold text-slate-900">Integration Summary</h3>
                  <p className="mt-1 text-sm text-slate-600">
                    Helpdesk Tickets (`GET/PATCH /api/tickets`), FAQ listing/creation (`GET/POST
                    /api/faqs`), and Emergency contact placeholders (`GET /api/emergency`) are
                    connected to the Express backend. Conversation logs and FAQ edit/delete
                    endpoints are marked as development placeholders.
                  </p>
                </div>
              </div>
            )}

            {/* MODULE 2: CONVERSATIONS */}
            {activeModule === 'conversations' && (
              <div className="space-y-4">
                <div className="rounded-lg border border-amber-200 bg-saffron-50 p-4 text-xs text-saffron-700">
                  <strong>Development Placeholder:</strong> No `GET /api/conversations` backend
                  endpoint exists yet. Once WhatsApp/Telephony conversation logging is exposed by
                  the backend, pilgrim message threads and conversation status (`active`,
                  `escalated`, `resolved`) will appear here.
                </div>

                <div className="card-clean p-6">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                    <div>
                      <p className="text-sm font-bold text-slate-900">
                        Conversation Viewer Layout (Sample Format)
                      </p>
                      <p className="text-xs text-slate-500">Channel: WhatsApp / Voice • Status: Demo Placeholder</p>
                    </div>
                    <span className="rounded bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">
                      Awaiting Live API
                    </span>
                  </div>
                  <p className="mt-4 text-sm text-slate-600">
                    No live conversation transcripts are loaded. Escalated queries currently appear
                    under <strong>Helpdesk Tickets</strong>.
                  </p>
                </div>
              </div>
            )}

            {/* MODULE 3: HELPDESK TICKETS */}
            {activeModule === 'tickets' && (
              <div className="card-clean p-6">
                <div className="mb-4 flex items-center justify-between">
                  <h3 className="text-base font-bold text-slate-900">
                    Escalated Pilgrim Tickets ({tickets.length})
                  </h3>
                </div>

                {tickets.length === 0 ? (
                  <p className="text-sm text-slate-500">
                    No helpdesk tickets found. Tickets created via `POST /api/tickets` appear here.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {tickets.map((ticket) => {
                      const ticketId = ticket._id || ticket.ticketCode;
                      return (
                        <div
                          key={ticketId}
                          className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-slate-200 p-4"
                        >
                          <div className="space-y-1">
                            <p className="text-sm font-semibold text-slate-900">{ticket.question}</p>
                            <p className="text-xs text-slate-500">
                              {ticket.ticketCode} • {ticket.pilgrimName} • Lang: {ticket.language} •{' '}
                              Status:{' '}
                              <span className="font-semibold uppercase text-deepteal-800">
                                {ticket.status}
                              </span>
                            </p>
                          </div>

                          <div className="flex flex-wrap gap-2">
                            {ticket.status === 'open' && (
                              <button
                                type="button"
                                onClick={() => handleTicketStatus(ticketId, 'in_progress')}
                                className="btn-outline px-3 py-1.5 text-xs"
                              >
                                Mark In Progress
                              </button>
                            )}
                            {ticket.status !== 'resolved' && (
                              <button
                                type="button"
                                onClick={() => handleTicketStatus(ticketId, 'resolved')}
                                className="btn-teal px-3 py-1.5 text-xs"
                              >
                                Mark Resolved
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* MODULE 4: FAQ MANAGEMENT */}
            {activeModule === 'faqs' && (
              <div className="space-y-6">
                <form onSubmit={handleAddFaq} className="card-clean space-y-4 p-6">
                  <h3 className="text-base font-bold text-slate-900">Add New FAQ</h3>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <input
                      type="text"
                      placeholder="Question"
                      value={newFaq.question}
                      onChange={(e) => setNewFaq((p) => ({ ...p, question: e.target.value }))}
                      className="input-clean"
                    />
                    <select
                      value={newFaq.category}
                      onChange={(e) => setNewFaq((p) => ({ ...p, category: e.target.value }))}
                      className="input-clean"
                    >
                      <option value="general">General</option>
                      <option value="ghats">Ghats</option>
                      <option value="transport">Transport &amp; Routes</option>
                      <option value="facilities">Facilities</option>
                      <option value="medical">Medical</option>
                      <option value="emergency">Emergency</option>
                    </select>
                  </div>
                  <textarea
                    rows={2}
                    placeholder="Verified answer (mark clearly if demo data)"
                    value={newFaq.answer}
                    onChange={(e) => setNewFaq((p) => ({ ...p, answer: e.target.value }))}
                    className="input-clean"
                  />
                  <button type="submit" className="btn-teal px-4 py-2 text-xs">
                    <Plus className="h-3.5 w-3.5" />
                    Add FAQ
                  </button>
                </form>

                <div className="card-clean p-6">
                  <h3 className="mb-4 text-base font-bold text-slate-900">
                    Existing FAQs ({faqs.length})
                  </h3>
                  {faqs.length === 0 ? (
                    <p className="text-sm text-slate-500">
                      No FAQs loaded (connect backend `/api/faqs`).
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {faqs.map((faq) => (
                        <div
                          key={faq.id || faq._id}
                          className="flex flex-col justify-between gap-3 rounded-lg border border-slate-200 p-4 sm:flex-row sm:items-start"
                        >
                          <div className="space-y-1">
                            <p className="text-sm font-semibold text-slate-900">{faq.question}</p>
                            <p className="text-xs leading-relaxed text-slate-600">{faq.answer}</p>
                            <span className="inline-block rounded bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700">
                              {faq.category} {faq.isDemoData ? '• DEMO DATA' : ''}
                            </span>
                          </div>
                          <div className="flex shrink-0 gap-2">
                            <button
                              type="button"
                              onClick={() =>
                                setActionNotice(
                                  'FAQ edit endpoint (PUT /api/faqs/:id) is in development on the backend.'
                                )
                              }
                              className="btn-outline px-2.5 py-1.5 text-xs"
                              title="Edit FAQ (Backend endpoint in development)"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setActionNotice(
                                  'FAQ delete endpoint (DELETE /api/faqs/:id) is in development on the backend.'
                                )
                              }
                              className="btn-outline px-2.5 py-1.5 text-xs text-red-700 hover:bg-red-50"
                              title="Delete FAQ (Backend endpoint in development)"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              Delete
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* MODULE 5: EMERGENCY INFORMATION */}
            {activeModule === 'emergency' && (
              <div className="space-y-4">
                <div className="rounded-lg border border-amber-200 bg-saffron-50 p-4 text-xs text-saffron-700">
                  <strong>Administrator Placeholder Notice:</strong> Displaying records from `GET
                  /api/emergency`. Editing/publishing verified emergency contacts requires an
                  authenticated backend update endpoint (`PUT /api/emergency`), currently in
                  development.
                </div>

                <div className="card-clean p-6">
                  <h3 className="mb-4 text-base font-bold text-slate-900">
                    Emergency Contact Records ({emergencyContacts.length})
                  </h3>
                  {emergencyContacts.length === 0 ? (
                    <p className="text-sm text-slate-500">
                      Connect backend to inspect `/api/emergency` records.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {emergencyContacts.map((item) => (
                        <div
                          key={item.id}
                          className="rounded-lg border border-slate-200 p-4 text-sm"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <p className="font-bold text-slate-900">{item.service}</p>
                            <span className="rounded bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
                              {item.status || 'DEMO DATA'}
                            </span>
                          </div>
                          <p className="mt-1 text-xs font-semibold text-deepteal-800">
                            {item.contactPlaceholder}
                          </p>
                          <p className="mt-1 text-xs text-slate-600">{item.notes}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
