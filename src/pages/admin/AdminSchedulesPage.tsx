import { CheckCircle2, Plus, Save, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Button } from '../../components/ui/Button';
import { adminApi } from '../../services/adminApi';
import type { Doctor } from '../../types/clinic';

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;

interface SlotEntry {
  day: string;
  time: string;
  available: boolean;
}

export function AdminSchedulesPage() {
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [selectedDoctorId, setSelectedDoctorId] = useState('');
  const [slots, setSlots] = useState<SlotEntry[]>([]);
  const [newDay, setNewDay] = useState<string>('Mon');
  const [newTime, setNewTime] = useState('04:30 PM');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    adminApi
      .getDoctors()
      .then((res) => {
        setDoctors(res.doctors);
        if (res.doctors[0]) {
          setSelectedDoctorId(res.doctors[0].id);
        }
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load doctors.'))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!selectedDoctorId) return;
    adminApi
      .getDoctorSchedule(selectedDoctorId)
      .then((res) => setSlots(res.slots))
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load schedule.'));
  }, [selectedDoctorId]);

  function toggleSlot(day: string, time: string) {
    setSlots((prev) =>
      prev.map((s) => (s.day === day && s.time === time ? { ...s, available: !s.available } : s)),
    );
  }

  function removeSlot(day: string, time: string) {
    setSlots((prev) => prev.filter((s) => !(s.day === day && s.time === time)));
  }

  function addSlot() {
    const trimmed = newTime.trim();
    if (!trimmed) return;
    if (slots.some((s) => s.day === newDay && s.time === trimmed)) return;
    setSlots((prev) => [...prev, { day: newDay, time: trimmed, available: true }]);
  }

  async function handleSave() {
    if (!selectedDoctorId) return;
    setSaving(true);
    setSavedNotice('');
    setError('');
    try {
      await adminApi.updateDoctorSchedule(selectedDoctorId, slots);
      setSavedNotice('Schedule saved and reflected on the public booking page.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save schedule.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#07162c]">
            Schedules &amp; Availability
          </h1>
          <p className="text-sm text-slate-500">
            Toggle available time slots or add new clinic hours per doctor.
          </p>
        </div>

        <Button onClick={handleSave} disabled={saving || !selectedDoctorId} size="sm">
          <Save className="h-4 w-4" />
          {saving ? 'Saving...' : 'Save Schedule'}
        </Button>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {savedNotice && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
          <CheckCircle2 className="h-4 w-4" />
          {savedNotice}
        </div>
      )}

      <div className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="w-full sm:max-w-xs">
          <label htmlFor="sched-doctor" className="block text-xs font-bold uppercase text-slate-500">
            Select Physician
          </label>
          <select
            id="sched-doctor"
            value={selectedDoctorId}
            onChange={(e) => {
              setSavedNotice('');
              setSelectedDoctorId(e.target.value);
            }}
            className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold text-[#07162c]"
          >
            {doctors.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name} ({d.specialty})
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-end gap-2">
          <div>
            <label htmlFor="new-day" className="block text-xs font-semibold text-slate-500">
              Day
            </label>
            <select
              id="new-day"
              value={newDay}
              onChange={(e) => setNewDay(e.target.value)}
              className="mt-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold"
            >
              {DAYS.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="new-time" className="block text-xs font-semibold text-slate-500">
              Time Slot
            </label>
            <input
              id="new-time"
              type="text"
              value={newTime}
              onChange={(e) => setNewTime(e.target.value)}
              placeholder="e.g. 04:30 PM"
              className="mt-1 w-32 rounded-xl border border-slate-300 px-3 py-2 text-xs"
            />
          </div>
          <Button type="button" variant="outline" size="sm" onClick={addSlot}>
            <Plus className="h-3.5 w-3.5" />
            Add Slot
          </Button>
        </div>
      </div>

      {loading ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
          Loading schedules...
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {DAYS.map((day) => {
            const daySlots = slots.filter((s) => s.day === day);
            return (
              <div key={day} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <h2 className="font-display text-base font-bold text-[#07162c]">{day}</h2>
                  <span className="text-xs font-semibold text-slate-500">
                    {daySlots.filter((s) => s.available).length} open
                  </span>
                </div>

                {daySlots.length === 0 ? (
                  <p className="mt-4 text-xs text-slate-400">No slots configured.</p>
                ) : (
                  <div className="mt-4 space-y-2">
                    {daySlots.map((slot) => (
                      <div
                        key={slot.time}
                        className="flex items-center justify-between rounded-xl border border-slate-200 px-3 py-2 text-xs"
                      >
                        <button
                          type="button"
                          onClick={() => toggleSlot(day, slot.time)}
                          className={`font-semibold cursor-pointer ${
                            slot.available ? 'text-blue-700' : 'text-slate-400 line-through'
                          }`}
                        >
                          {slot.time} — {slot.available ? 'Open' : 'Blocked'}
                        </button>
                        <button
                          type="button"
                          onClick={() => removeSlot(day, slot.time)}
                          className="text-slate-400 hover:text-red-600 cursor-pointer"
                          aria-label={`Remove ${slot.time}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
