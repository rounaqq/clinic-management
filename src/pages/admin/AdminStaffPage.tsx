import { KeyRound, Loader2, Plus, ShieldCheck, UserCog, UserPlus } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import {
  adminApi,
  type AdminStaff,
  type AdminStaffActivity,
  type StaffRole,
} from '../../services/adminApi';
import { formatDateTimeDdMmYyyy } from '../../utils/date';

const inputBase =
  'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-[#07162c] outline-none focus:border-[#1d4ed8] focus:ring-2 focus:ring-blue-100';

function roleLabel(role: string): string {
  return role === 'admin' ? 'Administrator' : 'Receptionist';
}

export function AdminStaffPage() {
  const [staff, setStaff] = useState<AdminStaff[]>([]);
  const [activity, setActivity] = useState<AdminStaffActivity[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState('');
  const [showForm, setShowForm] = useState(false);

  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'receptionist' as StaffRole });
  const [creating, setCreating] = useState(false);
  const [formError, setFormError] = useState('');
  const [notice, setNotice] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [staffRes, activityRes] = await Promise.all([
        adminApi.getStaff(),
        adminApi.getStaffActivity(),
      ]);
      setStaff(staffRes.staff);
      setActivity(activityRes.activity);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load staff accounts.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function handleCreate() {
    setFormError('');
    if (!form.name.trim() || !form.email.trim()) {
      setFormError('Name and email are required.');
      return;
    }
    if (form.password.length < 8) {
      setFormError('Password must be at least 8 characters.');
      return;
    }
    setCreating(true);
    try {
      await adminApi.createStaff({
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
        role: form.role,
      });
      setForm({ name: '', email: '', password: '', role: 'receptionist' });
      setShowForm(false);
      setNotice('Staff account created successfully.');
      await load();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to create the staff account.');
    } finally {
      setCreating(false);
    }
  }

  async function toggleActive(member: AdminStaff) {
    setBusyId(member.id);
    setError('');
    try {
      await adminApi.updateStaff(member.id, { active: !member.active });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update the staff account.');
    } finally {
      setBusyId('');
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#07162c]">Staff Management</h1>
          <p className="text-sm text-slate-500">
            Create front-desk and administrator accounts, control access, and audit activity.
          </p>
        </div>
        <Button variant="primary" size="md" onClick={() => setShowForm((prev) => !prev)}>
          <Plus className="h-4 w-4" />
          Add staff
        </Button>
      </div>

      {notice && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          {notice}
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {showForm && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="mb-4 flex items-center gap-2">
            <UserPlus className="h-4 w-4 text-[#1d4ed8]" />
            <h2 className="font-display text-base font-bold text-[#07162c]">New staff account</h2>
          </div>
          {formError && (
            <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
              {formError}
            </div>
          )}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Full name</label>
              <input
                className={inputBase}
                value={form.name}
                onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))}
                placeholder="e.g. Priya Sharma"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Email</label>
              <input
                className={inputBase}
                type="email"
                value={form.email}
                onChange={(e) => setForm((prev) => ({ ...prev, email: e.target.value }))}
                placeholder="name@carenest.demo"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Temporary password</label>
              <input
                className={inputBase}
                type="text"
                value={form.password}
                onChange={(e) => setForm((prev) => ({ ...prev, password: e.target.value }))}
                placeholder="At least 8 characters"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Role</label>
              <select
                className={inputBase}
                value={form.role}
                onChange={(e) => setForm((prev) => ({ ...prev, role: e.target.value as StaffRole }))}
              >
                <option value="receptionist">Receptionist (Front Desk)</option>
                <option value="admin">Administrator</option>
              </select>
            </div>
          </div>
          <div className="mt-5 flex items-center gap-3">
            <Button variant="primary" size="sm" onClick={() => void handleCreate()} disabled={creating}>
              {creating ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShieldCheck className="h-4 w-4" />}
              Create account
            </Button>
            <Button variant="ghost" size="sm" onClick={() => setShowForm(false)}>
              Cancel
            </Button>
          </div>
        </div>
      )}

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
        {loading ? (
          <div className="p-8 text-center text-sm text-slate-500">Loading staff accounts...</div>
        ) : staff.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">No staff accounts found.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3.5">Staff</th>
                  <th className="px-4 py-3.5">Role</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5">Actions logged</th>
                  <th className="px-4 py-3.5">Last active</th>
                  <th className="px-4 py-3.5 text-right">Access</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {staff.map((member) => (
                  <tr key={member.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3.5">
                      <p className="font-semibold text-[#07162c]">{member.name}</p>
                      <p className="text-xs text-slate-500">{member.email}</p>
                    </td>
                    <td className="px-4 py-3.5">
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600">
                        <UserCog className="h-3.5 w-3.5 text-slate-400" />
                        {roleLabel(member.role)}
                      </span>
                    </td>
                    <td className="px-4 py-3.5">
                      <Badge tone={member.active ? 'emerald' : 'slate'}>
                        {member.active ? 'Active' : 'Disabled'}
                      </Badge>
                    </td>
                    <td className="px-4 py-3.5 text-xs font-semibold text-slate-700">
                      {member.activityCount}
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-600">
                      {member.lastActive ? formatDateTimeDdMmYyyy(member.lastActive) : '—'}
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <button
                        type="button"
                        disabled={busyId === member.id}
                        onClick={() => void toggleActive(member)}
                        className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-[11px] font-semibold transition-colors disabled:opacity-50 ${
                          member.active
                            ? 'border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100'
                            : 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                        }`}
                      >
                        {busyId === member.id ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <KeyRound className="h-3.5 w-3.5" />
                        )}
                        {member.active ? 'Deactivate' : 'Activate'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
        <div className="border-b border-slate-200 px-4 py-3.5">
          <h2 className="font-display text-base font-bold text-[#07162c]">Recent staff activity</h2>
          <p className="text-xs text-slate-500">Latest audit-trail entries across the front desk and admin console.</p>
        </div>
        {activity.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">No activity recorded yet.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3.5">When</th>
                  <th className="px-4 py-3.5">Staff</th>
                  <th className="px-4 py-3.5">Action</th>
                  <th className="px-4 py-3.5">Detail</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {activity.map((entry) => (
                  <tr key={entry.id} className="hover:bg-slate-50/70">
                    <td className="whitespace-nowrap px-4 py-3 text-xs text-slate-600">
                      {formatDateTimeDdMmYyyy(entry.createdAt)}
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <span className="font-semibold text-[#07162c]">{entry.staffName || 'System'}</span>
                      <span className="block text-[11px] text-slate-400">{roleLabel(entry.staffRole)}</span>
                    </td>
                    <td className="px-4 py-3 text-xs font-semibold text-slate-700">{entry.action}</td>
                    <td className="px-4 py-3 text-xs text-slate-600">{entry.detail}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
