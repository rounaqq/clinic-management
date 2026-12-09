import { Clock, Mail, MapPin, Phone, ShieldPlus } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useSiteData } from '../../context/useSiteData';

export function Footer() {
  const { config: clinic, footer, images } = useSiteData();
  const currentYear = new Date().getFullYear();

  const copyright = footer.copyright
    .replace(/\{year\}/g, String(currentYear))
    .replace(/\{name\}/g, clinic.name);
  const emergencyNote = footer.emergencyNote.replace(/\{phone\}/g, clinic.emergencyPhone);

  return (
    <footer className="border-t border-white/10 bg-[#061224] text-slate-300">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-4">
          {/* Brand */}
          <div className="space-y-4">
            <Link to="/" className="inline-flex items-center gap-2.5">
              {images.footerLogo ? (
                <img
                  src={images.footerLogo}
                  alt={`${clinic.shortName} logo`}
                  className="h-10 w-auto object-contain"
                />
              ) : (
                <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-sky-200/35 bg-gradient-to-br from-[#7dd3fc] via-[#2563eb] to-[#0b254a] text-white shadow-md shadow-blue-950/40">
                  <ShieldPlus className="h-5 w-5" />
                </div>
              )}
              <div>
                <span className="block font-display text-lg font-bold text-white">
                  {clinic.shortName}
                </span>
                <span className="block text-[11px] font-medium uppercase tracking-wider text-sky-400">
                  {footer.brandSubtitle}
                </span>
              </div>
            </Link>
            <p className="text-sm leading-relaxed text-slate-400">{clinic.description}</p>
            {footer.socialLinks.length > 0 && (
              <ul className="flex flex-wrap gap-3 pt-1 text-xs font-semibold">
                {footer.socialLinks.map((social) => (
                  <li key={`${social.label}-${social.url}`}>
                    <a
                      href={social.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-slate-200 transition-colors hover:bg-white/10 hover:text-white"
                    >
                      {social.label}
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Quick Links */}
          <div>
            <h3 className="text-sm font-semibold uppercase tracking-wider text-white">
              {footer.quickLinksHeading}
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              {footer.quickLinks.map((link) => (
                <li key={`${link.label}-${link.to}`}>
                  <Link to={link.to} className="hover:text-sky-300 transition-colors">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Clinic Hours */}
          <div>
            <h3 className="text-sm font-semibold uppercase tracking-wider text-white">
              {footer.hoursHeading}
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
              {footer.contactHeading}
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

            {/* Staff Portals */}
            <h3 className="mt-6 text-sm font-semibold uppercase tracking-wider text-white">
              {footer.portalHeading}
            </h3>
            <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm">
              <li>
                <Link to="/admin/login" className="text-sky-300/90 hover:text-sky-200 transition-colors">
                  {footer.adminLabel}
                </Link>
              </li>
              <li>
                <Link
                  to="/reception/login"
                  className="text-sky-300/90 hover:text-sky-200 transition-colors"
                >
                  {footer.receptionLabel}
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-wrap items-center justify-center gap-x-6 gap-y-3 border-t border-white/10 pt-8 text-xs text-slate-400 lg:justify-between">
          <p className="text-center lg:text-left">{copyright}</p>
          <p className="text-center">{emergencyNote}</p>
          <a
            href={footer.creditUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`${footer.creditPrefix} ${footer.creditName} — visit the official website`}
            className="group inline-flex items-center gap-2.5 rounded-lg transition-colors hover:text-slate-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/60"
          >
            {footer.creditLogo && (
              <img
                src={footer.creditLogo}
                alt={`${footer.creditName} logo`}
                className="h-5 w-auto opacity-90 transition-opacity group-hover:opacity-100"
                loading="lazy"
                decoding="async"
              />
            )}
            <span>
              {footer.creditPrefix}{' '}
              <span className="font-semibold text-sky-300 transition-colors group-hover:text-sky-200">
                {footer.creditName}
              </span>
            </span>
          </a>
        </div>
      </div>
    </footer>
  );
}
