import {
  CalendarClock,
  CalendarDays,
  CheckCircle2,
  Clock,
  Globe,
  RefreshCw,
  Stethoscope,
  UserPlus,
  Users,
  XCircle,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '../../components/ui/Button';
import {
  adminApi,
  type FollowUpStatus,
  type ReceptionAppointment,
  type ReceptionDashboardData,
  type ReceptionFollowUp,
} from '../../services/adminApi';
import { formatInr } from '../../utils/currency';
import { formatDateDdMmYyyy } from '../../utils/date';

const QUEUE_TONE: Record<string, string> = {
  'Not-arrived': 'border-slate-200 bg-slate-100 text-slate-600',
  Waiting: 'border-amber-200 bg-amber-50 text-amber-700',
  'In-consultation': 'border-blue-200 bg-blue-50 text-blue-700',
  Done: 'border-emerald-200 bg-emerald-50 text-emerald-700',
};

const FOLLOWUP_STATUS_OPTIONS: FollowUpStatus[] = [
  'Pending',
  'Contacted',
  'Visit Scheduled',
  'Completed',
  'Cancelled',
];

function FollowUpList({
  title,
  items,
  accent,
  emptyText,
  loading,
  busyId,
  onStatus,
  onBook,
}: {
  title: string;
  items: ReceptionFollowUp[];
  accent: string;
  emptyText: string;
  loading: boolean;
  busyId: string;
  onStatus: (id: string, status: FollowUpStatus) => void;
  onBook: (f: ReceptionFollowUp) => void;
}) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white">
      <div className="flex items-center justify-between gap-2 border-b border-slate-200 px-4 py-3">
        <div className="flex items-center gap-2">
          <CalendarClock className="h-4 w-4 text-[#1d4ed8]" />
          <h2 className="font-display text-sm font-bold text-[#07162c]">{title}</h2>
        </div>
        <span className={`inline-flex rounded-full border px-2 py-0.5 text-[11px] font-semibold ${accent}`}>
          {items.length}
        </span>
      </div>
      {loading && items.length === 0 ? (
        <p className="px-4 py-6 text-center text-sm text-slate-400">Loading…</p>
      ) : items.length === 0 ? (
        <p className="px-4 py-6 text-center text-sm text-slate-400">{emptyText}</p>
      ) : (
        <ul className="divide-y divide-slate-100">
          {items.map((f) => (
            <li key={f.id} className="flex flex-wrap items-start justify-between gap-3 px-4 py-3">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-[#07162c]">{f.patientName}</p>
                <p className="text-[11px] text-slate-500">{f.patientPhone}</p>
                <p className="mt-0.5 text-[11px] text-slate-400">
                  Next {formatDateDdMmYyyy(f.nextVisitDate)}
                  {f.previousVisitDate ? ` · Previous ${formatDateDdMmYyyy(f.previousVisitDate)}` : ''}
                </p>
                {f.notes && <p className="mt-1 text-xs text-slate-600">{f.notes}</p>}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <select
                  className="rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs font-semibold text-[#07162c] outline-none focus:border-[#1d4ed8]"
                  value={f.status}
                  onChange={(e) => onStatus(f.id, e.target.value as FollowUpStatus)}
                  disabled={busyId === f.id}
                >
                  {FOLLOWUP_STATUS_OPTIONS.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
                <Button type="button" onClick={() => onBook(f)}>
                  Book
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function QueueBadge({ status }: { status: string }) {
  return (
    <span
      className={`inline-flex rounded-full border px-2 py-0.5 text-[11px] font-semibold ${
        QUEUE_TONE[status] ?? QUEUE_TONE['Not-arrived']
      }`}
    >
      {status}
    </span>
  );
}

function AppointmentTable({ rows, emptyText }: { rows: ReceptionAppointment[]; emptyText: string }) {
  if (rows.length === 0) {
    return <p className="px-4 py-6 text-center text-sm text-slate-400">{emptyText}</p>;
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[640px] text-left text-sm">
        <thead>
          <tr className="border-b border-slate-200 text-[11px] uppercase tracking-wide text-slate-400">
            <th className="px-4 py-2 font-semibold">Time</th>
            <th className="px-4 py-2 font-semibold">Patient</th>
            <th className="px-4 py-2 font-semibold">Doctor</th>
            <th className="px-4 py-2 font-semibold">Source</th>
            <th className="px-4 py-2 font-semibold">Queue</th>
            <th className="px-4 py-2 font-semibold">Fee</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((a) => (
            <tr key={a.id} className="border-b border-slate-100 last:border-0">
              <td className="px-4 py-2.5">
                <span className="font-semibold text-[#07162c]">{a.time_slot}</span>
                <span className="block text-[11px] text-slate-400">
                  {formatDateDdMmYyyy(a.appointment_date)}
                </span>
              </td>
              <td className="px-4 py-2.5">
                <span className="font-medium text-[#07162c]">{a.patient_name}</span>
                <span className="block text-[11px] text-slate-400">{a.patient_phone}</span>
              </td>
              <td className="px-4 py-2.5">
                <span className="text-slate-700">{a.doctor_name}</span>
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
                <QueueBadge status={a.queue_status} />
              </td>
              <td className="px-4 py-2.5 text-slate-700">{formatInr(a.consultation_fee)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function ReceptionDashboardPage() {
  const navigate = useNavigate();
  const [data, setData] = useState<ReceptionDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyFollowUp, setBusyFollowUp] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setData(await adminApi.getReceptionDashboard());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load the front-desk dashboard.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function handleFollowUpStatus(id: string, status: FollowUpStatus) {
    setBusyFollowUp(id);
    setError('');
    try {
      await adminApi.updateReceptionFollowUp(id, { status });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update the follow-up.');
    } finally {
      setBusyFollowUp('');
    }
  }

  function handleBookFollowUp(f: ReceptionFollowUp) {
    navigate(`/reception/walk-in?patientId=${f.patientId}&followupId=${f.id}`);
  }

  const stats = data?.stats;
  const cards = [
    {
      label: "Today's Appointments",
      value: stats?.todayTotal ?? 0,
      icon: CalendarDays,
      tone: 'bg-blue-50 text-[#1d4ed8]',
    },
    { label: 'Online Bookings', value: stats?.onlineToday ?? 0, icon: Globe, tone: 'bg-sky-50 text-sky-600' },
    { label: 'Walk-ins', value: stats?.walkInToday ?? 0, icon: Users, tone: 'bg-violet-50 text-violet-600' },
    { label: 'Waiting', value: stats?.waiting ?? 0, icon: Clock, tone: 'bg-amber-50 text-amber-600' },
    {
      label: 'In Consultation',
      value: stats?.inConsultation ?? 0,
      icon: Stethoscope,
      tone: 'bg-teal-50 text-teal-600',
    },
    {
      label: 'Completed',
      value: stats?.completedToday ?? 0,
      icon: CheckCircle2,
      tone: 'bg-emerald-50 text-emerald-600',
    },
    { label: 'Cancelled', value: stats?.cancelledToday ?? 0, icon: XCircle, tone: 'bg-rose-50 text-rose-600' },
    {
      label: 'New Patients',
      value: stats?.newPatientsToday ?? 0,
      icon: UserPlus,
      tone: 'bg-indigo-50 text-indigo-600',
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-xl font-bold text-[#07162c]">Front Desk Dashboard</h1>
          <p className="text-sm text-slate-500">
            {data ? `Live view for ${formatDateDdMmYyyy(data.date)}` : 'Live view of today’s front desk'}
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

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
          {error}
        </div>
      )}

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.label} className="rounded-xl border border-slate-200 bg-white p-4">
              <div className={`mb-3 inline-flex h-9 w-9 items-center justify-center rounded-lg ${card.tone}`}>
                <Icon className="h-5 w-5" />
              </div>
              <p className="font-display text-2xl font-bold text-[#07162c]">{card.value}</p>
              <p className="text-xs font-medium text-slate-500">{card.label}</p>
            </div>
          );
        })}
      </div>

      <section className="rounded-xl border border-slate-200 bg-white">
        <div className="flex items-center gap-2 border-b border-slate-200 px-4 py-3">
          <CalendarDays className="h-4 w-4 text-[#1d4ed8]" />
          <h2 className="font-display text-sm font-bold text-[#07162c]">Today’s Schedule</h2>
        </div>
        <AppointmentTable
          rows={data?.todayAppointments ?? []}
          emptyText={loading ? 'Loading…' : 'No appointments booked for today yet.'}
        />
      </section>

      <section className="rounded-xl border border-slate-200 bg-white">
        <div className="flex items-center gap-2 border-b border-slate-200 px-4 py-3">
          <CalendarClock className="h-4 w-4 text-[#1d4ed8]" />
          <h2 className="font-display text-sm font-bold text-[#07162c]">Upcoming Appointments</h2>
        </div>
        <AppointmentTable
          rows={data?.upcoming ?? []}
          emptyText={loading ? 'Loading…' : 'No upcoming appointments.'}
        />
      </section>

      {/* Follow-ups / visit reminders */}
      <div className="space-y-3">
        <div className="flex items-center gap-2">
          <h2 className="font-display text-base font-bold text-[#07162c]">Follow-ups</h2>
          <span className="rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-semibold text-slate-500">
            Visit reminders
          </span>
        </div>
        <FollowUpList
          title="Overdue Follow-ups"
          items={data?.followUps.overdue ?? []}
          accent="border-rose-200 bg-rose-50 text-rose-700"
          emptyText="No overdue follow-ups."
          loading={loading}
          busyId={busyFollowUp}
          onStatus={(id, status) => void handleFollowUpStatus(id, status)}
          onBook={handleBookFollowUp}
        />
        <FollowUpList
          title="Today’s Follow-ups"
          items={data?.followUps.today ?? []}
          accent="border-amber-200 bg-amber-50 text-amber-700"
          emptyText="No follow-ups scheduled for today."
          loading={loading}
          busyId={busyFollowUp}
          onStatus={(id, status) => void handleFollowUpStatus(id, status)}
          onBook={handleBookFollowUp}
        />
        <FollowUpList
          title="Upcoming Follow-ups"
          items={data?.followUps.upcoming ?? []}
          accent="border-sky-200 bg-sky-50 text-sky-700"
          emptyText="No upcoming follow-ups."
          loading={loading}
          busyId={busyFollowUp}
          onStatus={(id, status) => void handleFollowUpStatus(id, status)}
          onBook={handleBookFollowUp}
        />
      </div>
    </div>
  );
}
