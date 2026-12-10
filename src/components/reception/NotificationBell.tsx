import { Bell, CalendarClock, CheckCheck, Globe } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { adminApi, type ReceptionNotification } from '../../services/adminApi';
import { formatDateDdMmYyyy } from '../../utils/date';

const POLL_INTERVAL_MS = 12_000;

/**
 * Database-backed notification bell for the front desk. Polls the API every
 * 12 seconds (Vercel-friendly; no long-lived connections) and surfaces unread
 * online-booking alerts. Marking a notification as read persists server-side.
 */
export function NotificationBell() {
  const [open, setOpen] = useState(false);
  const [unread, setUnread] = useState(0);
  const [items, setItems] = useState<ReceptionNotification[]>([]);
  const [loading, setLoading] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const load = useCallback(async () => {
    try {
      const res = await adminApi.getReceptionNotifications();
      setUnread(res.unread);
      setItems(res.notifications);
    } catch {
      // Polling failures are non-fatal; the next tick retries.
    }
  }, []);

  useEffect(() => {
    void load();
    const timer = window.setInterval(() => void load(), POLL_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [load]);

  useEffect(() => {
    function handleClick(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  async function handleMarkRead(id: string) {
    setItems((prev) => prev.map((n) => (n.id === id ? { ...n, isRead: true } : n)));
    setUnread((prev) => Math.max(prev - 1, 0));
    try {
      await adminApi.markReceptionNotificationRead(id);
    } catch {
      void load();
    }
  }

  async function handleMarkAll() {
    setItems((prev) => prev.map((n) => ({ ...n, isRead: true })));
    setUnread(0);
    setLoading(true);
    try {
      await adminApi.markAllReceptionNotificationsRead();
    } catch {
      void load();
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="relative" ref={containerRef}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="relative rounded-lg border border-slate-200 bg-white p-2 text-[#07162c] hover:border-blue-300 hover:bg-blue-50"
        aria-label="Notifications"
      >
        <Bell className="h-4.5 w-4.5" />
        {unread > 0 && (
          <span className="absolute -right-1 -top-1 flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">
            {unread > 99 ? '99+' : unread}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 z-50 mt-2 w-80 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl sm:w-96">
          <div className="flex items-center justify-between border-b border-slate-200 px-4 py-2.5">
            <p className="text-xs font-bold uppercase tracking-wide text-slate-500">
              Notifications
            </p>
            <button
              type="button"
              onClick={() => void handleMarkAll()}
              disabled={loading || unread === 0}
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#1d4ed8] hover:underline disabled:opacity-40"
            >
              <CheckCheck className="h-3.5 w-3.5" />
              Mark all read
            </button>
          </div>

          <div className="max-h-96 overflow-y-auto">
            {items.length === 0 ? (
              <p className="px-4 py-8 text-center text-sm text-slate-400">No notifications yet.</p>
            ) : (
              items.map((n) => {
                const isFollowUp = n.type === 'followup_reminder';
                return (
                  <button
                    key={n.id}
                    type="button"
                    onClick={() => void handleMarkRead(n.id)}
                    className={`flex w-full gap-3 border-b border-slate-100 px-4 py-3 text-left last:border-0 hover:bg-slate-50 ${
                      n.isRead ? 'opacity-70' : ''
                    }`}
                  >
                    <span
                      className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${
                        isFollowUp ? 'bg-amber-50 text-amber-600' : 'bg-sky-50 text-sky-600'
                      }`}
                    >
                      {isFollowUp ? <CalendarClock className="h-3.5 w-3.5" /> : <Globe className="h-3.5 w-3.5" />}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-2">
                        <span className="truncate text-xs font-semibold text-[#07162c]">
                          {n.patientName || (isFollowUp ? 'Follow-up reminder' : 'New booking')}
                        </span>
                        {!n.isRead && <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-red-500" />}
                      </span>
                      {isFollowUp ? (
                        <span className="mt-0.5 block text-[11px] text-slate-500">{n.message}</span>
                      ) : (
                        <>
                          <span className="mt-0.5 block text-[11px] text-slate-500">
                            {n.doctorName} · {formatDateDdMmYyyy(n.appointmentDate)} · {n.timeSlot}
                          </span>
                          <span className="mt-0.5 block text-[11px] text-slate-400">
                            Ref {n.referenceId}
                          </span>
                        </>
                      )}
                    </span>
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
