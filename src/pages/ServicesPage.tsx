import { ArrowRight, Check, Clock, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { CTABanner } from '../components/sections/CTABanner';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { ServiceIcon } from '../components/ui/ServiceIcon';
import { useSiteData } from '../context/useSiteData';
import type { ServiceCategory } from '../types/clinic';

const categories: Array<'All' | ServiceCategory> = [
  'All',
  'General Medicine',
  'Dermatology',
  'Cardiology',
  'Orthopaedics',
  'Physiotherapy',
  'Dentistry',
];

export function ServicesPage() {
  const { services } = useSiteData();
  const [selectedCategory, setSelectedCategory] = useState<'All' | ServiceCategory>('All');
  const [searchQuery, setSearchQuery] = useState('');

  const filteredServices = useMemo(() => {
    return services.filter((service) => {
      const matchesCategory =
        selectedCategory === 'All' || service.category === selectedCategory;
      const query = searchQuery.trim().toLowerCase();
      const matchesQuery =
        !query ||
        service.name.toLowerCase().includes(query) ||
        service.shortDescription.toLowerCase().includes(query) ||
        service.category.toLowerCase().includes(query);
      return matchesCategory && matchesQuery;
    });
  }, [services, selectedCategory, searchQuery]);

  return (
    <div className="animate-fade-in-up">
      <section className="bg-gradient-to-b from-[#071426] via-[#0b1f3b] to-[#102b52] py-14 text-white sm:py-18">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <span className="mb-3 inline-flex items-center rounded-full border border-white/15 bg-white/10 px-3.5 py-1 text-xs font-semibold text-sky-200 backdrop-blur-md">
            Services &amp; Specialities (Demo Data)
          </span>
          <h1 className="text-4xl font-extrabold tracking-tight text-white sm:text-5xl">
            Six outpatient specialities with transparent fees
          </h1>
          <p className="mt-4 max-w-2xl text-lg text-slate-300">
            Explore our six medical departments. Select any speciality to book directly with a
            CareNest specialist.
          </p>

          <div className="mt-8 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap gap-2">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`rounded-full px-4 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                    selectedCategory === cat
                      ? 'bg-gradient-to-r from-blue-600 to-sky-500 text-white shadow-sm'
                      : 'border border-white/15 bg-white/10 text-slate-200 hover:bg-white/20'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="relative w-full lg:w-72">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-300" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search specialities..."
                aria-label="Search medical services"
                className="w-full rounded-full border border-white/20 bg-white/10 py-2.5 pl-10 pr-4 text-sm text-white placeholder:text-slate-300 backdrop-blur-md focus:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-400/30"
              />
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        {filteredServices.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
            <p className="font-display text-lg font-bold text-slate-900">
              No matching specialities found
            </p>
            <p className="mt-1 text-sm text-slate-500">
              Try clearing your search or selecting another department.
            </p>
            <Button
              variant="outline"
              size="sm"
              className="mt-4"
              onClick={() => {
                setSelectedCategory('All');
                setSearchQuery('');
              }}
            >
              Reset Filters
            </Button>
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-2">
            {filteredServices.map((service) => (
              <article
                key={service.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-xs transition-all hover:border-blue-300 hover:shadow-md sm:p-7"
              >
                <div>
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-center gap-3.5">
                      <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                        <ServiceIcon name={service.iconName} className="h-6 w-6" />
                      </span>
                      <div>
                        <Badge tone="slate">{service.category}</Badge>
                        <h2 className="mt-1.5 font-display text-xl font-bold text-clinic-primary">
                          {service.name}
                        </h2>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-display text-2xl font-extrabold text-clinic-primary">
                        ${service.price}
                      </p>
                      <p className="inline-flex items-center gap-1 text-xs text-slate-500">
                        <Clock className="h-3 w-3" /> {service.durationMinutes} min
                      </p>
                    </div>
                  </div>

                  <p className="mt-4 text-sm leading-relaxed text-slate-600">
                    {service.fullDescription}
                  </p>

                  <ul className="mt-5 space-y-2 border-t border-slate-100 pt-4">
                    {service.highlights.map((highlight) => (
                      <li
                        key={highlight}
                        className="flex items-start gap-2 text-xs font-medium text-slate-700"
                      >
                        <Check className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
                        {highlight}
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-6 flex items-center justify-end border-t border-slate-100 pt-4">
                  <Button to={`/book?service=${service.id}`} size="sm">
                    Book This Speciality
                    <ArrowRight className="h-4 w-4" />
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
