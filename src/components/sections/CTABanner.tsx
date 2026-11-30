import { CalendarCheck } from 'lucide-react';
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
    <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8">
      <div className="relative overflow-hidden rounded-2xl border border-blue-400/20 bg-gradient-to-r from-[#071936] via-[#134185] to-[#0a234a] px-6 py-10 text-center text-white shadow-2xl shadow-blue-950/25 sm:px-12 sm:py-12">
        <div
          className="pointer-events-none absolute left-1/2 top-0 h-56 w-96 -translate-x-1/2 -translate-y-1/2 rounded-full bg-sky-400/20 blur-3xl"
          aria-hidden="true"
        />

        <div className="relative mx-auto max-w-2xl">
          <h2 className="font-display text-2xl font-bold tracking-tight text-white sm:text-3xl">
            {title}
          </h2>
          <p className="mt-2.5 text-sm leading-relaxed text-slate-200 sm:text-base">
            {description}
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <Button
              to="/book"
              size="md"
              className="!bg-gradient-to-r !from-slate-100 !to-sky-100 !text-[#07162c] hover:!from-white hover:!to-white shadow-md"
            >
              <CalendarCheck className="h-4 w-4" />
              Book Appointment
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}
