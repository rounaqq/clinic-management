import {
  CheckCircle2,
  Loader2,
  Printer,
  RefreshCw,
  RotateCcw,
  Search,
  XCircle,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Button } from '../../components/ui/Button';
import { adminApi, type ReceptionAppointmentRow } from '../../services/adminApi';
import { formatInr } from '../../utils/currency';
import { formatDateDdMmYyyy } from '../../utils/date';

const STATUS_OPTIONS = ['All', 'Confirmed', 'Completed', 'Cancelled'];
const SOURCE_OPTIONS = ['All', 'Online', 'Walk-in'];
const QUEUE_OPTIONS = ['All', 'Not-arrived', 'Waiting', 'In-consultation', 'Done'];

const STATUS_TONE: Record<string, string> = {
  Confirmed: 'border-blue-200 bg-blue-50 text-blue-700',
  Completed: 'border-emerald-200 bg-emerald-50 text-emerald-700',
  Cancelled: 'border-rose-200 bg-rose-50 text-rose-700',
};

const inputBase =
  'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-[#07162c] outline-none focus:border-[#1d4ed8] focus:ring-2 focus:ring-blue-100';

export function ReceptionAppointmentsPage() {
  const [status, setStatus] = useState('All');
  const [source, setSource] = useState('All');
  const [queue, setQueue] = useState('All');
  const [date, setDate] = useState('');
  const [search, setSearch] = useState('');

  const [rows, setRows] = useState<ReceptionAppointmentRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState('');
  const [rescheduleId, setRescheduleId] = useState('');
  const [rescheduleDate, setRescheduleDate] = useState('');
  const [rescheduleTime, setRescheduleTime] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await adminApi.getReceptionAppointments({ status, source, queue, date, search });
      setRows(res.appointments);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load appointments.');
    } finally {
      setLoading(false);
    }
  }, [status, source, queue, date, search]);

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 250);
    return () => window.clearTimeout(timer);
  }, [load]);

  async function runAction(id: string, action: () => Promise<unknown>) {
    setBusyId(id);
    setError('');
    try {
      await action();
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Action failed.');
    } finally {
      setBusyId('');
    }
  }

  async function handlePrint(row: ReceptionAppointmentRow) {
    setBusyId(row.id);
    try {
      const receipt = await adminApi.getReceptionAppointmentPayment(row.id);
      const a = receipt.appointment;
      const rowsToPrint: Array<[string, string]> = [
        ['Reference ID', a.reference_id],
        ['Patient', a.patient_name],
        ['Phone', a.patient_phone],
        ['Doctor', `${a.doctor_name} (${a.specialty})`],
        ['Service', a.service_name ?? '—'],
        ['Date', a.appointment_date],
        ['Time', a.time_slot],
        ['Consultation Fee', formatInr(a.consultation_fee)],
        ['Payment Source', receipt.payment?.source ?? '—'],
        ['Payment Method', receipt.payment?.method ?? '—'],
        ['Payment Status', receipt.payment?.status ?? '—'],
        ['Reference', receipt.payment?.orderId ?? receipt.payment?.id ?? '—'],
      ];
      const html = `<!doctype html><html><head><title>Receipt ${a.reference_id}</title>
        <style>body{font-family:Arial,sans-serif;padding:32px;color:#0f172a}
        h1{font-size:18px;margin:0 0 4px}p.sub{margin:0 0 20px;color:#64748b;font-size:12px}
        table{width:100%;border-collapse:collapse;font-size:13px}
        td{padding:8px 0;border-bottom:1px solid #e2e8f0}td:first-child{color:#64748b;width:40%}
        .foot{margin-top:24px;font-size:11px;color:#94a3b8}</style></head><body>
        <h1>CareNest Clinic — Receipt</h1>
        <p class="sub">Boulevard Road, Srinagar, Jammu &amp; Kashmir</p>
        <table>${rowsToPrint.map(([k, v]) => `<tr><td>${k}</td><td>${v}</td></tr>`).join('')}</table>
        <p class="foot">This is a computer-generated receipt.</p>
        </body></html>`;
      const win = window.open('', '_blank', 'width=720,height=800');
      if (win) {
        win.document.write(html);
        win.document.close();
        win.focus();
        win.print();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load the receipt.');
    } finally {
      setBusyId('');
    }
  }

  async function handleReschedule() {
    if (!rescheduleDate || !rescheduleTime.trim()) return;
    await runAction(rescheduleId, () =>
      adminApi.rescheduleReceptionAppointment(rescheduleId, rescheduleDate, rescheduleTime.trim()),
    );
    setRescheduleId('');
    setRescheduleDate('');
    setRescheduleTime('');
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-xl font-bold text-[#07162c]">Appointments</h1>
          <p className="text-sm text-slate-500">
            Manage the day’s queue, check patients in, reschedule, and print receipts.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void load()}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-[#07162c] transition-colors hover:border-blue-300 hover:bg-blue-50 disabled:opacity-60"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      <div className="grid gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-2 lg:grid-cols-5">
        <select className={inputBase} value={status} onChange={(e) => setStatus(e.target.value)}>
          {STATUS_OPTIONS.map((o) => (
            <option key={o} value={o}>
              {o === 'All' ? 'All statuses' : o}
            </option>
          ))}
        </select>
        <select className={inputBase} value={source} onChange={(e) => setSource(e.target.value)}>
          {SOURCE_OPTIONS.map((o) => (
            <option key={o} value={o}>
              {o === 'All' ? 'All sources' : o}
            </option>
          ))}
        </select>
        <select className={inputBase} value={queue} onChange={(e) => setQueue(e.target.value)}>
          {QUEUE_OPTIONS.map((o) => (
            <option key={o} value={o}>
              {o === 'All' ? 'All queue stages' : o}
            </option>
          ))}
        </select>
        <input
          type="date"
          className={inputBase}
          value={date}
          onChange={(e) => setDate(e.target.value)}
        />
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            className={`${inputBase} pl-9`}
            placeholder="Search patient, ref or doctor"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
          {error}
        </div>
      )}

      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        {loading ? (
          <p className="flex items-center justify-center gap-2 px-4 py-10 text-sm text-slate-400">
            <Loader2 className="h-4 w-4 animate-spin" /> Loading appointments…
          </p>
        ) : rows.length === 0 ? (
          <p className="px-4 py-10 text-center text-sm text-slate-400">No appointments match these filters.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[960px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-[11px] uppercase tracking-wide text-slate-400">
                  <th className="px-4 py-2.5 font-semibold">Appointment</th>
                  <th className="px-4 py-2.5 font-semibold">Patient</th>
                  <th className="px-4 py-2.5 font-semibold">Doctor</th>
                  <th className="px-4 py-2.5 font-semibold">Source</th>
                  <th className="px-4 py-2.5 font-semibold">Status</th>
                  <th className="px-4 py-2.5 font-semibold">Queue</th>
                  <th className="px-4 py-2.5 font-semibold">Payment</th>
                  <th className="px-4 py-2.5 font-semibold">Fee</th>
                  <th className="px-4 py-2.5 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => {
                  const busy = busyId === row.id;
                  return (
                    <tr key={row.id} className="border-b border-slate-100 align-top last:border-0">
                      <td className="px-4 py-3">
                        <span className="font-semibold text-[#07162c]">
                          {formatDateDdMmYyyy(row.appointment_date)}
                        </span>
                        <span className="block text-[11px] text-slate-400">{row.time_slot}</span>
                        <span className="block text-[11px] text-slate-400">Ref {row.reference_id}</span>
                      </td>
                      <td className="px-4 py-3">
                        <span className="font-medium text-[#07162c]">{row.patient_name}</span>
                        <span className="block text-[11px] text-slate-400">{row.patient_phone}</span>
                      </td>
                      <td className="px-4 py-3 text-slate-700">
                        {row.doctor_name}
                        <span className="block text-[11px] text-slate-400">{row.specialty}</span>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex rounded-full border px-2 py-0.5 text-[11px] font-semibold ${
                            row.booking_source === 'Walk-in'
                              ? 'border-violet-200 bg-violet-50 text-violet-700'
                              : 'border-sky-200 bg-sky-50 text-sky-700'
                          }`}
                        >
                          {row.booking_source}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex rounded-full border px-2 py-0.5 text-[11px] font-semibold ${
                            STATUS_TONE[row.status] ?? 'border-slate-200 bg-slate-100 text-slate-600'
                          }`}
                        >
                          {row.status}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <select
                          className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-[11px] font-semibold text-[#07162c] outline-none focus:border-[#1d4ed8]"
                          value={row.queue_status}
                          disabled={busy}
                          onChange={(e) =>
                            void runAction(row.id, () =>
                              adminApi.updateReceptionAppointmentQueue(row.id, e.target.value),
                            )
                          }
                        >
                          {QUEUE_OPTIONS.filter((o) => o !== 'All').map((o) => (
                            <option key={o} value={o}>
                              {o}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="px-4 py-3">
                        {row.payment_status ? (
                          <span
                            className={`inline-flex rounded-full border px-2 py-0.5 text-[11px] font-semibold ${
                              row.payment_status === 'Paid'
                                ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                                : 'border-amber-200 bg-amber-50 text-amber-700'
                            }`}
                          >
                            {row.payment_status}
                          </span>
                        ) : (
                          <span className="text-[11px] text-slate-400">—</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-slate-700">{formatInr(row.consultation_fee)}</td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap items-center justify-end gap-1.5">
                          {busy && <Loader2 className="h-3.5 w-3.5 animate-spin text-slate-400" />}
                          {row.status === 'Confirmed' && row.queue_status !== 'Waiting' && (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() =>
                                void runAction(row.id, () => adminApi.checkInReceptionAppointment(row.id))
                              }
                              className="rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1 text-[11px] font-semibold text-amber-700 hover:bg-amber-100 disabled:opacity-50"
                            >
                              Check in
                            </button>
                          )}
                          {row.status === 'Confirmed' && (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() =>
                                void runAction(row.id, () =>
                                  adminApi.updateReceptionAppointmentStatus(row.id, 'Completed'),
                                )
                              }
                              className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 hover:bg-emerald-100 disabled:opacity-50"
                            >
                              <CheckCircle2 className="h-3 w-3" />
                              Complete
                            </button>
                          )}
                          {row.status === 'Confirmed' && (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() =>
                                void runAction(row.id, () =>
                                  adminApi.updateReceptionAppointmentStatus(row.id, 'Cancelled'),
                                )
                              }
                              className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-[11px] font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-50"
                            >
                              <XCircle className="h-3 w-3" />
                              Cancel
                            </button>
                          )}
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => {
                              setRescheduleId(rescheduleId === row.id ? '' : row.id);
                              setRescheduleDate(row.appointment_date);
                              setRescheduleTime(row.time_slot);
                            }}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-[#07162c] hover:border-blue-300 hover:bg-blue-50 disabled:opacity-50"
                          >
                            <RotateCcw className="h-3 w-3" />
                            Reschedule
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void handlePrint(row)}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-[#07162c] hover:border-blue-300 hover:bg-blue-50 disabled:opacity-50"
                          >
                            <Printer className="h-3 w-3" />
                            Receipt
                          </button>
                        </div>

                        {rescheduleId === row.id && (
                          <div className="mt-2 flex flex-wrap items-center justify-end gap-2 rounded-lg border border-blue-200 bg-blue-50 p-2">
                            <input
                              type="date"
                              className="rounded-lg border border-slate-300 px-2 py-1 text-[11px]"
                              value={rescheduleDate}
                              onChange={(e) => setRescheduleDate(e.target.value)}
                            />
                            <input
                              className="w-28 rounded-lg border border-slate-300 px-2 py-1 text-[11px]"
                              placeholder="10:30 AM"
                              value={rescheduleTime}
                              onChange={(e) => setRescheduleTime(e.target.value)}
                            />
                            <Button
                              type="button"
                              size="sm"
                              onClick={() => void handleReschedule()}
                              disabled={busy || !rescheduleDate || !rescheduleTime.trim()}
                            >
                              Save
                            </Button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
