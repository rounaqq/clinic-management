import { Search } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Badge } from '../../components/ui/Badge';
import { adminApi, type AdminPatientRow } from '../../services/adminApi';
import { formatDateDdMmYyyy } from '../../utils/date';

export function AdminPatientsPage() {
  const [patients, setPatients] = useState<AdminPatientRow[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    adminApi
      .getPatients(search)
      .then((res) => {
        if (active) {
          setPatients(res.patients);
          setError('');
        }
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : 'Failed to load patients.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [search]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-[#07162c]">
          Patients Directory (Demo)
        </h1>
        <p className="text-sm text-slate-500">
          View registered demo patients, visit counts, and latest appointment dates.
        </p>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-4">
        <div className="relative max-w-sm">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search patient name, email, phone..."
            className="w-full rounded-full border border-slate-300 py-2 pl-10 pr-4 text-xs focus:border-blue-600 focus:outline-none"
          />
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
        {loading ? (
          <div className="p-8 text-center text-sm text-slate-500">Loading patients...</div>
        ) : patients.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">No patients found.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3.5">Patient</th>
                  <th className="px-4 py-3.5">Contact</th>
                  <th className="px-4 py-3.5">Date of Birth</th>
                  <th className="px-4 py-3.5">Type</th>
                  <th className="px-4 py-3.5">Visits</th>
                  <th className="px-4 py-3.5">Last Appointment</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {patients.map((pt) => (
                  <tr key={pt.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3.5 font-semibold text-[#07162c]">{pt.full_name}</td>
                    <td className="px-4 py-3.5 text-xs text-slate-600">
                      <p>{pt.email}</p>
                      <p>{pt.phone}</p>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-600">{pt.date_of_birth}</td>
                    <td className="px-4 py-3.5">
                      <Badge tone={pt.is_new_patient ? 'teal' : 'slate'}>
                        {pt.is_new_patient ? 'New' : 'Returning'}
                      </Badge>
                    </td>
                    <td className="px-4 py-3.5 font-semibold text-slate-900">
                      {pt.appointment_count}
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-600">
                      {formatDateDdMmYyyy(pt.last_visit_date)}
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
