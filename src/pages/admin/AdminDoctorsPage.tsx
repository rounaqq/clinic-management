import { Plus, Search, Trash2, Edit2 } from 'lucide-react';
import { type FormEvent, useEffect, useMemo, useState } from 'react';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { adminApi } from '../../services/adminApi';
import type { Doctor } from '../../types/clinic';
import { formatInr } from '../../utils/currency';

type AdminDoctor = Doctor & { active: boolean };

export function AdminDoctorsPage() {
  const [doctors, setDoctors] = useState<AdminDoctor[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState<AdminDoctor | null>(null);
  const [showAdd, setShowAdd] = useState(false);

  const [formState, setFormState] = useState({
    name: '',
    title: '',
    specialty: 'General Medicine',
    qualifications: '',
    experienceYears: 5,
    consultationFee: 800,
    shortBio: '',
    featured: true,
    active: true,
  });

  async function loadDoctors() {
    try {
      const res = await adminApi.getDoctors();
      setDoctors(res.doctors);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load doctors.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let active = true;
    adminApi
      .getDoctors()
      .then((res) => {
        if (active) setDoctors(res.doctors);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Failed to load doctors.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return doctors.filter(
      (d) =>
        !q ||
        d.name.toLowerCase().includes(q) ||
        d.specialty.toLowerCase().includes(q) ||
        d.qualifications.toLowerCase().includes(q),
    );
  }, [doctors, search]);

  function openAdd() {
    setEditing(null);
    setFormState({
      name: '',
      title: '',
      specialty: 'General Medicine',
      qualifications: '',
      experienceYears: 5,
      consultationFee: 800,
      shortBio: '',
      featured: false,
      active: true,
    });
    setShowAdd(true);
  }

  function openEdit(doc: AdminDoctor) {
    setShowAdd(false);
    setEditing(doc);
    setFormState({
      name: doc.name,
      title: doc.title,
      specialty: doc.specialty,
      qualifications: doc.qualifications,
      experienceYears: doc.experienceYears,
      consultationFee: doc.consultationFee,
      shortBio: doc.shortBio,
      featured: doc.featured,
      active: doc.active,
    });
  }

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    setError('');
    try {
      if (editing) {
        await adminApi.updateDoctor(editing.id, {
          name: formState.name,
          title: formState.title,
          qualifications: formState.qualifications,
          experienceYears: Number(formState.experienceYears),
          consultationFee: Number(formState.consultationFee),
          shortBio: formState.shortBio,
          fullBio: formState.shortBio,
          featured: formState.featured,
          acceptingNewPatients: true,
          active: formState.active,
          serviceIds: editing.serviceIds,
        });
        setEditing(null);
      } else {
        await adminApi.createDoctor({
          name: formState.name,
          title: formState.title,
          specialty: formState.specialty,
          qualifications: formState.qualifications,
          experienceYears: Number(formState.experienceYears),
          consultationFee: Number(formState.consultationFee),
          shortBio: formState.shortBio,
          serviceIds: [],
          featured: formState.featured,
        });
        setShowAdd(false);
      }
      await loadDoctors();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save doctor.');
    }
  }

  async function handleDelete(id: string) {
    try {
      await adminApi.deleteDoctor(id);
      await loadDoctors();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to remove doctor.');
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#07162c]">
            Doctors Management
          </h1>
          <p className="text-sm text-slate-500">
            Add, edit, or update consultation fees for CareNest specialists.
          </p>
        </div>
        <Button onClick={openAdd} size="sm">
          <Plus className="h-4 w-4" />
          Add Doctor
        </Button>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {(showAdd || editing) && (
        <form
          onSubmit={handleSave}
          className="space-y-4 rounded-2xl border border-blue-200 bg-white p-6 shadow-sm"
        >
          <h2 className="font-display text-lg font-bold text-[#07162c]">
            {editing ? `Edit ${editing.name}` : 'Add New Doctor'}
          </h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <input
              required
              placeholder="Doctor Name (e.g. Dr. Priya Nair)"
              value={formState.name}
              onChange={(e) => setFormState({ ...formState, name: e.target.value })}
              className="rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
            />
            <input
              placeholder="Title"
              value={formState.title}
              onChange={(e) => setFormState({ ...formState, title: e.target.value })}
              className="rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
            />
            <input
              required
              disabled={Boolean(editing)}
              placeholder="Speciality"
              value={formState.specialty}
              onChange={(e) => setFormState({ ...formState, specialty: e.target.value })}
              className="rounded-xl border border-slate-300 px-3.5 py-2 text-sm disabled:bg-slate-100"
            />
            <input
              required
              placeholder="Qualifications (e.g. MBBS, MD)"
              value={formState.qualifications}
              onChange={(e) => setFormState({ ...formState, qualifications: e.target.value })}
              className="rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
            />
            <input
              type="number"
              min={0}
              placeholder="Experience (years)"
              value={formState.experienceYears}
              onChange={(e) =>
                setFormState({ ...formState, experienceYears: Number(e.target.value) })
              }
              className="rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
            />
            <input
              type="number"
              min={0}
              placeholder="Consultation Fee (₹)"
              value={formState.consultationFee}
              onChange={(e) =>
                setFormState({ ...formState, consultationFee: Number(e.target.value) })
              }
              className="rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
            />
          </div>
          <textarea
            rows={2}
            placeholder="Short bio..."
            value={formState.shortBio}
            onChange={(e) => setFormState({ ...formState, shortBio: e.target.value })}
            className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
          />
          <div className="flex flex-wrap items-center gap-6 text-xs font-semibold text-slate-700">
            <label className="inline-flex items-center gap-2">
              <input
                type="checkbox"
                checked={formState.featured}
                onChange={(e) => setFormState({ ...formState, featured: e.target.checked })}
              />
              Featured on Homepage
            </label>
            {editing && (
              <label className="inline-flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={formState.active}
                  onChange={(e) => setFormState({ ...formState, active: e.target.checked })}
                />
                Active on Public Website
              </label>
            )}
          </div>
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                setShowAdd(false);
                setEditing(null);
              }}
            >
              Cancel
            </Button>
            <Button type="submit" size="sm">
              Save Doctor
            </Button>
          </div>
        </form>
      )}

      <div className="rounded-2xl border border-slate-200 bg-white p-4">
        <div className="relative max-w-sm">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search doctors..."
            className="w-full rounded-full border border-slate-300 py-2 pl-10 pr-4 text-xs focus:border-blue-600 focus:outline-none"
          />
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
        {loading ? (
          <div className="p-8 text-center text-sm text-slate-500">Loading doctors...</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3.5">Doctor</th>
                  <th className="px-4 py-3.5">Speciality</th>
                  <th className="px-4 py-3.5">Experience</th>
                  <th className="px-4 py-3.5">Fee</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((doc) => (
                  <tr key={doc.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3.5">
                      <p className="font-semibold text-[#07162c]">{doc.name}</p>
                      <p className="text-xs text-slate-500">{doc.qualifications}</p>
                    </td>
                    <td className="px-4 py-3.5">
                      <Badge tone="teal">{doc.specialty}</Badge>
                    </td>
                    <td className="px-4 py-3.5 text-slate-700">{doc.experienceYears} yrs</td>
                    <td className="px-4 py-3.5 font-semibold text-slate-900">
                      {formatInr(doc.consultationFee)}
                    </td>
                    <td className="px-4 py-3.5">
                      <Badge tone={doc.active ? 'emerald' : 'slate'}>
                        {doc.active ? 'Active' : 'Inactive'}
                      </Badge>
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <div className="inline-flex gap-2">
                        <button
                          type="button"
                          onClick={() => openEdit(doc)}
                          className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:border-blue-300 hover:text-blue-700 cursor-pointer"
                          aria-label={`Edit ${doc.name}`}
                        >
                          <Edit2 className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(doc.id)}
                          className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:border-red-300 hover:text-red-700 cursor-pointer"
                          aria-label={`Delete ${doc.name}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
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
