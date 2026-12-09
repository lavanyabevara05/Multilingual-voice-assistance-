import { useState } from 'react';
import { LifeBuoy, CheckCircle2 } from 'lucide-react';
import ChatWindow from '../components/ChatWindow';
import LanguageSelector from '../components/LanguageSelector';
import { sendChatMessage, createHelpdeskTicket } from '../services/chatService';
import { useLanguage } from '../hooks/useLanguage';

const INITIAL_MESSAGES = [
  {
    id: 'welcome-1',
    sender: 'assistant',
    text: 'Namaskaram! Welcome to Pushkara Mitra. Ask a question about ghats, drinking water, toilets, transport, or medical aid using text or voice.\n\nNote: Sample responses shown during development are DEMO DATA.',
    language: 'en',
    isDemoData: true,
    needsEscalation: false,
  },
];

export default function Assistant() {
  const { language } = useLanguage();
  const [messages, setMessages] = useState(INITIAL_MESSAGES);
  const [isLoading, setIsLoading] = useState(false);
  const [escalationQuestion, setEscalationQuestion] = useState(null);
  const [ticketForm, setTicketForm] = useState({ pilgrimName: '', contactInfo: '' });
  const [ticketStatus, setTicketStatus] = useState('');

  const handleSendMessage = async (text) => {
    const userMessage = {
      id: `user-${Date.now()}`,
      sender: 'pilgrim',
      text,
      language,
    };

    setMessages((prev) => [...prev, userMessage]);
    setIsLoading(true);
    setTicketStatus('');

    try {
      const res = await sendChatMessage({ message: text, language });
      const payload = res.data || {};
      setMessages((prev) => [
        ...prev,
        {
          id: `bot-${Date.now()}`,
          sender: 'assistant',
          text: payload.reply || 'Unable to process your question right now.',
          language: payload.language || language,
          isDemoData: Boolean(payload.isDemoData),
          needsEscalation: Boolean(payload.needsEscalation),
          originalQuestion: text,
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          sender: 'assistant',
          text: 'Could not reach the backend server. Please verify the backend is running on port 5000, or escalate your question to the helpdesk.',
          language,
          needsEscalation: true,
          originalQuestion: text,
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmitEscalation = async (e) => {
    e.preventDefault();
    if (!escalationQuestion) return;

    try {
      const res = await createHelpdeskTicket({
        pilgrimName: ticketForm.pilgrimName || 'Anonymous Pilgrim',
        contactInfo: ticketForm.contactInfo || 'Not provided',
        language,
        question: escalationQuestion,
        category: 'general',
      });
      setTicketStatus(
        `Helpdesk ticket created (${res.data?.ticketCode || 'Demo Ticket'}). A volunteer will review your request.`
      );
      setEscalationQuestion(null);
      setTicketForm({ pilgrimName: '', contactInfo: '' });
    } catch {
      setTicketStatus('Unable to submit helpdesk ticket while backend is offline.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Multilingual Pilgrim Assistant</h1>
          <p className="text-sm text-slate-600">
            Retrieval-based FAQ assistant with safe fallback and human helpdesk escalation.
          </p>
        </div>
        <LanguageSelector />
      </div>

      {ticketStatus && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{ticketStatus}</span>
        </div>
      )}

      <ChatWindow
        messages={messages}
        isLoading={isLoading}
        onSendMessage={handleSendMessage}
        onEscalate={(question) => setEscalationQuestion(question)}
      />

      {escalationQuestion !== null && (
        <form
          onSubmit={handleSubmitEscalation}
          className="space-y-3 rounded-2xl border border-saffron-500/30 bg-saffron-50 p-5"
        >
          <div className="flex items-center gap-2 text-sm font-bold text-saffron-700">
            <LifeBuoy className="h-4 w-4" />
            <span>Escalate to Human Helpdesk</span>
          </div>
          <p className="text-xs text-slate-700">
            Question: <span className="font-medium">{escalationQuestion}</span>
          </p>
          <div className="grid gap-3 sm:grid-cols-2">
            <input
              type="text"
              placeholder="Your name (optional)"
              value={ticketForm.pilgrimName}
              onChange={(e) => setTicketForm((p) => ({ ...p, pilgrimName: e.target.value }))}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            />
            <input
              type="text"
              placeholder="Phone or contact info (optional)"
              value={ticketForm.contactInfo}
              onChange={(e) => setTicketForm((p) => ({ ...p, contactInfo: e.target.value }))}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            />
          </div>
          <div className="flex gap-2">
            <button
              type="submit"
              className="rounded-lg bg-saffron-600 px-4 py-2 text-xs font-semibold text-white hover:bg-saffron-700"
            >
              Submit Helpdesk Ticket
            </button>
            <button
              type="button"
              onClick={() => setEscalationQuestion(null)}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-700"
            >
              Cancel
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
