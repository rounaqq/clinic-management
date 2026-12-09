import { CalendarClock, Loader2, Printer, Receipt, Search, X } from 'lucide-react';
import { type FormEvent, type ReactNode, useCallback, useEffect, useState } from 'react';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import {
  adminApi,
  type AdminAppointmentPayment,
  type AdminAppointmentRow,
  type PaymentStatus,
} from '../../services/adminApi';
import { formatInr } from '../../utils/currency';
import { formatDateDdMmYyyy, formatDateTimeDdMmYyyy } from '../../utils/date';

const STATUS_TABS = ['All', 'Confirmed', 'Completed', 'Cancelled'] as const;

const PAYMENT_STATUS_CLASSES: Record<PaymentStatus, string> = {
  Paid: 'border-emerald-200 bg-emerald-50 text-emerald-700',
  Pending: 'border-amber-200 bg-amber-50 text-amber-700',
  Failed: 'border-red-200 bg-red-50 text-red-700',
  Refunded: 'border-slate-300 bg-slate-100 text-slate-700',
};

function paymentMethodLabel(method: string | null | undefined): string {
  if (!method) return '—';
  switch (method.toLowerCase()) {
    case 'upi':
      return 'UPI';
    case 'card':
      return 'Debit / Credit Card';
    case 'netbanking':
      return 'Net Banking';
    case 'wallet':
      return 'Wallet';
    case 'simulated':
      return 'Simulated (Test Mode)';
    default:
      return method;
  }
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function openReceiptWindow(data: AdminAppointmentPayment): void {
  const { appointment, payment } = data;
  const rows: Array<[string, string]> = [
    ['Reference ID', appointment.reference_id],
    ['Patient', appointment.patient_name],
    ['Email', appointment.patient_email],
    ['Phone', appointment.patient_phone],
    ['Doctor', `${appointment.doctor_name} (${appointment.specialty})`],
    ['Service', appointment.service_name ?? '—'],
    ['Appointment', `${formatDateDdMmYyyy(appointment.appointment_date)} at ${appointment.time_slot}`],
    ['Amount Paid', payment ? formatInr(payment.amount) : '—'],
    ['Currency', payment?.currency ?? 'INR'],
    ['Payment Status', payment?.status ?? '—'],
    ['Payment Method', paymentMethodLabel(payment?.method)],
    ['Razorpay Order ID', payment?.orderId ?? '—'],
    ['Razorpay Payment ID', payment?.paymentId ?? '—'],
    [
      'Transaction Date',
      payment?.transactionDate ? formatDateTimeDdMmYyyy(payment.transactionDate) : '—',
    ],
  ];
  const rowsHtml = rows
    .map(
      ([label, value]) =>
        `<tr><td class="label">${escapeHtml(label)}</td><td class="value">${escapeHtml(value)}</td></tr>`,
    )
    .join('');

  const win = window.open('', '_blank', 'width=820,height=920');
  if (!win) return;
  win.document.write(`<!doctype html>
<html>
  <head>
    <meta charset="utf-8" />
    <title>CareNest Payment Receipt — ${escapeHtml(appointment.reference_id)}</title>
    <style>
      * { box-sizing: border-box; }
      body { font-family: 'Segoe UI', Arial, sans-serif; color: #0f172a; margin: 0; padding: 40px; }
      .header { border-bottom: 2px solid #07162c; padding-bottom: 16px; margin-bottom: 24px; }
      .brand { font-size: 22px; font-weight: 800; color: #07162c; letter-spacing: -0.02em; }
      .sub { font-size: 12px; color: #64748b; margin-top: 4px; }
      h1 { font-size: 16px; color: #07162c; margin: 24px 0 12px; }
      table { width: 100%; border-collapse: collapse; }
      td { padding: 9px 0; border-bottom: 1px solid #e2e8f0; font-size: 13px; vertical-align: top; }
      td.label { color: #64748b; width: 42%; }
      td.value { font-weight: 600; text-align: right; }
      .total { margin-top: 16px; display: flex; justify-content: space-between; padding: 14px 16px; background: #f1f5f9; border-radius: 10px; font-size: 15px; font-weight: 700; color: #07162c; }
      .note { margin-top: 28px; font-size: 11px; color: #94a3b8; line-height: 1.5; }
    </style>
  </head>
  <body>
    <div class="header">
      <div class="brand">CareNest Clinic</div>
      <div class="sub">Boulevard Road, Srinagar, Jammu &amp; Kashmir, India (Demo)</div>
      <div class="sub">Payment Receipt</div>
    </div>
    <h1>Transaction Details</h1>
    <table>${rowsHtml}</table>
    <div class="total"><span>Total Paid</span><span>${escapeHtml(
      payment ? formatInr(payment.amount) : '—',
    )}</span></div>
    <p class="note">
      This is a computer-generated receipt for a demo booking. Payments are processed by Razorpay;
      CareNest does not store card details. No patient health information is shared with the payment
      gateway.
    </p>
  </body>
</html>`);
  win.document.close();
  win.focus();
  win.print();
}

function DetailRow({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="flex justify-between gap-4 border-b border-slate-100 py-2.5 last:border-b-0">
      <span className="shrink-0 text-slate-500">{label}</span>
      <span className="text-right font-semibold text-slate-900">{value}</span>
    </div>
  );
}

export function AdminAppointmentsPage() {
  const [appointments, setAppointments] = useState<AdminAppointmentRow[]>([]);
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [rescheduling, setRescheduling] = useState<AdminAppointmentRow | null>(null);
  const [rescheduleDate, setRescheduleDate] = useState('');
  const [rescheduleSlot, setRescheduleSlot] = useState('');
  const [receiptOpen, setReceiptOpen] = useState(false);
  const [receiptData, setReceiptData] = useState<AdminAppointmentPayment | null>(null);
  const [receiptLoading, setReceiptLoading] = useState(false);
  const [receiptError, setReceiptError] = useState('');

  const loadAppointments = useCallback(async () => {
    try {
      const res = await adminApi.getAppointments(statusFilter, search);
      setAppointments(res.appointments);
      setError('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load appointments.');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, search]);

  useEffect(() => {
    let active = true;
    adminApi
      .getAppointments(statusFilter, search)
      .then((res) => {
        if (active) {
          setAppointments(res.appointments);
          setError('');
        }
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : 'Failed to load appointments.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [statusFilter, search]);

  async function handleStatusChange(id: string, status: 'Confirmed' | 'Completed' | 'Cancelled') {
    setUpdatingId(id);
    try {
      await adminApi.updateAppointmentStatus(id, status);
      await loadAppointments();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update status.');
    } finally {
      setUpdatingId(null);
    }
  }

  function openReschedule(appt: AdminAppointmentRow) {
    setError('');
    setRescheduling(appt);
    setRescheduleDate(appt.appointment_date);
    setRescheduleSlot(appt.time_slot);
  }

  async function handleRescheduleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!rescheduling) return;
    setUpdatingId(rescheduling.id);
    setError('');
    try {
      await adminApi.rescheduleAppointment(rescheduling.id, rescheduleDate, rescheduleSlot);
      setRescheduling(null);
      await loadAppointments();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to reschedule appointment.');
    } finally {
      setUpdatingId(null);
    }
  }

  async function openReceipt(appt: AdminAppointmentRow) {
    setReceiptOpen(true);
    setReceiptLoading(true);
    setReceiptError('');
    setReceiptData(null);
    try {
      const data = await adminApi.getAppointmentPayment(appt.id);
      setReceiptData(data);
    } catch (err) {
      setReceiptError(err instanceof Error ? err.message : 'Failed to load transaction details.');
    } finally {
      setReceiptLoading(false);
    }
  }

  function closeReceipt() {
    setReceiptOpen(false);
    setReceiptData(null);
    setReceiptError('');
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-[#07162c]">
          Appointments Management
        </h1>
        <p className="text-sm text-slate-500">
          Review, search, and update appointments booked through CareNest.
        </p>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-2">
          {STATUS_TABS.map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setStatusFilter(tab)}
              className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                statusFilter === tab
                  ? 'bg-[#07162c] text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search ref, patient, doctor..."
            className="w-full rounded-full border border-slate-300 py-2 pl-10 pr-4 text-xs focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
          />
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {rescheduling && (
        <form
          onSubmit={handleRescheduleSubmit}
          className="space-y-4 rounded-2xl border border-blue-200 bg-white p-5 shadow-sm"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-bold text-[#07162c]">
              Reschedule {rescheduling.reference_id} ({rescheduling.patient_name})
            </h2>
            <span className="text-xs text-slate-500">{rescheduling.doctor_name}</span>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-600">New Date</label>
              <input
                type="date"
                required
                value={rescheduleDate}
                onChange={(e) => setRescheduleDate(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600">
                New Time Slot (e.g. 10:30 AM)
              </label>
              <input
                type="text"
                required
                value={rescheduleSlot}
                onChange={(e) => setRescheduleSlot(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" size="sm" onClick={() => setRescheduling(null)}>
              Cancel
            </Button>
            <Button type="submit" size="sm" disabled={updatingId === rescheduling.id}>
              Save New Time
            </Button>
          </div>
        </form>
      )}

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
        {loading ? (
          <div className="p-8 text-center text-sm text-slate-500">Loading appointments...</div>
        ) : appointments.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            No appointments match your current filters.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3.5">Reference</th>
                  <th className="px-4 py-3.5">Patient</th>
                  <th className="px-4 py-3.5">Doctor &amp; Speciality</th>
                  <th className="px-4 py-3.5">Date &amp; Time</th>
                  <th className="px-4 py-3.5">Fee</th>
                  <th className="px-4 py-3.5">Payment</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {appointments.map((appt) => (
                  <tr key={appt.id} className="hover:bg-slate-50/60">
                    <td className="px-4 py-3.5 font-mono text-xs font-bold text-[#07162c]">
                      {appt.reference_id}
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="font-semibold text-slate-900">{appt.patient_name}</p>
                      <p className="text-xs text-slate-500">
                        {appt.patient_email} &bull; {appt.is_new_patient ? 'New' : 'Returning'}
                      </p>
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="font-medium text-slate-900">{appt.doctor_name}</p>
                      <p className="text-xs text-blue-600">{appt.specialty}</p>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-700">
                      <p className="font-semibold">{formatDateDdMmYyyy(appt.appointment_date)}</p>
                      <p>{appt.time_slot}</p>
                      {appt.visit_reason && (
                        <p className="mt-0.5 max-w-[180px] truncate text-[11px] text-slate-400" title={appt.visit_reason}>
                          {appt.visit_reason}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-xs font-bold text-[#07162c]">
                      {formatInr(appt.consultation_fee)}
                    </td>
                    <td className="px-4 py-3.5">
                      {appt.payment_status ? (
                        <button
                          type="button"
                          onClick={() => openReceipt(appt)}
                          title="View transaction details"
                          className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-semibold cursor-pointer ${
                            PAYMENT_STATUS_CLASSES[appt.payment_status]
                          }`}
                        >
                          <Receipt className="h-3 w-3" />
                          {appt.payment_status}
                        </button>
                      ) : (
                        <span className="text-xs text-slate-400">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3.5">
                      <Badge
                        tone={
                          appt.status === 'Confirmed'
                            ? 'teal'
                            : appt.status === 'Completed'
                              ? 'emerald'
                              : 'slate'
                        }
                      >
                        {appt.status}
                      </Badge>
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <div className="inline-flex flex-wrap justify-end gap-1.5">
                        {appt.status !== 'Cancelled' && (
                          <button
                            type="button"
                            disabled={updatingId === appt.id}
                            onClick={() => openReschedule(appt)}
                            className="inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700 hover:bg-blue-100 cursor-pointer"
                          >
                            <CalendarClock className="h-3 w-3" />
                            Reschedule
                          </button>
                        )}
                        {appt.status !== 'Completed' && (
                          <button
                            type="button"
                            disabled={updatingId === appt.id}
                            onClick={() => handleStatusChange(appt.id, 'Completed')}
                            className="rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 hover:bg-emerald-100 cursor-pointer"
                          >
                            Complete
                          </button>
                        )}
                        {appt.status !== 'Cancelled' && (
                          <button
                            type="button"
                            disabled={updatingId === appt.id}
                            onClick={() => handleStatusChange(appt.id, 'Cancelled')}
                            className="rounded-lg border border-red-200 bg-red-50 px-2.5 py-1 text-xs font-semibold text-red-700 hover:bg-red-100 cursor-pointer"
                          >
                            Cancel
                          </button>
                        )}
                        {appt.status === 'Cancelled' && (
                          <button
                            type="button"
                            disabled={updatingId === appt.id}
                            onClick={() => handleStatusChange(appt.id, 'Confirmed')}
                            className="rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700 hover:bg-blue-100 cursor-pointer"
                          >
                            Restore
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {receiptOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          role="dialog"
          aria-modal="true"
          onClick={closeReceipt}
        >
          <div
            className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <h2 className="inline-flex items-center gap-2 font-display text-base font-bold text-[#07162c]">
                <Receipt className="h-4 w-4" /> Payment Details
              </h2>
              <button
                type="button"
                onClick={closeReceipt}
                aria-label="Close"
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="px-5 py-4">
              {receiptLoading ? (
                <div className="flex items-center justify-center gap-2 py-10 text-sm text-slate-500">
                  <Loader2 className="h-4 w-4 animate-spin" /> Loading transaction details...
                </div>
              ) : receiptError ? (
                <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                  {receiptError}
                </div>
              ) : receiptData ? (
                <div>
                  <div className="mb-3 flex items-center justify-between rounded-xl bg-slate-50 px-4 py-3">
                    <div>
                      <p className="text-xs text-slate-500">Amount</p>
                      <p className="font-display text-lg font-extrabold text-[#07162c]">
                        {receiptData.payment ? formatInr(receiptData.payment.amount) : '—'}{' '}
                        <span className="text-xs font-medium text-slate-500">
                          {receiptData.payment?.currency ?? 'INR'}
                        </span>
                      </p>
                    </div>
                    {receiptData.payment && (
                      <span
                        className={`inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs font-semibold ${
                          PAYMENT_STATUS_CLASSES[receiptData.payment.status]
                        }`}
                      >
                        {receiptData.payment.status}
                      </span>
                    )}
                  </div>

                  <div className="text-sm">
                    <DetailRow label="Reference ID" value={receiptData.appointment.reference_id} />
                    <DetailRow label="Patient" value={receiptData.appointment.patient_name} />
                    <DetailRow label="Email" value={receiptData.appointment.patient_email} />
                    <DetailRow label="Phone" value={receiptData.appointment.patient_phone} />
                    <DetailRow
                      label="Doctor"
                      value={`${receiptData.appointment.doctor_name} (${receiptData.appointment.specialty})`}
                    />
                    <DetailRow
                      label="Appointment"
                      value={`${formatDateDdMmYyyy(receiptData.appointment.appointment_date)} at ${receiptData.appointment.time_slot}`}
                    />
                    {receiptData.payment ? (
                      <>
                        <DetailRow
                          label="Payment Method"
                          value={paymentMethodLabel(receiptData.payment.method)}
                        />
                        <DetailRow
                          label="Razorpay Order ID"
                          value={
                            <span className="break-all font-mono text-xs">
                              {receiptData.payment.orderId}
                            </span>
                          }
                        />
                        <DetailRow
                          label="Razorpay Payment ID"
                          value={
                            <span className="break-all font-mono text-xs">
                              {receiptData.payment.paymentId ?? '—'}
                            </span>
                          }
                        />
                        <DetailRow
                          label="Transaction Date"
                          value={
                            receiptData.payment.transactionDate
                              ? formatDateTimeDdMmYyyy(receiptData.payment.transactionDate)
                              : '—'
                          }
                        />
                        {receiptData.payment.errorReason && (
                          <DetailRow
                            label="Failure Reason"
                            value={
                              <span className="text-xs text-red-600">
                                {receiptData.payment.errorReason}
                              </span>
                            }
                          />
                        )}
                      </>
                    ) : (
                      <DetailRow
                        label="Payment"
                        value={<span className="text-xs text-slate-500">No payment recorded</span>}
                      />
                    )}
                  </div>
                </div>
              ) : null}
            </div>

            {receiptData && !receiptLoading && !receiptError && (
              <div className="flex items-center justify-end gap-2 border-t border-slate-200 px-5 py-4">
                <Button variant="outline" size="sm" onClick={closeReceipt}>
                  Close
                </Button>
                <Button size="sm" onClick={() => openReceiptWindow(receiptData)}>
                  <Printer className="h-4 w-4" /> Print Receipt
                </Button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
