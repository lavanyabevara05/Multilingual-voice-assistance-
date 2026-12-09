import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Lock } from 'lucide-react';

export default function AdminLogin() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    // Placeholder navigation only — JWT/session auth is still in development.
    navigate('/dashboard');
  };

  return (
    <div className="mx-auto max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="mb-4 flex items-center gap-2 text-godavari-700">
        <Lock className="h-5 w-5" />
        <h1 className="text-xl font-bold text-slate-900">Admin & Helpdesk Login</h1>
      </div>

      <p className="mb-4 rounded-lg bg-amber-50 p-3 text-xs text-amber-800">
        <strong>Placeholder UI (In Development):</strong> Authentication middleware is not wired yet.
        Submitting opens the Dashboard preview.
      </p>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-700">Email</label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="admin@example.com (demo)"
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-700">Password</label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>
        <button
          type="submit"
          className="w-full rounded-lg bg-godavari-700 py-2.5 text-sm font-semibold text-white hover:bg-godavari-900"
        >
          Open Dashboard Preview
        </button>
      </form>
    </div>
  );
}
