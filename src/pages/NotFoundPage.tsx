import { ArrowLeft } from 'lucide-react';
import { Button } from '../components/ui/Button';

export function NotFoundPage() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-24 text-center">
      <p className="text-xs font-bold uppercase tracking-widest text-blue-600">404</p>
      <h1 className="mt-2 font-display text-4xl font-extrabold text-clinic-primary">
        Page not found
      </h1>
      <p className="mt-3 text-base text-slate-600">
        The page you requested does not exist on CareNest. Return home or book an appointment.
      </p>
      <div className="mt-8 flex justify-center gap-3">
        <Button to="/" variant="outline">
          <ArrowLeft className="h-4 w-4" />
          Back Home
        </Button>
        <Button to="/book">Book Appointment</Button>
      </div>
    </div>
  );
}

