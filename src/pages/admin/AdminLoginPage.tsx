import { Lock, ShieldPlus } from 'lucide-react';
import { type FormEvent, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from '../../components/ui/Button';
import { adminApi } from '../../services/adminApi';

export function AdminLoginPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('admin@carenest.demo');
  const [password, setPassword] = useState('CareNestAdmin!2026');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await adminApi.login(email, password);
      navigate('/admin', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-[#050f1f] via-[#091c38] to-[#0d274d] px-4 py-12">
      <div className="w-full max-w-md rounded-3xl border border-sky-400/25 bg-[#081933]/90 p-8 text-white shadow-2xl shadow-black/50 backdrop-blur-xl">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-sky-300/35 bg-gradient-to-br from-[#7dd3fc] via-[#2563eb] to-[#0b254a]">
            <ShieldPlus className="h-5 w-5 text-white" />
          </div>
          <div>
            <h1 className="font-display text-xl font-bold text-white">CareNest Admin</h1>
            <p className="text-xs text-sky-300">Clinic Management Portal</p>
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
            <label htmlFor="adm-email" className="block text-xs font-semibold text-sky-200">
              Admin Email
            </label>
            <input
              id="adm-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-sm text-white placeholder:text-slate-400 focus:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-400/30"
            />
          </div>

          <div>
            <label htmlFor="adm-password" className="block text-xs font-semibold text-sky-200">
              Password
            </label>
            <input
              id="adm-password"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-sm text-white placeholder:text-slate-400 focus:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-400/30"
            />
          </div>

          <Button type="submit" disabled={loading} className="w-full" size="lg">
            <Lock className="h-4 w-4" />
            {loading ? 'Signing in...' : 'Sign In to Dashboard'}
          </Button>
        </form>

        <div className="mt-6 rounded-xl border border-sky-400/20 bg-white/5 p-3 text-xs text-slate-300">
          <p className="font-semibold text-sky-200">Demo Admin Credentials</p>
          <p className="mt-1">Email: admin@carenest.demo</p>
          <p>Password: CareNestAdmin!2026</p>
        </div>

        <div className="mt-5 text-center">
          <Link to="/" className="text-xs font-medium text-sky-300 hover:underline">
            &larr; Return to Public Clinic Website
          </Link>
        </div>
      </div>
    </div>
  );
}

