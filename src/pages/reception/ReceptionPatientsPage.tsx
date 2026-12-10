import {
  CalendarClock,
  CreditCard,
  Loader2,
  Plus,
  Search,
  ShieldCheck,
  UserRound,
  Users,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import {
  adminApi,
  type FollowUpStatus,
  type ReceptionFollowUp,
  type ReceptionPatientDetail,
  type ReceptionPatientSummary,
} from '../../services/adminApi';
import { formatInr } from '../../utils/currency';
import { formatDateDdMmYyyy } from '../../utils/date';

const STATUS_TONE: Record<string, string> = {
  Confirmed: 'border-blue-200 bg-blue-50 text-blue-700',
  Completed: 'border-emerald-200 bg-emerald-50 text-emerald-700',
  Cancelled: 'border-rose-200 bg-rose-50 text-rose-700',
};

const FOLLOWUP_STATUS_TONE: Record<string, string> = {
  Pending: 'border-amber-200 bg-amber-50 text-amber-700',
  Contacted: 'border-sky-200 bg-sky-50 text-sky-700',
  'Visit Scheduled': 'border-violet-200 bg-violet-50 text-violet-700',
  Completed: 'border-emerald-200 bg-emerald-50 text-emerald-700',
  Cancelled: 'border-slate-200 bg-slate-100 text-slate-500',
};

const FOLLOWUP_STATUS_OPTIONS: FollowUpStatus[] = [
  'Pending',
  'Contacted',
  'Visit Scheduled',
  'Completed',
  'Cancelled',
];

const inputBase =
  'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-[#07162c] outline-none focus:border-[#1d4ed8] focus:ring-2 focus:ring-blue-100';
const labelBase = 'mb-1 block text-xs font-semibold text-slate-600';

export function ReceptionPatientsPage() {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [patients, setPatients] = useState<ReceptionPatientSummary[]>([]);
  const [listLoading, setListLoading] = useState(true);
  const [selectedId, setSelectedId] = useState('');
  const [detail, setDetail] = useState<ReceptionPatientDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [error, setError] = useState('');

  const [newEmail, setNewEmail] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [requesting, setRequesting] = useState(false);
  const [requestInfo, setRequestInfo] = useState<{ requestId: string; demoCode: string } | null>(null);
  const [code, setCode] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [verifyMsg, setVerifyMsg] = useState('');

  const [newNextVisit, setNewNextVisit] = useState('');
  const [newFollowNotes, setNewFollowNotes] = useState('');
  const [addingFollowUp, setAddingFollowUp] = useState(false);
  const [editingFollowUp, setEditingFollowUp] = useState('');
  const [editNextVisit, setEditNextVisit] = useState('');
  const [editNotes, setEditNotes] = useState('');
  const [busyFollowUp, setBusyFollowUp] = useState('');

  const loadList = useCallback(async (term: string) => {
    setListLoading(true);
    try {
      const res = await adminApi.listReceptionPatients(term);
      setPatients(res.patients);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load patients.');
    } finally {
      setListLoading(false);
    }
  }, []);

  const loadDetail = useCallback(async (id: string) => {
    setDetailLoading(true);
    setDetail(null);
    setRequestInfo(null);
    setCode('');
    setVerifyMsg('');
    setNewEmail('');
    setNewPhone('');
    try {
      setDetail(await adminApi.getReceptionPatient(id));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load the patient profile.');
    } finally {
      setDetailLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => void loadList(search), 300);
    return () => window.clearTimeout(timer);
  }, [search, loadList]);

  function handleSelect(id: string) {
    setSelectedId(id);
    void loadDetail(id);
  }

  async function handleRequestChange() {
    if (!detail) return;
    setRequesting(true);
    setError('');
    try {
      const res = await adminApi.requestContactChange(detail.patient.id, newEmail.trim(), newPhone.trim());
      setRequestInfo({ requestId: res.requestId, demoCode: res.demoCode });
      setVerifyMsg('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to start the contact change request.');
    } finally {
      setRequesting(false);
    }
  }

  async function handleVerify() {
    if (!detail || !requestInfo) return;
    setVerifying(true);
    setError('');
    try {
      const res = await adminApi.verifyContactChange(detail.patient.id, requestInfo.requestId, code.trim());
      setVerifyMsg(res.message);
      void loadDetail(detail.patient.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Verification failed.');
    } finally {
      setVerifying(false);
    }
  }

  async function handleAddFollowUp() {
    if (!detail || !newNextVisit) return;
    setAddingFollowUp(true);
    setError('');
    try {
      await adminApi.createReceptionFollowUp({
        patientId: detail.patient.id,
        nextVisitDate: newNextVisit,
        notes: newFollowNotes.trim() || undefined,
      });
      setNewNextVisit('');
      setNewFollowNotes('');
      void loadDetail(detail.patient.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to add the follow-up.');
    } finally {
      setAddingFollowUp(false);
    }
  }

  async function handleFollowUpStatus(id: string, status: FollowUpStatus) {
    if (!detail) return;
    setBusyFollowUp(id);
    setError('');
    try {
      await adminApi.updateReceptionFollowUp(id, { status });
      void loadDetail(detail.patient.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update the follow-up.');
    } finally {
      setBusyFollowUp('');
    }
  }

  function startEditFollowUp(f: ReceptionFollowUp) {
    setEditingFollowUp(f.id);
    setEditNextVisit(f.nextVisitDate);
    setEditNotes(f.notes);
  }

  async function handleSaveFollowUp(id: string) {
    if (!detail || !editNextVisit) return;
    setBusyFollowUp(id);
    setError('');
    try {
      await adminApi.updateReceptionFollowUp(id, {
        nextVisitDate: editNextVisit,
        notes: editNotes.trim(),
      });
      setEditingFollowUp('');
      void loadDetail(detail.patient.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save the follow-up.');
    } finally {
      setBusyFollowUp('');
    }
  }

  async function handleCancelFollowUp(id: string) {
    if (!detail) return;
    setBusyFollowUp(id);
    setError('');
    try {
      await adminApi.cancelReceptionFollowUp(id);
      void loadDetail(detail.patient.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to cancel the follow-up.');
    } finally {
      setBusyFollowUp('');
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-xl font-bold text-[#07162c]">Patients</h1>
        <p className="text-sm text-slate-500">
          Search records, review visit &amp; payment history, and manage registered contact changes.
        </p>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
          {error}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[340px_1fr]">
        {/* Patient list */}
        <section className="rounded-xl border border-slate-200 bg-white">
          <div className="border-b border-slate-200 p-3">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                className={`${inputBase} pl-9`}
                placeholder="Search name, phone, email or ID"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>
          <div className="max-h-[560px] overflow-y-auto">
            {listLoading ? (
              <p className="flex items-center justify-center gap-2 px-4 py-8 text-sm text-slate-400">
                <Loader2 className="h-4 w-4 animate-spin" /> Loading…
              </p>
            ) : patients.length === 0 ? (
              <p className="px-4 py-8 text-center text-sm text-slate-400">No patients found.</p>
            ) : (
              patients.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => handleSelect(p.id)}
                  className={`flex w-full flex-col gap-0.5 border-b border-slate-100 px-4 py-3 text-left last:border-0 hover:bg-slate-50 ${
                    selectedId === p.id ? 'bg-blue-50/60' : ''
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <span className="truncate text-sm font-semibold text-[#07162c]">{p.fullName}</span>
                    {p.isNewPatient && <Badge tone="amber">New</Badge>}
                  </span>
                  <span className="text-[11px] text-slate-500">{p.phone}</span>
                  <span className="text-[11px] text-slate-400">
                    {p.appointmentCount} visit(s)
                    {p.lastVisitDate ? ` · last ${formatDateDdMmYyyy(p.lastVisitDate)}` : ''}
                  </span>
                </button>
              ))
            )}
          </div>
        </section>

        {/* Patient detail */}
        <section className="space-y-5">
          {!selectedId ? (
            <div className="flex min-h-[320px] flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center">
              <Users className="mb-3 h-8 w-8 text-slate-300" />
              <p className="text-sm text-slate-400">Select a patient to view their record.</p>
            </div>
          ) : detailLoading ? (
            <div className="flex min-h-[320px] items-center justify-center rounded-xl border border-slate-200 bg-white">
              <Loader2 className="h-5 w-5 animate-spin text-slate-400" />
            </div>
          ) : detail ? (
            <>
              <div className="rounded-xl border border-slate-200 bg-white p-5">
                <div className="flex items-start gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#07162c] text-sm font-bold text-white">
                    {detail.patient.fullName.slice(0, 2).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <h2 className="font-display text-lg font-bold text-[#07162c]">
                      {detail.patient.fullName}
                    </h2>
                    <p className="text-xs text-slate-500">
                      {detail.patient.phone}
                      {detail.patient.email ? ` · ${detail.patient.email}` : ''}
                    </p>
                    <p className="text-[11px] text-slate-400">
                      DOB {formatDateDdMmYyyy(detail.patient.dateOfBirth)} · ID {detail.patient.id}
                    </p>
                  </div>
                </div>
                <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {[
                    { label: 'Total Visits', value: detail.summary.totalVisits },
                    { label: 'Completed', value: detail.summary.completedVisits },
                    {
                      label: 'Last Visit',
                      value: detail.summary.lastVisitDate
                        ? formatDateDdMmYyyy(detail.summary.lastVisitDate)
                        : '—',
                    },
                    { label: 'Total Paid', value: formatInr(detail.summary.totalPaid) },
                  ].map((s) => (
                    <div key={s.label} className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2">
                      <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                        {s.label}
                      </p>
                      <p className="text-sm font-bold text-[#07162c]">{s.value}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Contact change */}
              <div className="rounded-xl border border-slate-200 bg-white p-5">
                <div className="mb-3 flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-[#1d4ed8]" />
                  <h3 className="font-display text-sm font-bold text-[#07162c]">
                    Registered contact change
                  </h3>
                </div>
                <p className="mb-3 text-xs text-slate-500">
                  Requires OTP verification of the new contact and administrator approval before it is applied.
                </p>

                {detail.pendingContactChanges.length > 0 && (
                  <div className="mb-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
                    {detail.pendingContactChanges.map((c) => (
                      <p key={c.id}>
                        Pending {c.otpVerified ? '— OTP verified, awaiting admin approval' : '— OTP not yet verified'}:{' '}
                        {[c.newEmail, c.newPhone].filter(Boolean).join(' · ')}
                      </p>
                    ))}
                  </div>
                )}

                {!requestInfo ? (
                  <div className="grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
                    <div>
                      <label className={labelBase} htmlFor="cc-email">
                        New email
                      </label>
                      <input
                        id="cc-email"
                        className={inputBase}
                        placeholder="Leave blank to keep current"
                        value={newEmail}
                        onChange={(e) => setNewEmail(e.target.value)}
                      />
                    </div>
                    <div>
                      <label className={labelBase} htmlFor="cc-phone">
                        New mobile
                      </label>
                      <input
                        id="cc-phone"
                        className={inputBase}
                        placeholder="Leave blank to keep current"
                        value={newPhone}
                        onChange={(e) => setNewPhone(e.target.value)}
                      />
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => void handleRequestChange()}
                      disabled={requesting || (!newEmail.trim() && !newPhone.trim())}
                    >
                      {requesting ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Send OTP'}
                    </Button>
                  </div>
                ) : (
                  <div className="rounded-lg border border-blue-200 bg-blue-50 p-3">
                    <p className="text-xs font-semibold text-blue-800">
                      OTP generated. Share the verification code with the patient, then confirm it here.
                    </p>
                    <p className="mt-1 text-[11px] text-blue-600">
                      Demo code: <span className="font-mono font-bold">{requestInfo.demoCode}</span>
                    </p>
                    <div className="mt-3 flex gap-3">
                      <input
                        className={`${inputBase} max-w-[160px]`}
                        placeholder="6-digit code"
                        inputMode="numeric"
                        maxLength={6}
                        value={code}
                        onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
                      />
                      <Button
                        type="button"
                        onClick={() => void handleVerify()}
                        disabled={verifying || code.length !== 6}
                      >
                        {verifying ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Verify'}
                      </Button>
                    </div>
                    {verifyMsg && <p className="mt-2 text-xs font-medium text-emerald-700">{verifyMsg}</p>}
                  </div>
                )}
              </div>

              {/* Follow-ups */}
              <div className="rounded-xl border border-slate-200 bg-white">
                <div className="flex items-center gap-2 border-b border-slate-200 px-4 py-3">
                  <CalendarClock className="h-4 w-4 text-[#1d4ed8]" />
                  <h3 className="font-display text-sm font-bold text-[#07162c]">Follow-ups</h3>
                </div>

                <div className="grid gap-3 border-b border-slate-100 p-4 sm:grid-cols-[180px_1fr_auto] sm:items-end">
                  <div>
                    <label className={labelBase} htmlFor="fu-next">
                      Next visit date
                    </label>
                    <input
                      id="fu-next"
                      type="date"
                      className={inputBase}
                      value={newNextVisit}
                      onChange={(e) => setNewNextVisit(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className={labelBase} htmlFor="fu-notes">
                      Follow-up notes
                    </label>
                    <input
                      id="fu-notes"
                      className={inputBase}
                      placeholder="e.g. Review blood report, fasting required"
                      value={newFollowNotes}
                      onChange={(e) => setNewFollowNotes(e.target.value)}
                    />
                  </div>
                  <Button
                    type="button"
                    onClick={() => void handleAddFollowUp()}
                    disabled={addingFollowUp || !newNextVisit}
                  >
                    {addingFollowUp ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <>
                        <Plus className="h-4 w-4" /> Add
                      </>
                    )}
                  </Button>
                </div>

                {detail.followUps.length === 0 ? (
                  <p className="px-4 py-6 text-center text-sm text-slate-400">No follow-ups scheduled.</p>
                ) : (
                  <ul className="divide-y divide-slate-100">
                    {detail.followUps.map((f) => {
                      const busy = busyFollowUp === f.id;
                      const editing = editingFollowUp === f.id;
                      return (
                        <li key={f.id} className="px-4 py-3">
                          {editing ? (
                            <div className="grid gap-3 sm:grid-cols-[180px_1fr_auto] sm:items-end">
                              <div>
                                <label className={labelBase}>Next visit date</label>
                                <input
                                  type="date"
                                  className={inputBase}
                                  value={editNextVisit}
                                  onChange={(e) => setEditNextVisit(e.target.value)}
                                />
                              </div>
                              <div>
                                <label className={labelBase}>Follow-up notes</label>
                                <input
                                  className={inputBase}
                                  value={editNotes}
                                  onChange={(e) => setEditNotes(e.target.value)}
                                />
                              </div>
                              <div className="flex gap-2">
                                <Button
                                  type="button"
                                  onClick={() => void handleSaveFollowUp(f.id)}
                                  disabled={busy || !editNextVisit}
                                >
                                  {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Save'}
                                </Button>
                                <Button type="button" variant="outline" onClick={() => setEditingFollowUp('')}>
                                  Cancel
                                </Button>
                              </div>
                            </div>
                          ) : (
                            <div className="flex flex-wrap items-start justify-between gap-3">
                              <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="text-sm font-semibold text-[#07162c]">
                                    Next: {formatDateDdMmYyyy(f.nextVisitDate)}
                                  </span>
                                  <span
                                    className={`inline-flex rounded-full border px-2 py-0.5 text-[11px] font-semibold ${
                                      FOLLOWUP_STATUS_TONE[f.status] ??
                                      'border-slate-200 bg-slate-100 text-slate-600'
                                    }`}
                                  >
                                    {f.status}
                                  </span>
                                </div>
                                {f.previousVisitDate && (
                                  <p className="mt-0.5 text-[11px] text-slate-400">
                                    Previous visit {formatDateDdMmYyyy(f.previousVisitDate)}
                                  </p>
                                )}
                                {f.notes && <p className="mt-1 text-xs text-slate-600">{f.notes}</p>}
                              </div>
                              <div className="flex flex-wrap items-center gap-2">
                                <select
                                  className="rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs font-semibold text-[#07162c] outline-none focus:border-[#1d4ed8]"
                                  value={f.status}
                                  onChange={(e) =>
                                    void handleFollowUpStatus(f.id, e.target.value as FollowUpStatus)
                                  }
                                  disabled={busy || f.status === 'Cancelled'}
                                >
                                  {FOLLOWUP_STATUS_OPTIONS.map((s) => (
                                    <option key={s} value={s}>
                                      {s}
                                    </option>
                                  ))}
                                </select>
                                <Button type="button" variant="outline" onClick={() => startEditFollowUp(f)}>
                                  Edit
                                </Button>
                                <Button
                                  type="button"
                                  onClick={() =>
                                    navigate(
                                      `/reception/walk-in?patientId=${detail.patient.id}&followupId=${f.id}`,
                                    )
                                  }
                                  disabled={f.status === 'Cancelled' || f.status === 'Completed'}
                                >
                                  Book appointment
                                </Button>
                                <Button
                                  type="button"
                                  variant="outline"
                                  onClick={() => void handleCancelFollowUp(f.id)}
                                  disabled={busy || f.status === 'Cancelled'}
                                >
                                  {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Cancel'}
                                </Button>
                              </div>
                            </div>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>

              {/* Visit history */}
              <div className="rounded-xl border border-slate-200 bg-white">
                <div className="flex items-center gap-2 border-b border-slate-200 px-4 py-3">
                  <CalendarClock className="h-4 w-4 text-[#1d4ed8]" />
                  <h3 className="font-display text-sm font-bold text-[#07162c]">Visit history</h3>
                </div>
                {detail.appointments.length === 0 ? (
                  <p className="px-4 py-6 text-center text-sm text-slate-400">No appointments yet.</p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[640px] text-left text-sm">
                      <thead>
                        <tr className="border-b border-slate-200 text-[11px] uppercase tracking-wide text-slate-400">
                          <th className="px-4 py-2 font-semibold">Date</th>
                          <th className="px-4 py-2 font-semibold">Doctor</th>
                          <th className="px-4 py-2 font-semibold">Source</th>
                          <th className="px-4 py-2 font-semibold">Status</th>
                          <th className="px-4 py-2 font-semibold">Queue</th>
                          <th className="px-4 py-2 font-semibold">Fee</th>
                        </tr>
                      </thead>
                      <tbody>
                        {detail.appointments.map((a) => (
                          <tr key={a.id} className="border-b border-slate-100 last:border-0">
                            <td className="px-4 py-2.5">
                              <span className="font-semibold text-[#07162c]">
                                {formatDateDdMmYyyy(a.appointment_date)}
                              </span>
                              <span className="block text-[11px] text-slate-400">{a.time_slot}</span>
                            </td>
                            <td className="px-4 py-2.5 text-slate-700">
                              {a.doctor_name}
                              <span className="block text-[11px] text-slate-400">{a.specialty}</span>
                            </td>
                            <td className="px-4 py-2.5">
                              <span
                                className={`inline-flex rounded-full border px-2 py-0.5 text-[11px] font-semibold ${
                                  a.booking_source === 'Walk-in'
                                    ? 'border-violet-200 bg-violet-50 text-violet-700'
                                    : 'border-sky-200 bg-sky-50 text-sky-700'
                                }`}
                              >
                                {a.booking_source}
                              </span>
                            </td>
                            <td className="px-4 py-2.5">
                              <span
                                className={`inline-flex rounded-full border px-2 py-0.5 text-[11px] font-semibold ${
                                  STATUS_TONE[a.status] ?? 'border-slate-200 bg-slate-100 text-slate-600'
                                }`}
                              >
                                {a.status}
                              </span>
                            </td>
                            <td className="px-4 py-2.5 text-slate-600">{a.queue_status}</td>
                            <td className="px-4 py-2.5 text-slate-700">{formatInr(a.consultation_fee)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* Payment history */}
              <div className="rounded-xl border border-slate-200 bg-white">
                <div className="flex items-center gap-2 border-b border-slate-200 px-4 py-3">
                  <CreditCard className="h-4 w-4 text-[#1d4ed8]" />
                  <h3 className="font-display text-sm font-bold text-[#07162c]">Payment history</h3>
                </div>
                {detail.payments.length === 0 ? (
                  <p className="px-4 py-6 text-center text-sm text-slate-400">No payments recorded.</p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[520px] text-left text-sm">
                      <thead>
                        <tr className="border-b border-slate-200 text-[11px] uppercase tracking-wide text-slate-400">
                          <th className="px-4 py-2 font-semibold">Date</th>
                          <th className="px-4 py-2 font-semibold">Source</th>
                          <th className="px-4 py-2 font-semibold">Method</th>
                          <th className="px-4 py-2 font-semibold">Status</th>
                          <th className="px-4 py-2 font-semibold">Amount</th>
                        </tr>
                      </thead>
                      <tbody>
                        {detail.payments.map((p) => (
                          <tr key={p.id} className="border-b border-slate-100 last:border-0">
                            <td className="px-4 py-2.5 text-slate-700">{formatDateDdMmYyyy(p.date)}</td>
                            <td className="px-4 py-2.5">
                              <span
                                className={`inline-flex rounded-full border px-2 py-0.5 text-[11px] font-semibold ${
                                  p.source === 'Front Desk'
                                    ? 'border-violet-200 bg-violet-50 text-violet-700'
                                    : 'border-sky-200 bg-sky-50 text-sky-700'
                                }`}
                              >
                                {p.source}
                              </span>
                            </td>
                            <td className="px-4 py-2.5 text-slate-600">{p.method ?? '—'}</td>
                            <td className="px-4 py-2.5">
                              <span
                                className={`inline-flex rounded-full border px-2 py-0.5 text-[11px] font-semibold ${
                                  p.status === 'Paid'
                                    ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                                    : 'border-amber-200 bg-amber-50 text-amber-700'
                                }`}
                              >
                                {p.status}
                              </span>
                            </td>
                            <td className="px-4 py-2.5 font-semibold text-[#07162c]">
                              {formatInr(p.amount)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </>
          ) : (
            <div className="flex min-h-[320px] items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white">
              <UserRound className="h-8 w-8 text-slate-300" />
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
