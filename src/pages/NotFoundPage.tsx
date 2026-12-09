import { ArrowLeft } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { useSiteData } from '../context/useSiteData';

export function NotFoundPage() {
  const { pages } = useSiteData();
  const copy = pages.notFound;

  return (
    <div className="mx-auto max-w-2xl px-4 py-24 text-center">
      <p className="text-xs font-bold uppercase tracking-widest text-blue-600">{copy.badge}</p>
      <h1 className="mt-2 font-display text-4xl font-extrabold text-clinic-primary">
        {copy.heading}
      </h1>
      <p className="mt-3 text-base text-slate-600">{copy.description}</p>
      <div className="mt-8 flex justify-center gap-3">
        <Button to="/" variant="outline">
          <ArrowLeft className="h-4 w-4" />
          {copy.backHomeLabel}
        </Button>
        <Button to="/book">{copy.bookLabel}</Button>
      </div>
    </div>
  );
}
