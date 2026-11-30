import { CalendarCheck, Menu, Phone, ShieldPlus, X } from 'lucide-react';
import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { useSiteData } from '../../context/useSiteData';
import { Button } from '../ui/Button';

const navLinks = [
  { label: 'Home', to: '/' },
  { label: 'About Us', to: '/about' },
  { label: 'Services & Specialities', to: '/services' },
  { label: 'Our Doctors', to: '/doctors' },
  { label: 'Contact Us', to: '/contact' },
];

export function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { config: clinic } = useSiteData();

  return (
    <header className="sticky top-0 z-40 bg-[#050f1f] text-white">
      {/* Top utility bar */}
      <div className="hidden border-b border-white/10 bg-[#040b17] text-[11px] text-slate-300 sm:block">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-1.5 sm:px-6 lg:px-8">
          <p className="font-medium tracking-wide text-slate-300">
            {clinic.demoNotice}
          </p>
          <div className="flex items-center gap-5">
            <span className="inline-flex items-center gap-1.5">
              <Phone className="h-3 w-3 text-sky-400" />
              Clinic Desk: <strong className="font-semibold text-white">{clinic.phone}</strong>
            </span>
          </div>
        </div>
      </div>

      {/* Floating Frosted Glass Navigation Bar matching reference */}
      <div className="mx-auto max-w-7xl px-4 py-2.5 sm:px-6 lg:px-8">
        <div className="flex h-14 items-center justify-between rounded-2xl border border-white/25 bg-gradient-to-r from-[#091a32]/95 via-[#7c93ab]/70 to-[#a9bdd1]/75 px-4 shadow-xl shadow-black/30 backdrop-blur-xl sm:px-5">
          <Link to="/" className="flex items-center gap-2.5 group">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-sky-200/40 bg-gradient-to-br from-[#7dd3fc] via-[#2563eb] to-[#0b254a] text-white shadow-md shadow-blue-900/40 transition-transform duration-200 group-hover:scale-105">
              <ShieldPlus className="h-4.5 w-4.5 drop-shadow-xs" />
            </div>
            <div>
              <span className="block font-sans text-base font-extrabold tracking-tight text-white">
                {clinic.shortName}
              </span>
              <span className="block text-[9px] font-semibold uppercase tracking-[0.18em] text-sky-200">
                Medical Clinic
              </span>
            </div>
          </Link>

          {/* Desktop links with crisp dark-navy contrast on frosted glass */}
          <nav className="hidden items-center gap-1 lg:flex" aria-label="Primary navigation">
            {navLinks.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.to === '/'}
                className={({ isActive }) =>
                  `rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all ${
                    isActive
                      ? 'bg-white/55 text-[#07162c] shadow-xs'
                      : 'text-[#0b1f3b] hover:bg-white/30 hover:text-[#040d1b]'
                  }`
                }
              >
                {link.label}
              </NavLink>
            ))}
          </nav>

          <div className="hidden items-center gap-3 lg:flex">
            <Button
              to="/book"
              size="sm"
              className="!border !border-sky-300/30 !bg-gradient-to-r !from-[#123d82] !to-[#1e5cb8] !px-4 !py-2 !text-xs !text-white shadow-md shadow-blue-950/40 hover:!from-[#16499c] hover:!to-[#256fd6]"
            >
              <CalendarCheck className="h-3.5 w-3.5" />
              Book Appointment
            </Button>
          </div>

          {/* Mobile menu toggle */}
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="inline-flex items-center justify-center rounded-xl border border-white/30 bg-[#0b1f3b]/70 p-2 text-white hover:bg-[#0b1f3b] lg:hidden"
            aria-expanded={mobileOpen}
            aria-label="Toggle navigation menu"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="border-t border-white/10 bg-[#071529] px-4 pb-5 pt-3 shadow-xl lg:hidden">
          <nav className="flex flex-col gap-1" aria-label="Mobile navigation">
            {navLinks.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.to === '/'}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `rounded-xl px-4 py-2.5 text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-[#174894] text-white font-semibold'
                      : 'text-slate-200 hover:bg-white/5 hover:text-white'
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
              Book Appointment
            </Button>
          </div>
        </div>
      )}
    </header>
  );
}
