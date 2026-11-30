import {
  BriefcaseMedical,
  CalendarCheck,
  DollarSign,
  Stethoscope,
  Users,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Badge } from '../../components/ui/Badge';
import { adminApi, type AdminDashboardData } from '../../services/adminApi';

export function AdminDashboardPage() {
  const [data, setData] = useState<AdminDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    adminApi
      .getDashboard()
      .then(setData)
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load dashboard.'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
        Loading clinic dashboard...
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-700">
        {error || 'Unable to load dashboard.'}
      </div>
    );
  }

  const statCards = [
    {
      label: 'Total Appointments',
      value: data.stats.totalAppointments,
      sub: `${data.stats.confirmedAppointments} confirmed`,
      icon: CalendarCheck,
    },
    {
      label: 'Active Doctors',
      value: data.stats.activeDoctors,
      sub: `${data.stats.activeServices} active services`,
      icon: Stethoscope,
    },
    {
      label: 'Registered Patients',
      value: data.stats.totalPatients,
      sub: 'Demo records',
      icon: Users,
    },
    {
      label: 'Estimated Revenue',
      value: `$${data.stats.estimatedRevenue}`,
      sub: 'Non-cancelled visits',
      icon: DollarSign,
    },
  ];

  const totalStatus = Math.max(
    data.charts.statusCounts.Confirmed +
      data.charts.statusCounts.Completed +
      data.charts.statusCounts.Cancelled,
    1,
  );
  const maxSpecCount = Math.max(
    ...data.charts.bySpeciality.map((s) => s.count),
    1,
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#07162c]">
            Clinic Overview Dashboard
          </h1>
          <p className="text-sm text-slate-500">
            Live metrics from the CareNest database.
          </p>
        </div>
        <Link
          to="/admin/appointments"
          className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#123d82] to-[#1f62c2] px-4 py-2 text-xs font-semibold text-white shadow-sm hover:opacity-95"
        >
          <BriefcaseMedical className="h-3.5 w-3.5" />
          Manage Appointments
        </Link>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs"
            >
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  {card.label}
                </p>
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                  <Icon className="h-4.5 w-4.5" />
                </span>
              </div>
              <p className="mt-3 font-display text-3xl font-extrabold text-[#07162c]">
                {card.value}
              </p>
              <p className="mt-1 text-xs text-slate-500">{card.sub}</p>
            </div>
          );
        })}
      </div>

      {/* Charts Row */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Status Distribution Chart */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <h2 className="font-display text-lg font-bold text-[#07162c]">
            Appointments by Status
          </h2>
          <p className="text-xs text-slate-500">Real-time breakdown across all bookings</p>

          <div className="mt-6 space-y-4">
            {(
              [
                {
                  label: 'Confirmed',
                  count: data.charts.statusCounts.Confirmed,
                  barClass: 'bg-blue-600',
                },
                {
                  label: 'Completed',
                  count: data.charts.statusCounts.Completed,
                  barClass: 'bg-emerald-500',
                },
                {
                  label: 'Cancelled',
                  count: data.charts.statusCounts.Cancelled,
                  barClass: 'bg-slate-400',
                },
              ] as const
            ).map((row) => {
              const pct = Math.round((row.count / totalStatus) * 100);
              return (
                <div key={row.label}>
                  <div className="flex justify-between text-xs font-semibold text-slate-700">
                    <span>{row.label}</span>
                    <span>
                      {row.count} ({pct}%)
                    </span>
                  </div>
                  <div className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className={`h-full rounded-full ${row.barClass} transition-all duration-300`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Speciality Distribution Chart */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <h2 className="font-display text-lg font-bold text-[#07162c]">
            Bookings by Speciality
          </h2>
          <p className="text-xs text-slate-500">Department demand distribution</p>

          {data.charts.bySpeciality.length === 0 ? (
            <p className="mt-8 text-sm text-slate-500">No appointment data yet.</p>
          ) : (
            <div className="mt-6 space-y-3.5">
              {data.charts.bySpeciality.map((item) => {
                const pct = Math.round((item.count / maxSpecCount) * 100);
                return (
                  <div key={item.specialty}>
                    <div className="flex justify-between text-xs font-semibold text-slate-700">
                      <span>{item.specialty}</span>
                      <span>{item.count}</span>
                    </div>
                    <div className="mt-1 h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#123d82] to-sky-500"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Recent Appointments Table */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-bold text-[#07162c]">
            Recent Appointments
          </h2>
          <Link to="/admin/appointments" className="text-xs font-semibold text-blue-600 hover:underline">
            View All &rarr;
          </Link>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <th className="py-3 pr-4">Ref</th>
                <th className="py-3 pr-4">Patient</th>
                <th className="py-3 pr-4">Doctor</th>
                <th className="py-3 pr-4">Date &amp; Time</th>
                <th className="py-3 pr-4">Fee</th>
                <th className="py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.recentAppointments.map((appt) => (
                <tr key={appt.id} className="hover:bg-slate-50/70">
                  <td className="py-3 pr-4 font-mono text-xs font-semibold text-[#07162c]">
                    {appt.reference_id}
                  </td>
                  <td className="py-3 pr-4 font-medium text-slate-900">{appt.patient_name}</td>
                  <td className="py-3 pr-4 text-slate-600">
                    {appt.doctor_name}{' '}
                    <span className="text-xs text-slate-400">({appt.specialty})</span>
                  </td>
                  <td className="py-3 pr-4 text-slate-600">
                    {appt.appointment_date} &bull; {appt.time_slot}
                  </td>
                  <td className="py-3 pr-4 font-semibold text-slate-900">${appt.consultation_fee}</td>
                  <td className="py-3">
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
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

