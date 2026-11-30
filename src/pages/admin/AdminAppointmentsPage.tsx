import { CalendarClock, Search } from 'lucide-react';
import { type FormEvent, useCallback, useEffect, useState } from 'react';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { adminApi, type AdminAppointmentRow } from '../../services/adminApi';

const STATUS_TABS = ['All', 'Confirmed', 'Completed', 'Cancelled'] as const;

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
                      <p className="font-semibold">{appt.appointment_date}</p>
                      <p>{appt.time_slot}</p>
                      {appt.visit_reason && (
                        <p className="mt-0.5 max-w-[180px] truncate text-[11px] text-slate-400" title={appt.visit_reason}>
                          {appt.visit_reason}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-xs font-bold text-[#07162c]">
                      ${appt.consultation_fee}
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
    </div>
  );
}
