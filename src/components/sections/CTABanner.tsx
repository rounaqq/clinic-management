import { ArrowRight, CalendarCheck } from 'lucide-react';
import { Button } from '../ui/Button';

interface CTABannerProps {
  title?: string;
  description?: string;
}

export function CTABanner({
  title = 'Ready to schedule your visit?',
  description = 'Choose your preferred physician, pick an open time slot, and receive instant confirmation—with zero phone hold times.',
}: CTABannerProps) {
  return (
    <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
      <div className="relative overflow-hidden rounded-2xl border border-slate-800 bg-gradient-to-r from-[#051226] via-[#082042] to-[#061833] px-6 py-11 text-white shadow-xl sm:px-12 sm:py-13">
        {/* Subtle bottom wave curve matching reference */}
        <svg
          viewBox="0 0 1200 120"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-16 w-full opacity-35"
          aria-hidden="true"
        >
          <path
            d="M0,70 C280,115 520,95 820,45 C980,18 1100,25 1200,55"
            fill="none"
            stroke="#38bdf8"
            strokeWidth="2"
          />
        </svg>

        <div className="relative flex flex-col items-start justify-between gap-8 lg:flex-row lg:items-center">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-blue-400">
              Online Scheduling
            </p>
            <div className="mt-2.5 flex items-center gap-3.5">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-blue-400/25 bg-blue-500/15 text-blue-300">
                <CalendarCheck className="h-5 w-5" />
              </span>
              <h2 className="font-display text-2xl font-bold tracking-tight text-white sm:text-3xl">
                {title}
              </h2>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-slate-300 sm:text-base">
              {description}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Button
              to="/book"
              size="md"
              className="!rounded-xl !bg-white !text-[#07162c] hover:!bg-slate-100 shadow-sm"
            >
              <CalendarCheck className="h-4 w-4" />
              Book Appointment
            </Button>
            <Button
              to="/contact"
              variant="outline"
              size="md"
              className="!rounded-xl !border-white/25 !bg-white/5 !text-white hover:!bg-white/15 hover:!text-white"
            >
              Contact Clinic
              <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}
