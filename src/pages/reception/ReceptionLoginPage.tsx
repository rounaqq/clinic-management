import { ClipboardList, Lock } from 'lucide-react';
import { type FormEvent, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from '../../components/ui/Button';
import { adminApi } from '../../services/adminApi';

export function ReceptionLoginPage() {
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
      navigate(admin.role === 'admin' ? '/admin' : '/reception', { replace: true });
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
            <ClipboardList className="h-5 w-5" />
          </div>
          <div>
            <h1 className="font-display text-xl font-bold text-white">CareNest Front Desk</h1>
            <p className="text-xs text-slate-400">Reception Portal</p>
          </div>
        </div>

        <p className="mt-5 text-sm text-slate-300">
          Sign in to register walk-ins, manage today&apos;s appointments and check patients in.
        </p>

        {error && (
          <div className="mt-4 rounded-xl border border-red-400/30 bg-red-500/15 px-4 py-3 text-xs font-medium text-red-200">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label htmlFor="rec-email" className="block text-xs font-semibold text-slate-300">
              Staff Email
            </label>
            <input
              id="rec-email"
              type="email"
              required
              placeholder="reception@clinic.example"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#07162c] px-4 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
            />
          </div>

          <div>
            <label htmlFor="rec-password" className="block text-xs font-semibold text-slate-300">
              Password
            </label>
            <input
              id="rec-password"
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
            {loading ? 'Signing in...' : 'Sign In to Front Desk'}
          </Button>
        </form>

        <div className="mt-6 space-y-2 border-t border-white/10 pt-5 text-center">
          <Link to="/admin/login" className="block text-xs font-medium text-blue-400 hover:text-blue-300">
            Administrator? Sign in to the Admin Portal
          </Link>
          <Link to="/" className="block text-xs font-medium text-slate-400 hover:text-slate-300">
            &larr; Return to Public Clinic Website
          </Link>
        </div>
      </div>
    </div>
  );
}
