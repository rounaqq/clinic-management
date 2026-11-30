import { Clock, HeartHandshake, Microscope, ShieldCheck } from 'lucide-react';
import { CTABanner } from '../components/sections/CTABanner';
import { Button } from '../components/ui/Button';
import { SectionHeading } from '../components/ui/SectionHeading';
import { useSiteData } from '../context/useSiteData';

const iconMap = {
  Clock,
  Microscope,
  HeartHandshake,
  ShieldCheck,
};

export function AboutPage() {
  const { config: clinic, images } = useSiteData();

  return (
    <div className="animate-fade-in-up">
      {/* Header */}
      <section className="relative overflow-hidden bg-gradient-to-b from-[#071426] via-[#0b1f3b] to-[#102b52] py-16 text-white sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <span className="mb-4 inline-flex items-center rounded-full border border-white/15 bg-white/10 px-3.5 py-1 text-xs font-semibold text-sky-200 backdrop-blur-md">
            About {clinic.shortName}
          </span>
          <h1 className="max-w-3xl text-4xl font-extrabold tracking-tight text-white sm:text-5xl">
            Thoughtful, connected healthcare built around patients.
          </h1>
          <p className="mt-5 max-w-2xl text-lg leading-relaxed text-slate-300">
            {clinic.about.mission}
          </p>
        </div>
      </section>

      {/* Story + Mission */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid gap-12 lg:grid-cols-12">
          <div className="space-y-5 lg:col-span-7">
            <SectionHeading eyebrow="Our Story" title="Why we built Aurelia Health Clinic" />
            {clinic.about.story.map((paragraph, index) => (
              <p key={index} className="text-base leading-relaxed text-slate-600">
                {paragraph}
              </p>
            ))}
          </div>

          <div className="lg:col-span-5">
            <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white p-3 shadow-xl shadow-slate-900/5">
              <img
                src={images.about3d}
                alt="3D sculptural heart and orbital ring symbolizing compassionate precision care"
                className="aspect-[4/3] w-full rounded-2xl object-cover"
              />
              <div className="p-5">
                <p className="text-xs font-bold uppercase tracking-wider text-blue-600">
                  Our Vision
                </p>
                <p className="mt-2 font-display text-lg font-bold leading-snug text-slate-900">
                  &ldquo;{clinic.about.vision}&rdquo;
                </p>
                <div className="mt-5">
                  <Button to="/doctors" className="w-full">
                    Meet Our Physicians
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Core Values */}
      <section className="border-y border-slate-200 bg-white py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <SectionHeading
            eyebrow="Clinical Standards"
            title="Four principles that guide every visit"
            align="center"
          />

          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {clinic.about.values.map((value) => {
              const Icon = iconMap[value.icon];
              return (
                <div
                  key={value.title}
                  className="rounded-2xl border border-slate-200 bg-slate-50/70 p-6"
                >
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                    <Icon className="h-5 w-5" />
                  </span>
                  <h3 className="mt-4 font-display text-lg font-bold text-slate-900">
                    {value.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">
                    {value.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <CTABanner />
    </div>
  );
}

