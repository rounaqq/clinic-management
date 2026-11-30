import {
  ArrowRight,
  Calendar,
  CalendarCheck,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ClipboardCheck,
  Clock,
  HeartHandshake,
  Microscope,
  ShieldCheck,
  Star,
  Stethoscope,
} from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CTABanner } from '../components/sections/CTABanner';
import { Button } from '../components/ui/Button';
import { DoctorAvatar } from '../components/ui/DoctorAvatar';
import { SectionHeading } from '../components/ui/SectionHeading';
import { ServiceIcon } from '../components/ui/ServiceIcon';
import { useSiteData } from '../context/useSiteData';

const iconMap = {
  Clock,
  HeartHandshake,
  Microscope,
  ShieldCheck,
};

const trustIconMap = {
  CalendarCheck,
  HeartHandshake,
  ShieldCheck,
};

export function HomePage() {
  const { config: clinic, services, doctors, faqs, images, sectionVisibility } = useSiteData();
  const featuredDoctors = doctors.filter((d) => d.featured);
  const [openFaqId, setOpenFaqId] = useState<string>(faqs[0]?.id ?? '');

  return (
    <div className="animate-fade-in-up bg-[#eef3f9]">
      {/* Full-Bleed Dark Midnight-Navy Hero matching reference screenshot */}
      <section className="relative overflow-hidden bg-[#050f1f] pb-14 pt-12 text-white sm:pb-20 sm:pt-16">
        {/* Full-bleed background image */}
        <img
          src={images.heroBackground}
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center lg:object-right"
        />
        {/* Readability gradient overlay: dark on left for crisp text, transparent on right to showcase 3D visuals */}
        <div
          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#050f1f]/95 via-[#071730]/80 to-[#071730]/20"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#050f1f] to-transparent"
          aria-hidden="true"
        />

        <div className="relative mx-auto grid max-w-7xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
          {/* Left-aligned Hero Content */}
          <div className="lg:col-span-6">
            <span className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-1.5 text-xs font-medium tracking-wide text-sky-200 backdrop-blur-md">
              {clinic.hero.eyebrow}
            </span>

            <h1 className="font-display text-4xl font-bold tracking-tight text-white sm:text-5xl lg:text-[3.35rem] lg:leading-[1.12]">
              {clinic.hero.headlineLead}{' '}
              <span className="text-sky-400">{clinic.hero.headlineHighlight}</span>{' '}
              {clinic.hero.headlineTail}
            </h1>

            <p className="mt-5 max-w-xl text-sm leading-relaxed text-slate-300 sm:text-base">
              {clinic.hero.subheadline}
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <Button to="/book" size="md" className="!px-6 !py-3">
                <CalendarCheck className="h-4 w-4" />
                {clinic.hero.primaryCta}
              </Button>
              <Button
                to="/doctors"
                variant="outline"
                size="md"
                className="!border-white/25 !bg-white/10 !px-6 !py-3 !text-white backdrop-blur-md hover:!bg-white/20 hover:!text-white"
              >
                {clinic.hero.secondaryCta}
                <ArrowRight className="h-4 w-4" />
              </Button>
            </div>

            {/* Bottom 3 Trust Indicators matching screenshot */}
            <div className="mt-10 grid grid-cols-1 gap-4 border-t border-white/15 pt-6 sm:grid-cols-3">
              {clinic.hero.trustIndicators.map((item) => {
                const TrustIcon = trustIconMap[item.icon];
                return (
                  <div key={item.title} className="flex items-center gap-2.5">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-sky-400/30 bg-blue-500/15 text-sky-300">
                      <TrustIcon className="h-4 w-4" />
                    </span>
                    <div>
                      <p className="text-xs font-bold text-white">{item.title}</p>
                      <p className="text-[11px] text-slate-300">{item.subtitle}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right Side intentionally left open to showcase the full-bleed 3D healthcare background */}
          <div className="hidden lg:col-span-6 lg:block" aria-hidden="true" />
        </div>
      </section>

      {/* Medical Specialities & Services (White Background + 6-Column Layout) */}
      {sectionVisibility.specialities && (
        <section className="relative bg-white py-18 text-slate-900">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <div className="mb-3 flex items-center justify-center gap-3">
              <span className="h-px w-10 bg-blue-200" aria-hidden="true" />
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-blue-600">
                Specialities &amp; Services
              </p>
              <span className="h-px w-10 bg-blue-200" aria-hidden="true" />
            </div>
            <h2 className="font-display text-3xl font-bold tracking-tight text-[#07162c] sm:text-4xl">
              Six core outpatient departments under one roof
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">
              Every department offers transparent consultation fees, unhurried visits, and direct
              online scheduling.
            </p>
          </div>

          <div className="mt-12 grid gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6">
            {services.map((service) => (
              <Link
                key={service.id}
                to={`/book?service=${service.id}`}
                className="group flex flex-col items-center justify-between rounded-2xl border border-slate-200/90 bg-gradient-to-b from-white to-[#f4f8ff] p-5 text-center shadow-xs transition-all duration-200 hover:-translate-y-1 hover:border-blue-300 hover:shadow-lg hover:shadow-blue-950/5"
              >
                <div className="flex flex-col items-center">
                  <span className="flex h-14 w-14 items-center justify-center rounded-2xl border border-blue-100 bg-blue-50 text-blue-600 transition-all group-hover:bg-[#123d82] group-hover:text-white">
                    <ServiceIcon name={service.iconName} className="h-7 w-7" />
                  </span>
                  <p className="mt-3 text-[10px] font-bold uppercase tracking-wider text-blue-600">
                    {service.category}
                  </p>
                  <h3 className="mt-1 font-display text-sm font-bold leading-snug text-[#07162c]">
                    {service.name}
                  </h3>
                  <p className="mt-2 line-clamp-3 text-xs leading-relaxed text-slate-600">
                    {service.shortDescription}
                  </p>
                </div>

                <div className="mt-5 flex flex-col items-center gap-2.5 pt-2">
                  <span className="text-[11px] font-semibold text-slate-800">
                    ${service.price} / {service.durationMinutes} min
                  </span>
                  <span className="flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 bg-white text-blue-600 transition-colors group-hover:border-blue-600 group-hover:bg-blue-600 group-hover:text-white">
                    <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </div>
              </Link>
            ))}
          </div>

          <div className="mt-10 text-center">
            <Button to="/services" variant="outline">
              Explore All Services
              <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </section>
      )}

      {/* Blue Trusted Stats Strip */}
      {sectionVisibility.statsStrip && (
        <section className="border-y border-blue-400/20 bg-gradient-to-r from-[#071936] via-[#0f346b] to-[#082044] py-10 text-white">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 sm:grid-cols-2 sm:px-6 lg:grid-cols-4 lg:px-8">
          {clinic.stats.map((stat) => (
            <div key={stat.label} className="flex items-center gap-4">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-sky-400/30 bg-blue-500/15 text-sky-300">
                <ShieldCheck className="h-5 w-5" />
              </span>
              <div>
                <p className="font-display text-2xl font-bold tracking-tight text-white">
                  {stat.value}
                </p>
                <p className="text-xs font-semibold text-sky-200">{stat.label}</p>
                <p className="text-[11px] text-slate-400">{stat.detail}</p>
              </div>
            </div>
          ))}
        </div>
      </section>
      )}

      {/* Why Choose Us + 3D Visual (Dark Glassmorphic Box on White Outer Background) */}
      {sectionVisibility.whyChooseUs && (
        <section className="bg-white py-18">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="relative overflow-hidden rounded-3xl border border-sky-400/20 bg-gradient-to-br from-[#050f1f] via-[#081a35] to-[#0a2346] p-6 text-white shadow-2xl shadow-blue-950/25 sm:p-10 lg:p-12">
            {/* Subtle luminous ambient glow arcs */}
            <div
              className="pointer-events-none absolute -left-24 -top-24 h-80 w-80 rounded-full bg-blue-500/20 blur-3xl"
              aria-hidden="true"
            />
            <div
              className="pointer-events-none absolute -bottom-24 -right-24 h-80 w-80 rounded-full bg-sky-400/15 blur-3xl"
              aria-hidden="true"
            />

            <div className="relative grid items-center gap-10 lg:grid-cols-12">
              <div className="lg:col-span-5">
                <div className="overflow-hidden rounded-2xl border border-sky-400/35 bg-[#071830]/90 p-2 shadow-[0_0_32px_rgba(56,189,248,0.18)]">
                  <img
                    src={images.whyChoose3d}
                    alt="3D frosted glass medical clipboard and diagnostic lens representing CareNest precision care"
                    className="aspect-[4/3] w-full rounded-xl object-cover"
                  />
                </div>
              </div>

              <div className="lg:col-span-7">
                <div className="mb-3 flex items-center gap-3">
                  <span className="h-px w-8 bg-sky-400/50" aria-hidden="true" />
                  <p className="text-xs font-bold uppercase tracking-[0.2em] text-sky-300">
                    Why Choose CareNest
                  </p>
                  <span className="h-px w-8 bg-sky-400/50" aria-hidden="true" />
                </div>

                <h2 className="font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
                  Healthcare designed around trust and{' '}
                  <span className="text-sky-400">clarity</span>
                </h2>
                <p className="mt-3 max-w-xl text-sm leading-relaxed text-slate-300 sm:text-base">
                  We combine modern outpatient medicine with a calm, transparent patient experience.
                </p>

                <div className="mt-7 grid gap-4 sm:grid-cols-2">
                  {clinic.whyChooseUs.map((item) => {
                    const Icon = iconMap[item.icon];
                    return (
                      <div
                        key={item.title}
                        className="rounded-2xl border border-sky-400/30 bg-gradient-to-b from-[#0e2a50]/75 to-[#081b36]/90 p-5 shadow-lg backdrop-blur-md transition-all duration-200 hover:border-sky-400/60 hover:bg-[#10305a]/85"
                      >
                        <div className="flex items-center gap-3">
                          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-sky-400/35 bg-sky-400/10 text-sky-300">
                            <Icon className="h-5 w-5 drop-shadow-[0_0_6px_rgba(56,189,248,0.5)]" />
                          </span>
                          <h3 className="font-display text-base font-bold leading-snug text-white">
                            {item.title}
                          </h3>
                        </div>
                        <p className="mt-2.5 text-xs leading-relaxed text-slate-300">
                          {item.description}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
      )}

      {/* Featured Doctors */}
      {sectionVisibility.featuredDoctors && (
        <section className="border-y border-slate-200/80 bg-white py-18">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-end">
            <SectionHeading
              eyebrow="Featured Physicians (Demo)"
              title="Meet our board-certified specialists"
              description="Experienced doctors across six specialities. View full profiles or book an available slot."
            />
            <Button to="/doctors" variant="outline">
              View All 6 Doctors
              <ArrowRight className="h-4 w-4" />
            </Button>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {featuredDoctors.map((doctor) => (
              <div
                key={doctor.id}
                className="flex flex-col justify-between rounded-2xl border border-sky-400/30 bg-gradient-to-b from-[#0b2347] via-[#081a35] to-[#061224] p-6 text-white shadow-xl shadow-blue-950/20 transition-all duration-200 hover:-translate-y-1 hover:border-sky-400/60"
              >
                <div>
                  <div className="flex items-start gap-4">
                    <div className="rounded-2xl ring-2 ring-sky-400/35">
                      <DoctorAvatar doctor={doctor} size="md" />
                    </div>
                    <div>
                      <span className="inline-flex items-center rounded-full border border-sky-400/30 bg-sky-400/15 px-3 py-0.5 text-[11px] font-semibold text-sky-200">
                        {doctor.specialty}
                      </span>
                      <h3 className="mt-2 font-display text-lg font-bold text-white">
                        {doctor.name}
                      </h3>
                      <p className="text-xs font-medium text-sky-200/80">{doctor.qualifications}</p>
                    </div>
                  </div>

                  <p className="mt-4 text-sm leading-relaxed text-slate-300">
                    {doctor.shortBio}
                  </p>

                  <div className="mt-4 flex items-center justify-between border-t border-white/15 pt-3 text-xs text-slate-300">
                    <span className="inline-flex items-center gap-1 font-semibold text-white">
                      <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                      {doctor.rating.toFixed(1)} ({doctor.reviewCount})
                    </span>
                    <span>{doctor.experienceYears} yrs exp.</span>
                    <span className="font-bold text-sky-300">${doctor.consultationFee}</span>
                  </div>
                </div>

                <div className="mt-5 flex items-center gap-2.5">
                  <Button
                    to={`/doctors/${doctor.slug}`}
                    variant="outline"
                    size="sm"
                    className="flex-1 !border-white/25 !bg-white/10 !text-white hover:!bg-white/20 hover:!text-white"
                  >
                    Profile
                  </Button>
                  <Button to={`/book?doctor=${doctor.id}`} size="sm" className="flex-1">
                    Book Visit
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
      )}

      {/* How Appointment Booking Works (Glowing Glassmorphic Step Cards matching reference) */}
      {sectionVisibility.howItWorks && (
        <section className="relative overflow-hidden border-y border-sky-400/20 bg-gradient-to-b from-[#050f1f] via-[#081b36] to-[#0a2346] py-18 text-white">
        <div
          className="pointer-events-none absolute -left-24 top-0 h-72 w-72 rounded-full bg-blue-500/20 blur-3xl"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -bottom-24 right-0 h-72 w-72 rounded-full bg-sky-400/15 blur-3xl"
          aria-hidden="true"
        />

        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <div className="mb-3 flex items-center justify-center gap-3">
              <span className="h-px w-8 bg-sky-400/50" aria-hidden="true" />
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-sky-300">
                How It Works
              </p>
              <span className="h-px w-8 bg-sky-400/50" aria-hidden="true" />
            </div>
            <h2 className="font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
              Book your clinic visit in four simple steps
            </h2>
          </div>

          <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:flex lg:items-stretch lg:justify-between lg:gap-3">
            {clinic.bookingSteps.map((step, index) => {
              const stepIcons = [Stethoscope, Calendar, ClipboardCheck, CheckCircle2];
              const StepIcon = stepIcons[index] ?? CheckCircle2;
              return (
                <div key={step.step} className="contents lg:flex lg:flex-1 lg:items-center lg:gap-3">
                  <div className="flex h-full flex-1 flex-col rounded-2xl border border-sky-400/35 bg-gradient-to-b from-[#0d274d]/85 to-[#07162c]/95 p-6 shadow-[0_0_24px_rgba(56,189,248,0.12)] backdrop-blur-md transition-all duration-200 hover:-translate-y-0.5 hover:border-sky-400/65">
                    <div className="flex items-start justify-between">
                      <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-sky-300/30 bg-gradient-to-br from-blue-600 to-sky-500 text-xs font-extrabold text-white shadow-sm">
                        {step.step}
                      </span>
                      <span className="flex h-12 w-12 items-center justify-center rounded-xl text-sky-300">
                        <StepIcon className="h-8 w-8 drop-shadow-[0_0_10px_rgba(56,189,248,0.6)]" />
                      </span>
                      <span className="w-8" aria-hidden="true" />
                    </div>
                    <h3 className="mt-5 font-display text-lg font-bold leading-snug text-white">
                      {step.title}
                    </h3>
                    <p className="mt-2 text-xs leading-relaxed text-slate-300">
                      {step.description}
                    </p>
                  </div>

                  {index < clinic.bookingSteps.length - 1 && (
                    <ChevronRight
                      className="hidden h-6 w-6 shrink-0 text-sky-400/80 lg:block"
                      aria-hidden="true"
                    />
                  )}
                </div>
              );
            })}
          </div>

          <div className="mt-10 flex flex-col items-center justify-center gap-6">
            <div className="inline-flex flex-wrap items-center justify-center gap-5 rounded-full border border-sky-300/25 bg-[#0b2345]/80 px-6 py-3 text-xs text-slate-200 shadow-lg backdrop-blur-md">
              <span className="inline-flex items-center gap-2 font-bold text-white">
                <CalendarCheck className="h-4 w-4 text-sky-300" />
                {clinic.bookingChecklist.title}
              </span>
              {clinic.bookingChecklist.items.map((label) => (
                <span key={label} className="inline-flex items-center gap-1.5">
                  <span className="flex h-4 w-4 items-center justify-center rounded-full bg-sky-400/20 text-[10px] font-bold text-sky-300">
                    ✓
                  </span>
                  {label}
                </span>
              ))}
            </div>

            <Button
              to="/book"
              size="lg"
              className="!bg-white !bg-none !text-[#061428] hover:!bg-sky-50 shadow-lg"
            >
              <CalendarCheck className="h-5 w-5" />
              Start Booking Flow
            </Button>
          </div>
        </div>
      </section>
      )}

      {/* FAQs */}
      {sectionVisibility.faqs && (
        <section className="mx-auto max-w-4xl px-4 py-18 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="Frequently Asked Questions"
          title="Answers to common questions"
          description="Everything you need to know about CareNest appointments and our Phase 1 demo."
          align="center"
        />

        <div className="mt-10 space-y-3">
          {faqs.map((faq) => {
            const isOpen = openFaqId === faq.id;
            return (
              <div
                key={faq.id}
                className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-xs transition-colors"
              >
                <button
                  type="button"
                  onClick={() => setOpenFaqId(isOpen ? '' : faq.id)}
                  className="flex w-full items-center justify-between gap-4 px-6 py-4 text-left font-display text-base font-bold text-[#07162c] hover:bg-blue-50/40 cursor-pointer"
                  aria-expanded={isOpen}
                >
                  <span>{faq.question}</span>
                  <ChevronDown
                    className={`h-5 w-5 shrink-0 text-blue-600 transition-transform duration-200 ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {isOpen && (
                  <div className="border-t border-slate-100 px-6 py-4 text-sm leading-relaxed text-slate-600">
                    {faq.answer}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>
      )}

      {sectionVisibility.ctaBanner && <CTABanner />}
    </div>
  );
}
