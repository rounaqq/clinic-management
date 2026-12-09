import { CalendarCheck, ChevronDown, Filter, Languages, Search, Star } from 'lucide-react';
import { useMemo, useState } from 'react';
import { CTABanner } from '../components/sections/CTABanner';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { DoctorAvatar } from '../components/ui/DoctorAvatar';
import { useSiteData } from '../context/useSiteData';
import type { ServiceCategory } from '../types/clinic';
import { formatInr } from '../utils/currency';

const specialties: Array<'All' | ServiceCategory> = [
  'All',
  'General Medicine',
  'Dermatology',
  'Cardiology',
  'Orthopaedics',
  'Physiotherapy',
  'Dentistry',
];

export function DoctorsPage() {
  const { doctors, pages } = useSiteData();
  const copy = pages.doctors;
  const [selectedSpecialty, setSelectedSpecialty] = useState<'All' | ServiceCategory>('All');
  const [searchQuery, setSearchQuery] = useState('');

  const filteredDoctors = useMemo(() => {
    return doctors.filter((doc) => {
      const matchesSpec = selectedSpecialty === 'All' || doc.specialty === selectedSpecialty;
      const query = searchQuery.trim().toLowerCase();
      const matchesQuery =
        !query ||
        doc.name.toLowerCase().includes(query) ||
        doc.specialty.toLowerCase().includes(query) ||
        doc.qualifications.toLowerCase().includes(query);
      return matchesSpec && matchesQuery;
    });
  }, [doctors, selectedSpecialty, searchQuery]);

  return (
    <div className="animate-fade-in-up">
      <section className="bg-gradient-to-b from-[#071426] via-[#0b1f3b] to-[#102b52] py-14 text-white sm:py-18">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <h1 className="text-4xl font-extrabold tracking-tight text-white sm:text-5xl">
            {copy.heading}
          </h1>
          <p className="mt-4 max-w-2xl text-lg text-slate-300">{copy.description}</p>

          <div className="mt-8 flex flex-col gap-4 sm:flex-row sm:items-center">
            <div className="relative w-full sm:w-64">
              <Filter className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-300" />
              <select
                value={selectedSpecialty}
                onChange={(e) => setSelectedSpecialty(e.target.value as 'All' | ServiceCategory)}
                aria-label="Filter by speciality"
                className="w-full cursor-pointer appearance-none rounded-full border border-white/20 bg-white/10 py-2.5 pl-10 pr-10 text-sm text-white backdrop-blur-md focus:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-400/30"
              >
                {specialties.map((spec) => (
                  <option key={spec} value={spec} className="text-slate-900">
                    {spec === 'All' ? copy.allLabel : spec}
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-300" />
            </div>

            <div className="relative w-full sm:flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-300" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={copy.searchPlaceholder}
                aria-label="Search doctors"
                className="w-full rounded-full border border-white/20 bg-white/10 py-2.5 pl-10 pr-4 text-sm text-white placeholder:text-slate-300 backdrop-blur-md focus:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-400/30"
              />
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        {filteredDoctors.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
            <p className="font-display text-lg font-bold text-slate-900">{copy.emptyHeading}</p>
            <p className="mt-1 text-sm text-slate-500">{copy.emptyDescription}</p>
            <Button
              variant="outline"
              size="sm"
              className="mt-4"
              onClick={() => {
                setSelectedSpecialty('All');
                setSearchQuery('');
              }}
            >
              {copy.showAllLabel}
            </Button>
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {filteredDoctors.map((doctor) => (
              <article
                key={doctor.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-xs transition-all hover:-translate-y-0.5 hover:border-blue-300 hover:shadow-md"
              >
                <div>
                  <div className="flex items-start gap-4">
                    <DoctorAvatar doctor={doctor} size="md" />
                    <div>
                      <Badge tone="teal">{doctor.specialty}</Badge>
                      <h2 className="mt-2 font-display text-lg font-bold text-clinic-primary">
                        {doctor.name}
                      </h2>
                      <p className="text-xs font-medium text-slate-500">{doctor.qualifications}</p>
                    </div>
                  </div>

                  <p className="mt-4 text-sm leading-relaxed text-slate-600">
                    {doctor.shortBio}
                  </p>

                  <div className="mt-4 space-y-2 border-t border-slate-100 pt-4 text-xs text-slate-600">
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1 font-semibold text-slate-900">
                        <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                        {doctor.rating.toFixed(1)} ({doctor.reviewCount} reviews)
                      </span>
                      <span>{doctor.experienceYears} years exp.</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1.5">
                        <Languages className="h-3.5 w-3.5 text-blue-600" />
                        {doctor.languages.join(', ')}
                      </span>
                      <span className="font-bold text-clinic-primary">
                        {formatInr(doctor.consultationFee)} fee
                      </span>
                    </div>
                  </div>
                </div>

                <div className="mt-6 flex items-center gap-2.5 border-t border-slate-100 pt-4">
                  <Button to={`/doctors/${doctor.slug}`} variant="outline" size="sm" className="flex-1">
                    {copy.profileLabel}
                  </Button>
                  <Button to={`/book?doctor=${doctor.id}`} size="sm" className="flex-1">
                    <CalendarCheck className="h-3.5 w-3.5" />
                    {copy.bookLabel}
                  </Button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <CTABanner />
    </div>
  );
}
