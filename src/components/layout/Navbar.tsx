import { CalendarCheck, ChevronDown, Menu, Phone, ShieldPlus, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { useSiteData } from '../../context/useSiteData';
import { Button } from '../ui/Button';

export function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [staffOpen, setStaffOpen] = useState(false);
  const staffRef = useRef<HTMLDivElement>(null);
  const location = useLocation();
  const { config: clinic, navigation, footer, images } = useSiteData();

  // Close the staff dropdown whenever the route changes.
  useEffect(() => {
    setStaffOpen(false);
    setMobileOpen(false);
  }, [location.pathname]);

  // Close the staff dropdown when clicking outside of it.
  useEffect(() => {
    function onClick(event: MouseEvent) {
      if (staffRef.current && !staffRef.current.contains(event.target as Node)) {
        setStaffOpen(false);
      }
    }
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-[#07162c] text-white">
      {/* Top utility bar */}
      <div className="hidden border-b border-white/10 bg-[#050f1e] text-xs text-slate-300 sm:block">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-1.5 sm:px-6 lg:px-8">
          <p className="font-medium text-slate-300">{clinic.demoNotice}</p>
          <span className="inline-flex items-center gap-1.5 text-slate-300">
            <Phone className="h-3.5 w-3.5 text-blue-400" />
            Clinic Desk: <strong className="font-semibold text-white">{clinic.phone}</strong>
          </span>
        </div>
      </div>

      {/* Solid Midnight Navy Navigation Bar */}
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link to="/" className="flex items-center gap-2.5 group">
          {images.navbarLogo ? (
            <img
              src={images.navbarLogo}
              alt={`${clinic.shortName} logo`}
              className="h-9 w-auto object-contain"
            />
          ) : (
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#1d4ed8] text-white transition-colors group-hover:bg-[#2563eb]">
              <ShieldPlus className="h-5 w-5" />
            </div>
          )}
          <div>
            <span className="block font-display text-lg font-bold tracking-tight text-white">
              {clinic.shortName}
            </span>
            <span className="block text-[10px] font-semibold uppercase tracking-widest text-slate-400">
              {navigation.brandSubtitle}
            </span>
          </div>
        </Link>

        {/* Desktop links */}
        <nav className="hidden items-center gap-1 lg:flex" aria-label="Primary navigation">
          {navigation.links.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.to === '/'}
              className={({ isActive }) =>
                `rounded-lg px-3.5 py-2 text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-white/10 text-white font-semibold'
                    : 'text-slate-300 hover:bg-white/5 hover:text-white'
                }`
              }
            >
              {link.label}
            </NavLink>
          ))}
        </nav>

        <div className="hidden items-center gap-3 lg:flex">
          <div className="relative" ref={staffRef}>
            <button
              type="button"
              onClick={() => setStaffOpen((prev) => !prev)}
              aria-haspopup="true"
              aria-expanded={staffOpen}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3.5 py-2 text-sm font-medium text-slate-200 transition-colors hover:bg-white/10 hover:text-white cursor-pointer"
            >
              {navigation.staffLoginLabel}
              <ChevronDown
                className={`h-4 w-4 transition-transform duration-200 ${staffOpen ? 'rotate-180' : ''}`}
              />
            </button>
            {staffOpen && (
              <div className="absolute right-0 top-full z-50 mt-2 w-52 overflow-hidden rounded-xl border border-white/10 bg-[#0a1c33] py-1.5 shadow-2xl shadow-black/40">
                <Link
                  to="/admin/login"
                  className="block px-4 py-2.5 text-sm text-slate-200 transition-colors hover:bg-white/10 hover:text-white"
                >
                  {footer.adminLabel ?? 'Admin Login'}
                </Link>
                <Link
                  to="/reception/login"
                  className="block px-4 py-2.5 text-sm text-slate-200 transition-colors hover:bg-white/10 hover:text-white"
                >
                  {footer.receptionLabel ?? 'Receptionist Login'}
                </Link>
              </div>
            )}
          </div>
          <Button to="/book" size="sm">
            <CalendarCheck className="h-4 w-4" />
            {navigation.bookButtonLabel}
          </Button>
        </div>

        {/* Mobile menu toggle */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          className="inline-flex items-center justify-center rounded-lg border border-white/15 bg-white/5 p-2 text-white hover:bg-white/10 lg:hidden"
          aria-expanded={mobileOpen}
          aria-label="Toggle navigation menu"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="border-t border-white/10 bg-[#050f1e] px-4 pb-5 pt-3 lg:hidden">
          <nav className="flex flex-col gap-1" aria-label="Mobile navigation">
            {navigation.links.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.to === '/'}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `rounded-lg px-4 py-2.5 text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-[#1d4ed8] text-white font-semibold'
                      : 'text-slate-300 hover:bg-white/5 hover:text-white'
                  }`
                }
              >
                {link.label}
              </NavLink>
            ))}
          </nav>
          <div className="mt-4 border-t border-white/10 pt-4">
            <Button
              to="/book"
              className="w-full"
              size="md"
              onClick={() => setMobileOpen(false)}
            >
              <CalendarCheck className="h-4 w-4" />
              {navigation.bookButtonLabel}
            </Button>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-2">
            <Link
              to="/admin/login"
              onClick={() => setMobileOpen(false)}
              className="rounded-lg border border-white/15 bg-white/5 px-3 py-2.5 text-center text-xs font-semibold text-slate-200 transition-colors hover:bg-white/10 hover:text-white"
            >
              {footer.adminLabel ?? 'Admin Login'}
            </Link>
            <Link
              to="/reception/login"
              onClick={() => setMobileOpen(false)}
              className="rounded-lg border border-white/15 bg-white/5 px-3 py-2.5 text-center text-xs font-semibold text-slate-200 transition-colors hover:bg-white/10 hover:text-white"
            >
              {footer.receptionLabel ?? 'Receptionist Login'}
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
