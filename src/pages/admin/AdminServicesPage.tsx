import { Edit2, Plus, Search, Trash2 } from 'lucide-react';
import { type FormEvent, useEffect, useMemo, useState } from 'react';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { adminApi } from '../../services/adminApi';
import type { Service } from '../../types/clinic';
import { formatInr } from '../../utils/currency';

export function AdminServicesPage() {
  const [services, setServices] = useState<Service[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState<Service | null>(null);
  const [showAdd, setShowAdd] = useState(false);

  const [formState, setFormState] = useState({
    name: '',
    category: 'General Medicine',
    shortDescription: '',
    fullDescription: '',
    durationMinutes: 30,
    price: 600,
    iconName: 'Stethoscope',
  });

  async function loadServices() {
    try {
      const res = await adminApi.getServices();
      setServices(res.services);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load services.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let active = true;
    adminApi
      .getServices()
      .then((res) => {
        if (active) setServices(res.services);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Failed to load services.');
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
    return services.filter(
      (s) =>
        !q ||
        s.name.toLowerCase().includes(q) ||
        s.category.toLowerCase().includes(q),
    );
  }, [services, search]);

  function openAdd() {
    setEditing(null);
    setFormState({
      name: '',
      category: 'General Medicine',
      shortDescription: '',
      fullDescription: '',
      durationMinutes: 30,
      price: 600,
      iconName: 'Stethoscope',
    });
    setShowAdd(true);
  }

  function openEdit(srv: Service) {
    setShowAdd(false);
    setEditing(srv);
    setFormState({
      name: srv.name,
      category: srv.category,
      shortDescription: srv.shortDescription,
      fullDescription: srv.fullDescription,
      durationMinutes: srv.durationMinutes,
      price: srv.price,
      iconName: srv.iconName,
    });
  }

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    setError('');
    try {
      if (editing) {
        await adminApi.updateService(editing.id, {
          name: formState.name,
          shortDescription: formState.shortDescription,
          fullDescription: formState.fullDescription,
          durationMinutes: Number(formState.durationMinutes),
          price: Number(formState.price),
          iconName: formState.iconName,
          highlights: editing.highlights,
        });
        setEditing(null);
      } else {
        await adminApi.createService({
          name: formState.name,
          category: formState.category,
          shortDescription: formState.shortDescription,
          fullDescription: formState.fullDescription || formState.shortDescription,
          durationMinutes: Number(formState.durationMinutes),
          price: Number(formState.price),
          iconName: formState.iconName,
        });
        setShowAdd(false);
      }
      await loadServices();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save service.');
    }
  }

  async function handleDelete(id: string) {
    try {
      await adminApi.deleteService(id);
      await loadServices();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete service.');
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#07162c]">
            Services &amp; Specialities
          </h1>
          <p className="text-sm text-slate-500">
            Manage outpatient services, consultation fees, and durations.
          </p>
        </div>
        <Button onClick={openAdd} size="sm">
          <Plus className="h-4 w-4" />
          Add Service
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
            {editing ? `Edit ${editing.name}` : 'Add New Service'}
          </h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <input
              required
              placeholder="Service Name"
              value={formState.name}
              onChange={(e) => setFormState({ ...formState, name: e.target.value })}
              className="rounded-xl border border-slate-300 px-3.5 py-2 text-sm sm:col-span-2"
            />
            <input
              required
              disabled={Boolean(editing)}
              placeholder="Speciality Category"
              value={formState.category}
              onChange={(e) => setFormState({ ...formState, category: e.target.value })}
              className="rounded-xl border border-slate-300 px-3.5 py-2 text-sm disabled:bg-slate-100"
            />
            <select
              value={formState.iconName}
              onChange={(e) => setFormState({ ...formState, iconName: e.target.value })}
              className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm"
            >
              <option value="Stethoscope">Stethoscope</option>
              <option value="Sparkles">Sparkles</option>
              <option value="HeartPulse">HeartPulse</option>
              <option value="Bone">Bone</option>
              <option value="Activity">Activity</option>
              <option value="Smile">Smile</option>
            </select>
            <input
              type="number"
              min={5}
              placeholder="Duration (min)"
              value={formState.durationMinutes}
              onChange={(e) =>
                setFormState({ ...formState, durationMinutes: Number(e.target.value) })
              }
              className="rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
            />
            <input
              type="number"
              min={0}
              placeholder="Fee (₹)"
              value={formState.price}
              onChange={(e) => setFormState({ ...formState, price: Number(e.target.value) })}
              className="rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
            />
          </div>
          <input
            required
            placeholder="Short description..."
            value={formState.shortDescription}
            onChange={(e) => setFormState({ ...formState, shortDescription: e.target.value })}
            className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
          />
          <textarea
            rows={2}
            placeholder="Full description..."
            value={formState.fullDescription}
            onChange={(e) => setFormState({ ...formState, fullDescription: e.target.value })}
            className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
          />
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
              Save Service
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
            placeholder="Search services..."
            className="w-full rounded-full border border-slate-300 py-2 pl-10 pr-4 text-xs focus:border-blue-600 focus:outline-none"
          />
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
        {loading ? (
          <div className="p-8 text-center text-sm text-slate-500">Loading services...</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3.5">Service</th>
                  <th className="px-4 py-3.5">Speciality</th>
                  <th className="px-4 py-3.5">Duration</th>
                  <th className="px-4 py-3.5">Fee</th>
                  <th className="px-4 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((srv) => (
                  <tr key={srv.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3.5">
                      <p className="font-semibold text-[#07162c]">{srv.name}</p>
                      <p className="text-xs text-slate-500">{srv.shortDescription}</p>
                    </td>
                    <td className="px-4 py-3.5">
                      <Badge tone="teal">{srv.category}</Badge>
                    </td>
                    <td className="px-4 py-3.5 text-slate-700">{srv.durationMinutes} min</td>
                    <td className="px-4 py-3.5 font-semibold text-slate-900">{formatInr(srv.price)}</td>
                    <td className="px-4 py-3.5 text-right">
                      <div className="inline-flex gap-2">
                        <button
                          type="button"
                          onClick={() => openEdit(srv)}
                          className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:border-blue-300 hover:text-blue-700 cursor-pointer"
                          aria-label={`Edit ${srv.name}`}
                        >
                          <Edit2 className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(srv.id)}
                          className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:border-red-300 hover:text-red-700 cursor-pointer"
                          aria-label={`Delete ${srv.name}`}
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
