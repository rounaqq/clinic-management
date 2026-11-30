import {
  ArrowRight,
  Calendar,
  CalendarCheck,
  CheckCircle2,
  ChevronDown,
  ClipboardCheck,
  Star,
  Stethoscope,
} from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CTABanner } from '../components/sections/CTABanner';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { DoctorAvatar } from '../components/ui/DoctorAvatar';
import { SectionHeading } from '../components/ui/SectionHeading';
import { ServiceIcon } from '../components/ui/ServiceIcon';
import { useSiteData } from '../context/useSiteData';

export function HomePage() {
  const { config: clinic, services, doctors, faqs, images, sectionVisibility } = useSiteData();
  const featuredDoctors = doctors.filter((d) => d.featured);
  const [openFaqId, setOpenFaqId] = useState<string>(faqs[0]?.id ?? '');

  return (
    <div className="animate-fade-in-up bg-slate-50">
      {/* Executive Midnight Navy Hero with Full-Bleed Visual */}
      <section className="relative overflow-hidden border-b border-slate-800 bg-[#07162c] py-16 text-white sm:py-22">
        <img
          src={images.heroBackground}
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover object-right"
        />
        <div
          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#07162c] from-35% via-[#07162c]/65 via-55% to-transparent to-75%"
          aria-hidden="true"
        />

        <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
          <div className="lg:col-span-6">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-blue-400">
              {clinic.hero.eyebrow}
            </p>

            <h1 className="mt-4 font-display text-4xl font-extrabold tracking-tight text-white sm:text-5xl lg:leading-[1.12]">
              {clinic.hero.headlineLead}{' '}
              <span className="text-blue-400">{clinic.hero.headlineHighlight}</span>{' '}
              {clinic.hero.headlineTail}
            </h1>

            <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-300">
              {clinic.hero.subheadline}
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <Button to="/book" size="lg">
                <CalendarCheck className="h-4 w-4" />
                {clinic.hero.primaryCta}
              </Button>
              <Button
                to="/doctors"
                variant="outline"
                size="lg"
                className="!border-white/25 !bg-white/5 !text-white hover:!bg-white/15 hover:!text-white"
              >
                {clinic.hero.secondaryCta}
                <ArrowRight className="h-4 w-4" />
              </Button>
            </div>
          </div>

          <div className="hidden lg:col-span-6 lg:block" aria-hidden="true" />
        </div>
      </section>

      {/* Specialities & Services — Spacious 3-Column Layout */}
      {sectionVisibility.specialities && (
        <section className="bg-gradient-to-br from-[#f3f7fd] via-[#eef4fc] to-[#e4eefb] py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-end">
              <SectionHeading
                title="Six core outpatient departments under one roof"
                description="Every department offers transparent consultation fees, unhurried visits, and direct online scheduling."
              />
              <Button
                to="/services"
                className="!bg-[#09326b] !text-white hover:!bg-[#07244d]"
              >
                Explore All Services
                <ArrowRight className="h-4 w-4" />
              </Button>
            </div>

            <div className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {services.map((service) => (
                <div
                  key={service.id}
                  className="group flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6 shadow-xs transition-all duration-200 hover:border-blue-300 hover:shadow-md"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="flex h-11 w-11 items-center justify-center rounded-lg bg-blue-50 text-[#1d4ed8] transition-colors group-hover:bg-[#1d4ed8] group-hover:text-white group-active:bg-[#1d4ed8] group-active:text-white">
                        <ServiceIcon name={service.iconName} className="h-5 w-5" />
                      </span>
                      <Badge tone="slate">{service.category}</Badge>
                    </div>
                    <h3 className="mt-5 font-display text-lg font-bold text-[#07162c]">
                      {service.name}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-slate-600">
                      {service.shortDescription}
                    </p>
                  </div>

                  <div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-4 text-sm">
                    <span className="font-semibold text-slate-900">
                      ${service.price}{' '}
                      <span className="font-normal text-slate-500">
                        / {service.durationMinutes} min
                      </span>
                    </span>
                    <Link
                      to={`/book?service=${service.id}`}
                      className="inline-flex items-center gap-1 font-semibold text-[#1d4ed8] hover:text-[#07162c]"
                    >
                      Book <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Featured Physicians */}
      {sectionVisibility.featuredDoctors && (
        <section className="border-y border-slate-200 bg-slate-50 py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-end">
              <SectionHeading
                title="Meet our board-certified specialists"
                description="Experienced doctors across six specialities. View full profiles or book an available slot."
              />
              <Button
                to="/doctors"
                className="!bg-[#09326b] !text-white hover:!bg-[#07244d]"
              >
                View All Doctors
                <ArrowRight className="h-4 w-4" />
              </Button>
            </div>

            <div className="mt-12 grid gap-6 md:grid-cols-3">
              {featuredDoctors.map((doctor) => (
                <div
                  key={doctor.id}
                  className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6 shadow-xs transition-all duration-200 hover:border-blue-300 hover:shadow-md"
                >
                  <div>
                    <div className="flex items-start gap-4">
                      <DoctorAvatar doctor={doctor} size="md" />
                      <div>
                        <Badge tone="teal">{doctor.specialty}</Badge>
                        <h3 className="mt-2 font-display text-lg font-bold text-[#07162c]">
                          {doctor.name}
                        </h3>
                        <p className="text-xs font-medium text-slate-500">
                          {doctor.qualifications}
                        </p>
                      </div>
                    </div>

                    <p className="mt-4 text-sm leading-relaxed text-slate-600">
                      {doctor.shortBio}
                    </p>

                    <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3.5 text-xs text-slate-600">
                      <span className="inline-flex items-center gap-1 font-semibold text-slate-900">
                        <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                        {doctor.rating.toFixed(1)} ({doctor.reviewCount})
                      </span>
                      <span>{doctor.experienceYears} yrs exp.</span>
                      <span className="font-bold text-[#07162c]">${doctor.consultationFee}</span>
                    </div>
                  </div>

                  <div className="mt-5 flex items-center gap-2.5">
                    <Button
                      to={`/doctors/${doctor.slug}`}
                      variant="outline"
                      size="sm"
                      className="flex-1"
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

      {/* How Appointment Booking Works — Connected 4-Step Timeline */}
      {sectionVisibility.howItWorks && (
        <section className="border-b border-slate-800 bg-gradient-to-b from-[#07162c] to-[#061224] py-20 text-white">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-2xl text-center">
              <div className="mb-3 flex items-center justify-center gap-3">
                <span className="h-px w-8 bg-blue-400/50" aria-hidden="true" />
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-blue-300">
                  How It Works
                </p>
                <span className="h-px w-8 bg-blue-400/50" aria-hidden="true" />
              </div>
              <h2 className="font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
                Book your clinic visit in four simple steps
              </h2>
            </div>

            <div className="relative mt-12">
              {/* Horizontal connector line behind step numbers on desktop */}
              <div
                className="pointer-events-none absolute left-[12.5%] right-[12.5%] top-4 hidden h-px bg-blue-500/40 lg:block"
                aria-hidden="true"
              />

              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
                {clinic.bookingSteps.map((step, index) => {
                  const stepIcons = [Stethoscope, Calendar, ClipboardCheck, CheckCircle2];
                  const StepIcon = stepIcons[index] ?? CheckCircle2;
                  return (
                    <div key={step.step} className="relative flex flex-col items-center">
                      <span className="relative z-10 mb-5 inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#1d4ed8] text-xs font-bold text-white ring-4 ring-[#07162c] shadow-md shadow-blue-600/30">
                        {step.step}
                      </span>

                      <div className="flex w-full flex-1 flex-col rounded-xl border border-blue-400/20 bg-gradient-to-b from-[#0d2547] to-[#081933] p-6">
                        <span className="flex h-10 w-10 items-center justify-center rounded-lg border border-blue-400/25 bg-blue-500/15 text-blue-300">
                          <StepIcon className="h-5 w-5" />
                        </span>
                        <h3 className="mt-5 font-display text-base font-bold text-white">
                          {step.title}
                        </h3>
                        <p className="mt-2 text-xs leading-relaxed text-slate-300">
                          {step.description}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="mt-10 text-center">
              <Button to="/book" size="lg">
                <CalendarCheck className="h-4 w-4" />
                Start Booking Flow
                <ArrowRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </section>
      )}

      {/* FAQs */}
      {sectionVisibility.faqs && (
        <section className="bg-white py-20">
          <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
            <SectionHeading
              eyebrow="Frequently Asked Questions"
              title="Answers to common questions"
              description="Everything you need to know about CareNest appointments and scheduling."
              align="center"
            />

            <div className="mt-10 space-y-3">
              {faqs.map((faq) => {
                const isOpen = openFaqId === faq.id;
                return (
                  <div
                    key={faq.id}
                    className="overflow-hidden rounded-xl border border-slate-200 bg-white"
                  >
                    <button
                      type="button"
                      onClick={() => setOpenFaqId(isOpen ? '' : faq.id)}
                      className="flex w-full items-center justify-between gap-4 px-6 py-4 text-left font-display text-base font-bold text-[#07162c] hover:bg-slate-50 cursor-pointer"
                      aria-expanded={isOpen}
                    >
                      <span>{faq.question}</span>
                      <ChevronDown
                        className={`h-5 w-5 shrink-0 text-[#1d4ed8] transition-transform duration-200 ${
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
          </div>
        </section>
      )}

      {sectionVisibility.ctaBanner && <CTABanner />}
    </div>
  );
}
