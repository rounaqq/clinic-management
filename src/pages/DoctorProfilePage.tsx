import {
  ArrowLeft,
  Award,
  CalendarCheck,
  Clock,
  GraduationCap,
  Languages,
  Star,
} from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { DoctorAvatar } from '../components/ui/DoctorAvatar';
import { useSiteData } from '../context/useSiteData';

export function DoctorProfilePage() {
  const { slug } = useParams<{ slug: string }>();
  const { doctors } = useSiteData();
  const doctor = slug ? doctors.find((d) => d.slug === slug) : undefined;

  if (!doctor) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center">
        <h1 className="font-display text-3xl font-bold text-clinic-primary">
          Doctor profile not found
        </h1>
        <p className="mt-2 text-slate-600">
          The physician profile you are looking for does not exist or may have been moved.
        </p>
        <Button to="/doctors" className="mt-6">
          Browse All Doctors
        </Button>
      </div>
    );
  }

  return (
    <div className="animate-fade-in-up">
      <section className="border-b border-slate-200 bg-white py-10 sm:py-14">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <Link
            to="/doctors"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-600 hover:text-clinic-primary"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Our Doctors
          </Link>

          <div className="mt-6 flex flex-col items-start justify-between gap-8 lg:flex-row lg:items-center">
            <div className="flex flex-col items-start gap-6 sm:flex-row sm:items-center">
              <DoctorAvatar doctor={doctor} size="lg" />
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone="teal">{doctor.specialty}</Badge>
                  <Badge tone="amber">Demo Profile</Badge>
                </div>
                <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-clinic-primary sm:text-4xl">
                  {doctor.name}
                </h1>
                <p className="mt-1 text-base font-medium text-slate-600">
                  {doctor.qualifications} &bull; {doctor.experienceYears} years experience
                </p>

                <div className="mt-3 flex flex-wrap items-center gap-4 text-sm text-slate-600">
                  <span className="inline-flex items-center gap-1 font-semibold text-slate-900">
                    <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                    {doctor.rating.toFixed(1)} ({doctor.reviewCount} demo reviews)
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Languages className="h-4 w-4 text-blue-600" />
                    {doctor.languages.join(', ')}
                  </span>
                </div>
              </div>
            </div>

            <div className="w-full rounded-2xl border border-slate-200 bg-slate-50 p-5 lg:w-72">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Consultation Fee
              </p>
              <p className="mt-1 font-display text-3xl font-extrabold text-clinic-primary">
                ${doctor.consultationFee}
              </p>
              <Button to={`/book?doctor=${doctor.id}`} className="mt-4 w-full">
                <CalendarCheck className="h-4 w-4" />
                Book Appointment
              </Button>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto grid max-w-6xl gap-10 px-4 py-14 sm:px-6 lg:grid-cols-12 lg:px-8">
        <div className="space-y-8 lg:col-span-7">
          <div>
            <h2 className="font-display text-xl font-bold text-clinic-primary">
              About {doctor.name}
            </h2>
            <p className="mt-3 text-base leading-relaxed text-slate-600">{doctor.fullBio}</p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6">
            <h3 className="flex items-center gap-2 font-display text-lg font-bold text-clinic-primary">
              <GraduationCap className="h-5 w-5 text-blue-600" />
              Education &amp; Training (Demo)
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-slate-700">
              {doctor.education.map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-blue-600" />
                  {item}
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6">
            <h3 className="flex items-center gap-2 font-display text-lg font-bold text-clinic-primary">
              <Award className="h-5 w-5 text-blue-600" />
              Certifications &amp; Memberships
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-slate-700">
              {doctor.certifications.map((cert) => (
                <li key={cert} className="flex items-start gap-2">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-blue-600" />
                  {cert}
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Weekly Availability */}
        <div className="lg:col-span-5">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <h3 className="flex items-center gap-2 font-display text-lg font-bold text-clinic-primary">
              <Clock className="h-5 w-5 text-blue-600" />
              Weekly Appointment Slots (Demo)
            </h3>
            <p className="mt-1 text-xs text-slate-500">
              Grayed-out times represent already-booked slots.
            </p>

            <div className="mt-5 space-y-4">
              {doctor.availability.map((dayEntry) => (
                <div key={dayEntry.day} className="border-b border-slate-100 pb-3 last:border-none">
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    {dayEntry.day}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {dayEntry.slots.map((slot) => (
                      <span
                        key={slot.time}
                        className={`rounded-lg px-2.5 py-1 text-xs font-medium ${
                          slot.available
                            ? 'bg-blue-50 text-blue-800 ring-1 ring-blue-200'
                            : 'bg-slate-100 text-slate-400 line-through'
                        }`}
                      >
                        {slot.time}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            <Button to={`/book?doctor=${doctor.id}`} className="mt-6 w-full">
              Schedule with {doctor.name}
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
}

