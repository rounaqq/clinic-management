import { Lock, ShieldPlus } from 'lucide-react';
import { type FormEvent, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from '../../components/ui/Button';
import { adminApi } from '../../services/adminApi';

export function AdminLoginPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const { admin } = await adminApi.login(email, password);
      navigate(admin.role === 'receptionist' ? '/reception' : '/admin', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#07162c] px-4 py-12">
      <div className="w-full max-w-md rounded-2xl border border-white/10 bg-[#0b1f3b] p-8 text-white shadow-2xl">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#1d4ed8] text-white">
            <ShieldPlus className="h-5 w-5" />
          </div>
          <div>
            <h1 className="font-display text-xl font-bold text-white">CareNest Admin</h1>
            <p className="text-xs text-slate-400">Clinic Management Portal</p>
          </div>
        </div>

        <p className="mt-5 text-sm text-slate-300">
          Sign in to manage appointments, doctors, schedules, and website content.
        </p>

        {error && (
          <div className="mt-4 rounded-xl border border-red-400/30 bg-red-500/15 px-4 py-3 text-xs font-medium text-red-200">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label htmlFor="adm-email" className="block text-xs font-semibold text-slate-300">
              Admin Email
            </label>
            <input
              id="adm-email"
              type="email"
              required
              placeholder="admin@clinic.example"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#07162c] px-4 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
            />
          </div>

          <div>
            <label htmlFor="adm-password" className="block text-xs font-semibold text-slate-300">
              Password
            </label>
            <input
              id="adm-password"
              type="password"
              required
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#07162c] px-4 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
            />
          </div>

          <Button type="submit" disabled={loading} className="w-full" size="lg">
            <Lock className="h-4 w-4" />
            {loading ? 'Signing in...' : 'Sign In to Dashboard'}
          </Button>
        </form>

        <div className="mt-6 space-y-2 border-t border-white/10 pt-5 text-center">
          <Link to="/reception/login" className="block text-xs font-medium text-blue-400 hover:text-blue-300">
            Front-desk staff? Sign in to the Reception Portal
          </Link>
          <Link to="/" className="block text-xs font-medium text-slate-400 hover:text-slate-300">
            &larr; Return to Public Clinic Website
          </Link>
        </div>
      </div>
    </div>
  );
}
