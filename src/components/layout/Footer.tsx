import { Clock, Mail, MapPin, Phone, ShieldPlus } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useSiteData } from '../../context/useSiteData';

const CURRENT_YEAR = new Date().getFullYear();

export function Footer() {
  const { config: clinic, footerNote } = useSiteData();

  return (
    <footer className="border-t border-white/10 bg-[#061224] text-slate-300">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-4">
          {/* Brand */}
          <div className="space-y-4">
            <Link to="/" className="inline-flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-sky-200/35 bg-gradient-to-br from-[#7dd3fc] via-[#2563eb] to-[#0b254a] text-white shadow-md shadow-blue-950/40">
                <ShieldPlus className="h-5 w-5" />
              </div>
              <div>
                <span className="block font-display text-lg font-bold text-white">
                  {clinic.shortName}
                </span>
                <span className="block text-[11px] font-medium uppercase tracking-wider text-sky-400">
                  Medical Clinic
                </span>
              </div>
            </Link>
            <p className="text-sm leading-relaxed text-slate-400">
              {clinic.description}
            </p>
            <p className="inline-block rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-medium text-sky-200">
              {footerNote}
            </p>
          </div>

          {/* Quick Links */}
          <div>
            <h3 className="text-sm font-semibold uppercase tracking-wider text-white">
              Quick Links
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link to="/" className="hover:text-sky-300 transition-colors">
                  Home
                </Link>
              </li>
              <li>
                <Link to="/about" className="hover:text-sky-300 transition-colors">
                  About Us
                </Link>
              </li>
              <li>
                <Link to="/services" className="hover:text-sky-300 transition-colors">
                  Services &amp; Specialities
                </Link>
              </li>
              <li>
                <Link to="/doctors" className="hover:text-sky-300 transition-colors">
                  Our Doctors
                </Link>
              </li>
              <li>
                <Link to="/book" className="hover:text-sky-300 transition-colors">
                  Book Appointment
                </Link>
              </li>
              <li>
                <Link to="/contact" className="hover:text-sky-300 transition-colors">
                  Contact Us
                </Link>
              </li>
              <li>
                <Link to="/admin/login" className="text-sky-300/90 hover:text-sky-200 transition-colors">
                  Admin Portal
                </Link>
              </li>
            </ul>
          </div>

          {/* Clinic Hours */}
          <div>
            <h3 className="text-sm font-semibold uppercase tracking-wider text-white">
              Clinic Hours
            </h3>
            <ul className="mt-4 space-y-3 text-sm">
              {clinic.hours.map((item) => (
                <li key={item.days} className="flex items-start gap-2.5">
                  <Clock className="mt-0.5 h-4 w-4 shrink-0 text-sky-400" />
                  <div>
                    <p className="font-medium text-white">{item.days}</p>
                    <p className="text-slate-400">{item.hours}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact Info */}
          <div>
            <h3 className="text-sm font-semibold uppercase tracking-wider text-white">
              Contact &amp; Location
            </h3>
            <ul className="mt-4 space-y-3 text-sm">
              <li className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-sky-400" />
                <span>
                  {clinic.address.street}
                  <br />
                  {clinic.address.city}, {clinic.address.state} {clinic.address.zip}
                </span>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="h-4 w-4 shrink-0 text-sky-400" />
                <span>{clinic.phone}</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="h-4 w-4 shrink-0 text-sky-400" />
                <span>{clinic.email}</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-4 border-t border-white/10 pt-8 text-xs text-slate-400 sm:flex-row sm:items-center">
          <p>
            &copy; {CURRENT_YEAR} {clinic.name}. Phase 1 Patient Website Prototype (Demo Data).
          </p>
          <p>For medical emergencies, please call 911 or visit your nearest emergency room.</p>
        </div>
      </div>
    </footer>
  );
}
