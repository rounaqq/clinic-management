import {
  CalendarCheck,
  CalendarClock,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  FileEdit,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  ShieldPlus,
  Stethoscope,
  Users,
  BriefcaseMedical,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { adminApi, type AdminUser, getStoredAdminToken } from '../../services/adminApi';

const adminNavItems = [
  { label: 'Dashboard', to: '/admin', icon: LayoutDashboard, end: true },
  { label: 'Appointments', to: '/admin/appointments', icon: CalendarCheck, end: false },
  { label: 'Doctors', to: '/admin/doctors', icon: Stethoscope, end: false },
  { label: 'Patients', to: '/admin/patients', icon: Users, end: false },
  { label: 'Services & Specialities', to: '/admin/services', icon: BriefcaseMedical, end: false },
  { label: 'Schedules & Availability', to: '/admin/schedules', icon: CalendarClock, end: false },
  { label: 'Website Content', to: '/admin/content', icon: FileEdit, end: false },
  { label: 'Settings', to: '/admin/settings', icon: Settings, end: false },
];

export function AdminLayout() {
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [adminUser, setAdminUser] = useState<AdminUser | null>(null);
  const [checkingAuth, setCheckingAuth] = useState(true);

  useEffect(() => {
    const token = getStoredAdminToken();
    if (!token) {
      navigate('/admin/login', { replace: true });
      return;
    }
    adminApi
      .getMe()
      .then((res) => {
        setAdminUser(res.admin);
      })
      .catch(() => {
        navigate('/admin/login', { replace: true });
      })
      .finally(() => setCheckingAuth(false));
  }, [navigate]);

  function handleLogout() {
    adminApi.logout();
    navigate('/admin/login', { replace: true });
  }

  if (checkingAuth) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#050f1f] text-sky-200">
        <p className="text-sm font-medium">Verifying admin session...</p>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-[#eef3f9] text-slate-900">
      {/* Desktop Collapsible Sidebar */}
      <aside
        className={`hidden flex-col border-r border-white/10 bg-gradient-to-b from-[#050f1f] via-[#07162c] to-[#0a2142] text-white transition-all duration-200 lg:flex ${
          collapsed ? 'w-20' : 'w-68'
        }`}
      >
        <div className="flex h-16 items-center justify-between border-b border-white/10 px-4">
          <Link to="/admin" className="flex items-center gap-2.5 overflow-hidden">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-sky-200/35 bg-gradient-to-br from-[#7dd3fc] via-[#2563eb] to-[#0b254a]">
              <ShieldPlus className="h-4.5 w-4.5 text-white" />
            </div>
            {!collapsed && (
              <div className="truncate">
                <span className="block text-sm font-extrabold tracking-tight text-white">
                  CareNest
                </span>
                <span className="block text-[10px] font-semibold uppercase tracking-widest text-sky-300">
                  Admin Portal
                </span>
              </div>
            )}
          </Link>

          <button
            type="button"
            onClick={() => setCollapsed((prev) => !prev)}
            className="rounded-lg border border-white/15 bg-white/5 p-1.5 text-slate-300 hover:bg-white/10 hover:text-white cursor-pointer"
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </button>
        </div>

        <nav className="flex-1 space-y-1 p-3" aria-label="Admin navigation">
          {adminNavItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                title={collapsed ? item.label : undefined}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-xl px-3 py-2.5 text-xs font-semibold transition-all ${
                    isActive
                      ? 'bg-gradient-to-r from-[#123d82] to-[#1f62c2] text-white shadow-md shadow-blue-950/40'
                      : 'text-slate-300 hover:bg-white/10 hover:text-white'
                  }`
                }
              >
                <Icon className="h-4.5 w-4.5 shrink-0" />
                {!collapsed && <span className="truncate">{item.label}</span>}
              </NavLink>
            );
          })}
        </nav>

        <div className="border-t border-white/10 p-3">
          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-xs font-semibold text-slate-300 hover:bg-red-500/15 hover:text-red-200 cursor-pointer"
          >
            <LogOut className="h-4.5 w-4.5 shrink-0" />
            {!collapsed && <span>Sign Out</span>}
          </button>
        </div>
      </aside>

      {/* Mobile Sidebar Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 flex w-72 flex-col bg-[#07162c] text-white shadow-2xl">
            <div className="flex h-16 items-center justify-between border-b border-white/10 px-4">
              <span className="font-display text-base font-bold">CareNest Admin</span>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="rounded-lg p-1.5 text-slate-300 hover:bg-white/10"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="flex-1 space-y-1 p-3">
              {adminNavItems.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    onClick={() => setMobileOpen(false)}
                    className={({ isActive }) =>
                      `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold ${
                        isActive
                          ? 'bg-gradient-to-r from-[#123d82] to-[#1f62c2] text-white'
                          : 'text-slate-300 hover:bg-white/10'
                      }`
                    }
                  >
                    <Icon className="h-4 w-4" />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}
            </nav>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex flex-1 flex-col min-w-0">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200 bg-white/95 px-4 backdrop-blur-md sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="rounded-xl border border-slate-200 p-2 text-slate-700 hover:bg-slate-100 lg:hidden"
              aria-label="Open admin menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-blue-600">
                CareNest Management
              </p>
              <p className="text-sm font-semibold text-[#07162c]">
                {adminUser?.name ?? 'Administrator'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Link
              to="/"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3.5 py-1.5 text-xs font-semibold text-[#07162c] hover:border-blue-300 hover:bg-blue-50"
            >
              View Public Site
              <ExternalLink className="h-3.5 w-3.5 text-blue-600" />
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="hidden rounded-full border border-slate-200 px-3.5 py-1.5 text-xs font-semibold text-slate-600 hover:border-red-300 hover:bg-red-50 hover:text-red-700 sm:inline-flex cursor-pointer"
            >
              Sign Out
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

