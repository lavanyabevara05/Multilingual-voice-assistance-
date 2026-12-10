import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Lock, Mail, Eye, EyeOff, ShieldAlert } from 'lucide-react';
import { BRAND } from '../assets/brandTheme';

export default function AdminLogin() {
  const navigate = useNavigate();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});

  const validate = () => {
    const nextErrors = {};
    if (!identifier.trim()) {
      nextErrors.identifier = 'Please enter your staff username or email.';
    } else if (identifier.includes('@') && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(identifier.trim())) {
      nextErrors.identifier = 'Please enter a valid email address.';
    }

    if (!password.trim()) {
      nextErrors.password = 'Please enter your password.';
    } else if (password.trim().length < 4) {
      nextErrors.password = 'Password must be at least 4 characters.';
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validate()) return;
    navigate('/dashboard');
  };

  return (
    <div className="bg-white py-12 sm:py-16">
      <div className="page-container">
        <div className="mx-auto max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <div className="mb-6 space-y-1.5">
            <p className="text-xs font-semibold uppercase tracking-wider text-deepteal-700">
              Admin &amp; Helpdesk Portal
            </p>
            <h1 className="text-2xl font-bold text-slate-900">Sign in to {BRAND.name}</h1>
            <p className="text-sm text-slate-600">
              Authorized staff access to conversations, helpdesk tickets, FAQs, and emergency info.
            </p>
          </div>

          <div className="mb-5 flex items-start gap-2.5 rounded-lg border border-amber-200 bg-saffron-50 p-3 text-xs text-saffron-700">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
            <span>
              <strong>Development Placeholder:</strong> Backend authentication middleware is in
              development. Validated demo credentials open the dashboard preview.
            </span>
          </div>

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <div>
              <label
                htmlFor="admin-identifier"
                className="mb-1.5 block text-xs font-semibold text-slate-700"
              >
                Username or Email
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
                <input
                  id="admin-identifier"
                  type="text"
                  value={identifier}
                  onChange={(e) => {
                    setIdentifier(e.target.value);
                    if (errors.identifier) setErrors((prev) => ({ ...prev, identifier: '' }));
                  }}
                  placeholder="staff@pushkarasahayak.org"
                  className="input-clean pl-9"
                />
              </div>
              {errors.identifier && (
                <p className="mt-1 text-xs font-medium text-red-600">{errors.identifier}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="admin-password"
                className="mb-1.5 block text-xs font-semibold text-slate-700"
              >
                Password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
                <input
                  id="admin-password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (errors.password) setErrors((prev) => ({ ...prev, password: '' }));
                  }}
                  placeholder="Enter password"
                  className="input-clean pl-9 pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2.5 top-2 rounded p-1 text-slate-500 hover:bg-slate-100"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {errors.password && (
                <p className="mt-1 text-xs font-medium text-red-600">{errors.password}</p>
              )}
            </div>

            <button type="submit" className="btn-teal w-full py-2.5">
              Sign In
            </button>
          </form>

          <div className="mt-6 border-t border-slate-100 pt-4 text-center text-xs text-slate-500">
            <Link to="/" className="font-medium text-deepteal-700 hover:underline">
              Return to Public Website
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
