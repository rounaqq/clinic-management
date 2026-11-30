import { CheckCircle2, KeyRound, ShieldCheck } from 'lucide-react';
import { type FormEvent, useState } from 'react';
import { Button } from '../../components/ui/Button';
import { adminApi } from '../../services/adminApi';

export function AdminSettingsPage() {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  async function handlePasswordUpdate(e: FormEvent) {
    e.preventDefault();
    setNotice('');
    setError('');
    setSaving(true);
    try {
      const res = await adminApi.changePassword(currentPassword, newPassword);
      setNotice(res.message);
      setCurrentPassword('');
      setNewPassword('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update password.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-[#07162c]">
          Admin Settings
        </h1>
        <p className="text-sm text-slate-500">
          Manage administrator security credentials and view backend status.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <h2 className="flex items-center gap-2 font-display text-lg font-bold text-[#07162c]">
            <KeyRound className="h-5 w-5 text-blue-600" />
            Change Admin Password
          </h2>

          {error && (
            <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
              {error}
            </div>
          )}
          {notice && (
            <div className="mt-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-800">
              <CheckCircle2 className="h-4 w-4" />
              {notice}
            </div>
          )}

          <form onSubmit={handlePasswordUpdate} className="mt-5 space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Current Password
              </label>
              <input
                type="password"
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                New Password (min 8 characters)
              </label>
              <input
                type="password"
                required
                minLength={8}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
              />
            </div>
            <Button type="submit" disabled={saving} size="sm">
              {saving ? 'Updating...' : 'Update Password'}
            </Button>
          </form>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <h2 className="flex items-center gap-2 font-display text-lg font-bold text-[#07162c]">
            <ShieldCheck className="h-5 w-5 text-blue-600" />
            Security &amp; Database Integration
          </h2>
          <ul className="mt-4 space-y-3 text-sm text-slate-600">
            <li>
              <strong className="text-slate-900">Authentication:</strong> JWT Bearer tokens with
              12-hour expiration and bcrypt password hashing.
            </li>
            <li>
              <strong className="text-slate-900">Double-Booking Prevention:</strong> Enforced
              server-side and via unique active slot index in SQL.
            </li>
            <li>
              <strong className="text-slate-900">PostgreSQL Ready:</strong> Set{' '}
              <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs">DATABASE_URL</code> in{' '}
              <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs">.env</code> to connect
              to PostgreSQL; defaults to local SQLite for zero-config development.
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
}

