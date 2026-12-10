import { useMemo, useState } from 'react';
import {
  ClipboardList,
  Clock,
  CheckCircle2,
  HelpCircle,
  Search,
  Eye,
  X,
  Plus,
  BookOpen,
  AlertTriangle,
  Send,
  Info,
} from 'lucide-react';
import { useLanguage } from '../hooks/useLanguage';
import { UI_TRANSLATIONS } from '../data/translations';
import { useDemoState } from '../context/DemoStateContext';

const STATUS_BADGE = {
  Pending: 'bg-amber-50 text-amber-800 border-amber-200',
  'In Progress': 'bg-sky-50 text-sky-800 border-sky-200',
  Unanswered: 'bg-rose-50 text-rose-800 border-rose-200',
  Resolved: 'bg-emerald-50 text-emerald-800 border-emerald-200',
};

export default function HelpdeskDashboard() {
  const { language } = useLanguage();
  const t = (UI_TRANSLATIONS[language] || UI_TRANSLATIONS.en).helpdesk;
  const { requests, verifiedInfo, updateHelpdeskRequest, addVerifiedInfo } = useDemoState();

  const [activeTab, setActiveTab] = useState('requests');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [activeRequest, setActiveRequest] = useState(null);
  const [draftResponse, setDraftResponse] = useState('');
  const [draftStatus, setDraftStatus] = useState('In Progress');

  const [infoForm, setInfoForm] = useState({
    title: '',
    category: 'Bathing Ghats',
    language: 'English / తెలుగు / हिन्दी',
    content: '',
  });
  const [infoToast, setInfoToast] = useState('');

  const stats = useMemo(() => {
    const total = requests.length;
    const pending = requests.filter((r) => r.status === 'Pending' || r.status === 'In Progress').length;
    const resolved = requests.filter((r) => r.status === 'Resolved').length;
    const unanswered = requests.filter((r) => r.status === 'Unanswered').length;
    return { total, pending, resolved, unanswered };
  }, [requests]);

  const filteredRequests = useMemo(() => {
    return requests.filter((req) => {
      if (activeTab === 'unresolved' && req.status === 'Resolved') return false;
      if (statusFilter !== 'All' && req.status !== statusFilter) return false;
      const q = searchQuery.trim().toLowerCase();
      if (!q) return true;
      return [req.id, req.pilgrimName, req.question, req.category, req.language]
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }, [requests, activeTab, statusFilter, searchQuery]);

  const openModalFor = (req) => {
    setActiveRequest(req);
    setDraftResponse(req.response || '');
    setDraftStatus(req.status === 'Unanswered' ? 'In Progress' : req.status);
  };

  const handleSaveRequest = (e) => {
    e.preventDefault();
    if (!activeRequest) return;
    updateHelpdeskRequest(activeRequest.id, {
      status: draftStatus,
      response: draftResponse.trim(),
    });
    setActiveRequest(null);
  };

  const handleAddVerifiedInfo = (e) => {
    e.preventDefault();
    if (!infoForm.title.trim() || !infoForm.content.trim()) return;
    addVerifiedInfo(infoForm);
    setInfoForm({
      title: '',
      category: 'Bathing Ghats',
      language: 'English / తెలుగు / हिन्दी',
      content: '',
    });
    setInfoToast('Demo information entry added to the knowledge preview.');
    setTimeout(() => setInfoToast(''), 3500);
  };

  return (
    <section className="festival-pattern py-8 sm:py-12">
      <div className="page-container space-y-6">
        {/* Top Dashboard Header (Reference 4 Style) */}
        <div className="flex flex-col justify-between gap-4 rounded-3xl border border-sandstone-200 bg-white p-6 shadow-card md:flex-row md:items-center">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-saffron-200 bg-saffron-50 px-3 py-1 text-xs font-semibold text-saffron-800">
              {t.eyebrow}
            </span>
            <h1 className="mt-2 font-display text-2xl font-bold text-stone-900 sm:text-3xl">
              {t.title}
            </h1>
            <p className="mt-1 text-sm text-stone-600">{t.subtitle}</p>
          </div>

          <div className="flex items-start gap-2 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-semibold text-amber-900 md:max-w-xs">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
            <span>{t.demoNotice}</span>
          </div>
        </div>

        {/* 4 KPI Summary Cards (Reference 4 Inspired) */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="card-clean p-5">
            <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-stone-500">
              <span>{t.stats.total}</span>
              <ClipboardList className="h-4 w-4 text-deepteal-700" />
            </div>
            <p className="mt-3 text-3xl font-extrabold text-stone-900">{stats.total}</p>
            <p className="mt-1 text-xs text-stone-500">Across Website, WhatsApp &amp; Phone</p>
          </div>

          <div className="card-clean p-5">
            <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-stone-500">
              <span>{t.stats.pending}</span>
              <Clock className="h-4 w-4 text-saffron-600" />
            </div>
            <p className="mt-3 text-3xl font-extrabold text-saffron-700">{stats.pending}</p>
            <p className="mt-1 text-xs text-stone-500">Pending or in volunteer review</p>
          </div>

          <div className="card-clean p-5">
            <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-stone-500">
              <span>{t.stats.resolved}</span>
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            </div>
            <p className="mt-3 text-3xl font-extrabold text-emerald-700">{stats.resolved}</p>
            <p className="mt-1 text-xs text-stone-500">Answered &amp; closed</p>
          </div>

          <div className="card-clean p-5">
            <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-stone-500">
              <span>{t.stats.unanswered}</span>
              <HelpCircle className="h-4 w-4 text-rose-600" />
            </div>
            <p className="mt-3 text-3xl font-extrabold text-rose-700">{stats.unanswered}</p>
            <p className="mt-1 text-xs text-stone-500">Needs immediate human reply</p>
          </div>
        </div>

        {/* Workspace Tabs */}
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('requests')}
            className={`rounded-full px-4 py-2 text-xs font-bold transition-all sm:text-sm ${
              activeTab === 'requests'
                ? 'bg-deepteal-700 text-white shadow-sm'
                : 'border border-sandstone-200 bg-white text-stone-700 hover:bg-sandstone-50'
            }`}
          >
            Pilgrim Requests ({requests.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('unresolved')}
            className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold transition-all sm:text-sm ${
              activeTab === 'unresolved'
                ? 'bg-saffron-600 text-white shadow-sm'
                : 'border border-sandstone-200 bg-white text-stone-700 hover:bg-sandstone-50'
            }`}
          >
            <AlertTriangle className="h-3.5 w-3.5" />
            Unresolved Questions ({stats.unanswered + stats.pending})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('updateInfo')}
            className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold transition-all sm:text-sm ${
              activeTab === 'updateInfo'
                ? 'bg-godavari-700 text-white shadow-sm'
                : 'border border-sandstone-200 bg-white text-stone-700 hover:bg-sandstone-50'
            }`}
          >
            <BookOpen className="h-3.5 w-3.5" />
            Update Verified Pilgrim Info
          </button>
        </div>

        {/* TAB 1 & 2: Requests Table / Unresolved Human Queue */}
        {(activeTab === 'requests' || activeTab === 'unresolved') && (
          <div className="card-surface overflow-hidden">
            {/* Toolbar */}
            <div className="flex flex-col justify-between gap-3 border-b border-sandstone-200 bg-sandstone-50/60 p-4 sm:flex-row sm:items-center sm:px-6">
              <div className="relative flex-1 sm:max-w-sm">
                <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-stone-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search requests by ID, pilgrim, or question..."
                  className="input-clean pl-9 py-2 text-xs sm:text-sm"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {['All', 'Unanswered', 'Pending', 'In Progress', 'Resolved'].map((status) => (
                  <button
                    key={status}
                    type="button"
                    onClick={() => setStatusFilter(status)}
                    className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                      statusFilter === status
                        ? 'bg-stone-900 text-white'
                        : 'border border-sandstone-200 bg-white text-stone-600 hover:bg-sandstone-100'
                    }`}
                  >
                    {status}
                  </button>
                ))}
              </div>
            </div>

            {/* Table */}
            <div className="overflow-x-auto">
              <table className="w-full min-w-[780px] text-left text-sm">
                <thead>
                  <tr className="border-b border-sandstone-200 bg-sandstone-50/40 text-xs font-bold uppercase tracking-wider text-stone-500">
                    <th className="px-6 py-3.5">ID &amp; Pilgrim Question</th>
                    <th className="px-4 py-3.5">Category</th>
                    <th className="px-4 py-3.5">Language</th>
                    <th className="px-4 py-3.5">Status</th>
                    <th className="px-4 py-3.5">Date / Time</th>
                    <th className="px-6 py-3.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-sandstone-100">
                  {filteredRequests.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-6 py-10 text-center text-sm text-stone-500">
                        No requests match your current filter.
                      </td>
                    </tr>
                  ) : (
                    filteredRequests.map((req) => (
                      <tr key={req.id} className="transition-colors hover:bg-sandstone-50/50">
                        <td className="max-w-md px-6 py-4">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-xs font-bold text-stone-500">
                              {req.id}
                            </span>
                            <span className="rounded bg-sandstone-100 px-2 py-0.5 text-[10px] font-semibold text-stone-700">
                              {req.channel}
                            </span>
                          </div>
                          <p className="mt-1 font-semibold text-stone-900 line-clamp-2">
                            {req.question}
                          </p>
                          <p className="mt-0.5 text-xs text-stone-500">{req.pilgrimName}</p>
                        </td>
                        <td className="px-4 py-4 text-xs font-medium text-stone-700">
                          {req.category}
                        </td>
                        <td className="px-4 py-4 text-xs font-semibold text-deepteal-800">
                          {req.language}
                        </td>
                        <td className="px-4 py-4">
                          <span
                            className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-bold ${
                              STATUS_BADGE[req.status] || STATUS_BADGE.Pending
                            }`}
                          >
                            {req.status}
                          </span>
                        </td>
                        <td className="px-4 py-4 text-xs text-stone-500">{req.timestamp}</td>
                        <td className="px-6 py-4 text-right">
                          <button
                            type="button"
                            onClick={() => openModalFor(req)}
                            className="inline-flex items-center gap-1.5 rounded-full border border-deepteal-200 bg-deepteal-50 px-3.5 py-1.5 text-xs font-bold text-deepteal-800 transition-colors hover:bg-deepteal-700 hover:text-white"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            <span>View / Respond</span>
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 3: Update Verified Pilgrim Information */}
        {activeTab === 'updateInfo' && (
          <div className="grid gap-6 lg:grid-cols-12">
            <form
              onSubmit={handleAddVerifiedInfo}
              className="card-surface space-y-4 p-6 lg:col-span-5"
            >
              <h2 className="text-lg font-bold text-stone-900">
                Add / Update Pilgrim Information (Demo)
              </h2>
              <p className="text-xs text-stone-500">
                Updates the demonstration knowledge base used by volunteers and the AI assistant.
              </p>

              {infoToast && (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-semibold text-emerald-800">
                  {infoToast}
                </div>
              )}

              <div>
                <label className="mb-1 block text-xs font-bold text-stone-700">Title</label>
                <input
                  type="text"
                  required
                  value={infoForm.title}
                  onChange={(e) => setInfoForm((p) => ({ ...p, title: e.target.value }))}
                  placeholder="e.g., Drinking Water Kiosk Timings (Demo)"
                  className="input-clean"
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-bold text-stone-700">Category</label>
                  <select
                    value={infoForm.category}
                    onChange={(e) => setInfoForm((p) => ({ ...p, category: e.target.value }))}
                    className="input-clean"
                  >
                    <option>Bathing Ghats</option>
                    <option>Medical Facilities</option>
                    <option>Transportation</option>
                    <option>Parking Facilities</option>
                    <option>Food Facilities</option>
                    <option>Drinking Water</option>
                    <option>Toilets</option>
                    <option>Help Centres</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-stone-700">Language</label>
                  <input
                    type="text"
                    value={infoForm.language}
                    onChange={(e) => setInfoForm((p) => ({ ...p, language: e.target.value }))}
                    className="input-clean"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-stone-700">
                  Verified Guidance Details
                </label>
                <textarea
                  rows={3}
                  required
                  value={infoForm.content}
                  onChange={(e) => setInfoForm((p) => ({ ...p, content: e.target.value }))}
                  placeholder="Enter verified instructions or mark clearly as placeholder..."
                  className="input-clean"
                />
              </div>

              <button type="submit" className="btn-saffron w-full py-2.5 text-xs sm:text-sm">
                <Plus className="h-4 w-4" />
                Save Demo Information Entry
              </button>
            </form>

            <div className="card-surface space-y-4 p-6 lg:col-span-7">
              <h2 className="text-lg font-bold text-stone-900">
                Current Festival Information Entries ({verifiedInfo.length})
              </h2>
              <div className="space-y-3">
                {verifiedInfo.map((entry) => (
                  <div
                    key={entry.id}
                    className="rounded-2xl border border-sandstone-200 bg-sandstone-50/40 p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-sm font-bold text-stone-900">{entry.title}</h3>
                      <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800">
                        {entry.status}
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-stone-600">{entry.content}</p>
                    <p className="mt-2 text-[11px] font-semibold text-deepteal-800">
                      {entry.category} • {entry.language}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* View & Respond Modal */}
      {activeRequest && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/60 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="request-modal-title"
        >
          <form
            onSubmit={handleSaveRequest}
            className="animate-fade-up w-full max-w-lg overflow-hidden rounded-3xl border border-sandstone-200 bg-white shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-sandstone-200 bg-sandstone-50 px-6 py-4">
              <div>
                <p className="font-mono text-xs font-bold text-deepteal-700">{activeRequest.id}</p>
                <h3 id="request-modal-title" className="text-base font-bold text-stone-900">
                  Respond to Pilgrim Request
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveRequest(null)}
                aria-label="Close modal"
                className="rounded-full p-1.5 text-stone-500 hover:bg-sandstone-200/70"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-4 p-6">
              <div className="rounded-2xl border border-sandstone-200 bg-sandstone-50/70 p-4">
                <p className="text-xs font-semibold text-stone-500">
                  {activeRequest.pilgrimName} • {activeRequest.language} • {activeRequest.channel}
                </p>
                <p className="mt-1.5 text-sm font-semibold text-stone-900">
                  {activeRequest.question}
                </p>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-stone-700">Update Status</label>
                <select
                  value={draftStatus}
                  onChange={(e) => setDraftStatus(e.target.value)}
                  className="input-clean"
                >
                  <option value="Unanswered">Unanswered</option>
                  <option value="Pending">Pending</option>
                  <option value="In Progress">In Progress</option>
                  <option value="Resolved">Resolved</option>
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-stone-700">
                  Volunteer Response (Demo)
                </label>
                <textarea
                  rows={3}
                  value={draftResponse}
                  onChange={(e) => setDraftResponse(e.target.value)}
                  placeholder="Write verified guidance to send back in the pilgrim's preferred language..."
                  className="input-clean"
                />
              </div>

              <div className="flex flex-wrap justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setActiveRequest(null)}
                  className="btn-outline px-4 py-2 text-xs"
                >
                  Cancel
                </button>
                <button type="submit" className="btn-teal px-5 py-2 text-xs">
                  <Send className="h-3.5 w-3.5" />
                  Save Response &amp; Status
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </section>
  );
}
