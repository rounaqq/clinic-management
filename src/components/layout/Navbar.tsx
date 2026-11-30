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
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#1d4ed8] text-white transition-colors group-hover:bg-[#2563eb]">
            <ShieldPlus className="h-5 w-5" />
          </div>
          <div>
            <span className="block font-display text-lg font-bold tracking-tight text-white">
              {clinic.shortName}
            </span>
            <span className="block text-[10px] font-semibold uppercase tracking-widest text-slate-400">
              Medical Clinic
            </span>
          </div>
        </Link>

        {/* Desktop links */}
        <nav className="hidden items-center gap-1 lg:flex" aria-label="Primary navigation">
          {navLinks.map((link) => (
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
          <Button to="/book" size="sm">
            <CalendarCheck className="h-4 w-4" />
            Book Appointment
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
            {navLinks.map((link) => (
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
              Book Appointment
            </Button>
          </div>
        </div>
      )}
    </header>
  );
}
