import {
  BriefcaseMedical,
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
  UserCog,
  Users,
  UserRoundCheck,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { adminApi, type AdminUser, getStoredAdminToken } from '../../services/adminApi';

const adminNavItems = [
  { label: 'Dashboard', to: '/admin', icon: LayoutDashboard, end: true },
  { label: 'Appointments', to: '/admin/appointments', icon: CalendarCheck, end: false },
  { label: 'Doctors', to: '/admin/doctors', icon: Stethoscope, end: false },
  { label: 'Patients', to: '/admin/patients', icon: Users, end: false },
  { label: 'Staff', to: '/admin/staff', icon: UserCog, end: false },
  { label: 'Contact Changes', to: '/admin/contact-changes', icon: UserRoundCheck, end: false },
  { label: 'Services & Specialities', to: '/admin/services', icon: BriefcaseMedical, end: false },
  { label: 'Schedules & Availability', to: '/admin/schedules', icon: CalendarClock, end: false },
  { label: 'Website Content', to: '/admin/content', icon: FileEdit, end: false },
  { label: 'Settings', to: '/admin/settings', icon: Settings, end: false },
];

export function AdminLayout() {
  const navigate = useNavigate();
  const location = useLocation();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [adminUser, setAdminUser] = useState<AdminUser | null>(null);
  const [checkingAuth, setCheckingAuth] = useState(true);

  const currentNav =
    adminNavItems.find((item) =>
      item.end ? location.pathname === item.to : location.pathname.startsWith(item.to),
    ) ?? adminNavItems[0];

  useEffect(() => {
    const token = getStoredAdminToken();
    if (!token) {
      navigate('/admin/login', { replace: true });
      return;
    }
    adminApi
      .getMe()
      .then((res) => {
        // Receptionists must use the front-desk portal, not the admin console.
        if (res.admin.role === 'receptionist') {
          navigate('/reception', { replace: true });
          return;
        }
        setAdminUser(res.admin);
        setCheckingAuth(false);
      })
      .catch(() => {
        navigate('/admin/login', { replace: true });
      });
  }, [navigate]);

  function handleLogout() {
    adminApi.logout();
    navigate('/admin/login', { replace: true });
  }

  if (checkingAuth) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#07162c] text-slate-300">
        <p className="text-sm font-medium">Verifying admin session...</p>
      </div>
    );
  }

  const initials = (adminUser?.name ?? 'CA')
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');

  return (
    <div className="flex min-h-screen bg-slate-100/80 text-slate-900">
      {/* Desktop Collapsible Sidebar */}
      <aside
        className={`hidden flex-col border-r border-slate-800 bg-[#07162c] text-white transition-all duration-200 lg:flex ${
          collapsed ? 'w-20' : 'w-64'
        }`}
      >
        <div className="flex h-16 items-center justify-between border-b border-white/10 px-4">
          <Link to="/admin" className="flex items-center gap-2.5 overflow-hidden">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#1d4ed8] text-white">
              <ShieldPlus className="h-4.5 w-4.5" />
            </div>
            {!collapsed && (
              <div className="truncate">
                <span className="block font-display text-base font-bold tracking-tight text-white">
                  CareNest
                </span>
                <span className="block text-[10px] font-semibold uppercase tracking-widest text-slate-400">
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
                  `flex items-center gap-3 rounded-lg px-3 py-2.5 text-xs font-semibold transition-colors ${
                    isActive
                      ? 'bg-[#1d4ed8] text-white shadow-xs'
                      : 'text-slate-300 hover:bg-white/5 hover:text-white'
                  }`
                }
              >
                <Icon className="h-4 w-4 shrink-0" />
                {!collapsed && <span className="truncate">{item.label}</span>}
              </NavLink>
            );
          })}
        </nav>

        <div className="border-t border-white/10 p-3 space-y-2">
          {!collapsed && adminUser && (
            <div className="rounded-lg bg-white/5 px-3 py-2">
              <p className="truncate text-xs font-semibold text-white">{adminUser.name}</p>
              <p className="truncate text-[11px] text-slate-400">{adminUser.email}</p>
            </div>
          )}
          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-xs font-semibold text-slate-300 hover:bg-red-500/15 hover:text-red-200 cursor-pointer"
          >
            <LogOut className="h-4 w-4 shrink-0" />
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
                      `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-semibold ${
                        isActive
                          ? 'bg-[#1d4ed8] text-white'
                          : 'text-slate-300 hover:bg-white/5 hover:text-white'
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
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200 bg-white px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="rounded-lg border border-slate-200 p-2 text-slate-700 hover:bg-slate-100 lg:hidden"
              aria-label="Open admin menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                CareNest Portal
              </p>
              <p className="font-display text-sm font-bold text-[#07162c]">
                {currentNav.label}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-[11px] font-semibold text-emerald-700 md:inline-flex">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              System Online
            </span>
            <Link
              to="/"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-[#07162c] hover:border-blue-300 hover:bg-blue-50"
            >
              Public Site
              <ExternalLink className="h-3.5 w-3.5 text-[#1d4ed8]" />
            </Link>
            <div
              className="hidden h-8 w-8 items-center justify-center rounded-lg bg-[#07162c] text-xs font-bold text-white sm:flex"
              title={adminUser?.name ?? 'Administrator'}
            >
              {initials}
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <div className="mx-auto max-w-7xl">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
