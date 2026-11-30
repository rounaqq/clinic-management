import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Calendar,
  CheckCircle2,
  Clock,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { DoctorAvatar } from '../components/ui/DoctorAvatar';
import { useSiteData } from '../context/useSiteData';
import { clinicService } from '../services/clinicService';
import type { AppointmentConfirmation, PatientDetails, ServiceCategory, TimeSlot } from '../types/clinic';

const STEP_LABELS = [
  'Speciality & Doctor',
  'Date',
  'Time Slot',
  'Patient Details',
  'Review',
  'Confirmation',
];

function formatLocalIsoDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function getUpcomingDates(count = 7): Array<{ iso: string; label: string; dayName: string }> {
  const result: Array<{ iso: string; label: string; dayName: string }> = [];
  const today = new Date();
  for (let i = 0; i < count; i += 1) {
    const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() + i);
    const iso = formatLocalIsoDate(d);
    const dayName = d.toLocaleDateString('en-US', { weekday: 'short' });
    const label = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    result.push({ iso, label, dayName });
  }
  return result;
}

export function BookingPage() {
  const [searchParams] = useSearchParams();
  const { doctors, services } = useSiteData();

  const initialDoctorId = searchParams.get('doctor') ?? '';
  const initialServiceId = searchParams.get('service') ?? '';

  const preselectedDoctor = doctors.find((d) => d.id === initialDoctorId);
  const preselectedService = services.find((s) => s.id === initialServiceId);

  const [step, setStep] = useState<number>(1);
  const [selectedSpecialty, setSelectedSpecialty] = useState<'All' | ServiceCategory>(
    preselectedDoctor?.specialty ?? preselectedService?.category ?? 'All',
  );
  const [selectedDoctorId, setSelectedDoctorId] = useState<string>(
    preselectedDoctor?.id ??
      (preselectedService
        ? doctors.find((d) => d.serviceIds.includes(preselectedService.id))?.id ?? ''
        : ''),
  );
  const [selectedServiceId, setSelectedServiceId] = useState<string>(
    preselectedService?.id ?? '',
  );

  const upcomingDates = useMemo(() => getUpcomingDates(8), []);
  const [selectedDate, setSelectedDate] = useState<string>(upcomingDates[0]?.iso ?? '');
  const [selectedTimeSlot, setSelectedTimeSlot] = useState<string>('');

  const [patient, setPatient] = useState<PatientDetails>({
    fullName: '',
    email: '',
    phone: '',
    dateOfBirth: '',
    visitReason: '',
    isNewPatient: true,
  });

  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [bookingError, setBookingError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [confirmation, setConfirmation] = useState<AppointmentConfirmation | null>(null);
  const [availableSlots, setAvailableSlots] = useState<TimeSlot[]>([]);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [slotsError, setSlotsError] = useState('');

  const filteredDoctors = useMemo(() => {
    if (selectedSpecialty === 'All') return doctors;
    return doctors.filter((d) => d.specialty === selectedSpecialty);
  }, [doctors, selectedSpecialty]);

  const selectedDoctor = doctors.find((d) => d.id === selectedDoctorId);
  const doctorServices = useMemo(() => {
    if (!selectedDoctor) return [];
    return clinicService.getServicesForDoctor(selectedDoctor, services);
  }, [selectedDoctor, services]);

  const matchedService =
    doctorServices.find((s) => s.id === selectedServiceId) ?? doctorServices[0];

  useEffect(() => {
    if (!selectedDoctorId || !selectedDate) return;
    let active = true;
    clinicService
      .fetchAvailableSlotsForDate(
        selectedDoctorId,
        selectedDate,
        matchedService?.durationMinutes ?? 30,
      )
      .then((slots) => {
        if (active) {
          setAvailableSlots(slots);
          setSlotsError('');
        }
      })
      .catch(() => {
        if (active) {
          // Graceful fallback if API unreachable
          setAvailableSlots(
            clinicService.getAvailableSlotsForDate(selectedDoctorId, selectedDate, doctors),
          );
          setSlotsError('Showing cached schedule (live server unavailable).');
        }
      })
      .finally(() => {
        if (active) setSlotsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [selectedDoctorId, selectedDate, doctors, matchedService?.durationMinutes]);

  function validatePatientDetails(): boolean {
    const errors: Record<string, string> = {};
    if (!patient.fullName.trim() || patient.fullName.trim().length < 2) {
      errors.fullName = 'Please enter a full name (at least 2 characters).';
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(patient.email.trim())) {
      errors.email = 'Please enter a valid email address.';
    }
    if (!/^[+\d()\s-]{7,}$/.test(patient.phone.trim())) {
      errors.phone = 'Please enter a valid phone number.';
    }
    if (!patient.dateOfBirth) {
      errors.dateOfBirth = 'Please select a date of birth.';
    }
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  }

  async function handleConfirmBooking() {
    if (!selectedDoctorId || !selectedDate || !selectedTimeSlot) return;
    setSubmitting(true);
    setBookingError('');
    try {
      const result = await clinicService.createSimulatedBooking({
        doctorId: selectedDoctorId,
        serviceId: matchedService?.id,
        date: selectedDate,
        timeSlot: selectedTimeSlot,
        patient,
      });
      setConfirmation(result);
      setStep(6);
    } catch (err) {
      setBookingError(err instanceof Error ? err.message : 'Unable to confirm appointment.');
    } finally {
      setSubmitting(false);
    }
  }

  function resetFlow() {
    setStep(1);
    setSelectedServiceId(preselectedService?.id ?? '');
    setSelectedTimeSlot('');
    setConfirmation(null);
    setFormErrors({});
    setPatient({
      fullName: '',
      email: '',
      phone: '',
      dateOfBirth: '',
      visitReason: '',
      isNewPatient: true,
    });
  }

  return (
    <div className="animate-fade-in-up bg-slate-50/70 pb-20">
      {/* Header */}
      <section className="bg-gradient-to-b from-[#071426] via-[#0b1f3b] to-[#102b52] py-10 text-white sm:py-12">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="inline-flex items-center rounded-full border border-white/15 bg-white/10 px-3.5 py-1 text-xs font-semibold text-sky-200 backdrop-blur-md">
              Online Appointment Booking (Demo Data)
            </span>
            <span className="text-xs font-medium text-slate-300">
              Demo Prototype — Do not enter real patient health data
            </span>
          </div>
          <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
            Book an Appointment
          </h1>
          <p className="mt-2 text-sm text-slate-300 sm:text-base">
            Complete the steps below to select your specialist, pick an open slot, and confirm your
            appointment in the CareNest system.
          </p>

          {/* Progress Bar */}
          <ol className="mt-8 grid grid-cols-2 gap-2 sm:grid-cols-6">
            {STEP_LABELS.map((label, index) => {
              const stepNum = index + 1;
              const isCompleted = step > stepNum;
              const isCurrent = step === stepNum;
              return (
                <li
                  key={label}
                  className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${
                    isCurrent
                      ? 'border-sky-400 bg-gradient-to-r from-blue-600 to-sky-500 text-white shadow-sm'
                      : isCompleted
                        ? 'border-sky-400/30 bg-white/15 text-sky-200'
                        : 'border-white/10 bg-white/5 text-slate-400'
                  }`}
                >
                  <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white/20 text-[11px]">
                    {isCompleted ? '✓' : stepNum}
                  </span>
                  <span className="truncate">{label}</span>
                </li>
              );
            })}
          </ol>
        </div>
      </section>

      {/* Main Wizard Container */}
      <section className="mx-auto mt-8 max-w-5xl px-4 sm:px-6 lg:px-8">
        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          {/* STEP 1: Select Speciality or Doctor */}
          {step === 1 && (
            <div className="space-y-6">
              <div>
                <h2 className="font-display text-xl font-bold text-clinic-primary">
                  Step 1: Select a Speciality or Doctor
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Filter by medical department or choose your preferred CareNest specialist.
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                {(
                  [
                    'All',
                    'General Medicine',
                    'Dermatology',
                    'Cardiology',
                    'Orthopaedics',
                    'Physiotherapy',
                    'Dentistry',
                  ] as const
                ).map((spec) => (
                  <button
                    key={spec}
                    type="button"
                    onClick={() => {
                      setSelectedSpecialty(spec);
                      if (
                        selectedDoctor &&
                        spec !== 'All' &&
                        selectedDoctor.specialty !== spec
                      ) {
                        setSelectedDoctorId('');
                      }
                    }}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                      selectedSpecialty === spec
                        ? 'bg-clinic-primary text-white'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {spec}
                  </button>
                ))}
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                {filteredDoctors.map((doc) => {
                  const isSelected = doc.id === selectedDoctorId;
                  return (
                    <button
                      key={doc.id}
                      type="button"
                      onClick={() => {
                        setSelectedDoctorId(doc.id);
                        const docServices = clinicService.getServicesForDoctor(doc, services);
                        setSelectedServiceId(
                          docServices.find((s) => s.id === preselectedService?.id)?.id ??
                            docServices[0]?.id ??
                            '',
                        );
                        setSelectedTimeSlot('');
                      }}
                      className={`flex items-start gap-4 rounded-2xl border p-4 text-left transition-all cursor-pointer ${
                        isSelected
                          ? 'border-clinic-primary bg-blue-50/70 ring-2 ring-blue-600/20'
                          : 'border-slate-200 hover:border-blue-300 hover:bg-slate-50'
                      }`}
                    >
                      <DoctorAvatar doctor={doc} size="sm" />
                      <div className="flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold uppercase tracking-wider text-blue-600">
                            {doc.specialty}
                          </span>
                          <span className="text-sm font-bold text-clinic-primary">
                            ${doc.consultationFee}
                          </span>
                        </div>
                        <p className="mt-0.5 font-display text-base font-bold text-slate-900">
                          {doc.name}
                        </p>
                        <p className="text-xs text-slate-500">{doc.qualifications}</p>
                      </div>
                    </button>
                  );
                })}
              </div>

              {selectedDoctor && doctorServices.length > 1 && (
                <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
                  <p className="text-xs font-bold uppercase tracking-wider text-blue-600">
                    Select Consultation Service
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {doctorServices.map((srv) => {
                      const isServiceSelected = matchedService?.id === srv.id;
                      return (
                        <button
                          key={srv.id}
                          type="button"
                          onClick={() => setSelectedServiceId(srv.id)}
                          className={`rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                            isServiceSelected
                              ? 'border-clinic-primary bg-clinic-primary text-white'
                              : 'border-slate-200 bg-white text-slate-700 hover:border-blue-300'
                          }`}
                        >
                          {srv.name} (${srv.price})
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="flex justify-end border-t border-slate-100 pt-5">
                <Button
                  disabled={!selectedDoctorId}
                  onClick={() => setStep(2)}
                >
                  Continue to Date
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}

          {/* STEP 2: Select Appointment Date */}
          {step === 2 && selectedDoctor && (
            <div className="space-y-6">
              <div>
                <h2 className="font-display text-xl font-bold text-clinic-primary">
                  Step 2: Select Appointment Date
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Booking with <strong>{selectedDoctor.name}</strong> ({selectedDoctor.specialty}).
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {upcomingDates.map((d) => {
                  const slotsForDay = clinicService.getAvailableSlotsForDate(
                    selectedDoctor.id,
                    d.iso,
                    doctors,
                  );
                  const openCount = slotsForDay.filter((s) => s.available).length;
                  const isSelected = selectedDate === d.iso;

                  return (
                    <button
                      key={d.iso}
                      type="button"
                      onClick={() => {
                        setSelectedDate(d.iso);
                        setSelectedTimeSlot('');
                      }}
                      className={`rounded-2xl border p-4 text-left transition-all cursor-pointer ${
                        isSelected
                          ? 'border-clinic-primary bg-blue-50/70 ring-2 ring-blue-600/20'
                          : 'border-slate-200 hover:border-blue-300'
                      }`}
                    >
                      <p className="text-xs font-bold uppercase text-slate-500">{d.dayName}</p>
                      <p className="mt-1 font-display text-base font-bold text-slate-900">
                        {d.label}
                      </p>
                      <p
                        className={`mt-1 text-xs font-medium ${
                          openCount > 0 ? 'text-blue-600' : 'text-slate-400'
                        }`}
                      >
                        {openCount > 0 ? `${openCount} open slots` : 'No clinic hours'}
                      </p>
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center justify-between border-t border-slate-100 pt-5">
                <Button variant="outline" onClick={() => setStep(1)}>
                  <ArrowLeft className="h-4 w-4" />
                  Back
                </Button>
                <Button disabled={!selectedDate} onClick={() => setStep(3)}>
                  Continue to Time Slot
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}

          {/* STEP 3: Select Available Time Slot */}
          {step === 3 && selectedDoctor && (
            <div className="space-y-6">
              <div>
                <h2 className="font-display text-xl font-bold text-clinic-primary">
                  Step 3: Select an Available Time Slot
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Showing demo availability for <strong>{selectedDoctor.name}</strong> on{' '}
                  <strong>{selectedDate}</strong>.
                </p>
              </div>

              {slotsError && (
                <p className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-800">
                  {slotsError}
                </p>
              )}

              {slotsLoading ? (
                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-8 text-center text-sm text-slate-500">
                  Checking live slot availability...
                </div>
              ) : availableSlots.length === 0 ? (
                <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-900">
                  <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
                  <div>
                    <p className="font-semibold">No clinic hours on this date</p>
                    <p className="mt-0.5 text-amber-800">
                      {selectedDoctor.name} does not have scheduled outpatient hours on this day.
                      Please go back and choose another date.
                    </p>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {availableSlots.map((slot) => {
                    const isSelected = selectedTimeSlot === slot.time;
                    return (
                      <button
                        key={slot.time}
                        type="button"
                        disabled={!slot.available}
                        onClick={() => setSelectedTimeSlot(slot.time)}
                        className={`flex flex-col items-center justify-center rounded-xl border px-4 py-3.5 text-sm font-semibold transition-all ${
                          !slot.available
                            ? 'cursor-not-allowed border-slate-200 bg-slate-100 text-slate-400 line-through'
                            : isSelected
                              ? 'cursor-pointer border-clinic-primary bg-clinic-primary text-white shadow-xs'
                              : 'cursor-pointer border-slate-200 bg-white text-slate-800 hover:border-blue-400 hover:bg-blue-50/50'
                        }`}
                      >
                        <span className="inline-flex items-center gap-1.5">
                          <Clock className="h-3.5 w-3.5" />
                          {slot.time}
                        </span>
                        <span className="mt-1 text-[11px] font-normal">
                          {slot.available ? 'Available' : 'Unavailable'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}

              <div className="flex items-center justify-between border-t border-slate-100 pt-5">
                <Button variant="outline" onClick={() => setStep(2)}>
                  <ArrowLeft className="h-4 w-4" />
                  Back
                </Button>
                <Button disabled={!selectedTimeSlot} onClick={() => setStep(4)}>
                  Continue to Details
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}

          {/* STEP 4: Enter Patient Details */}
          {step === 4 && (
            <div className="space-y-6">
              <div>
                <h2 className="font-display text-xl font-bold text-clinic-primary">
                  Step 4: Enter Patient Details (Demo)
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Use sample/placeholder details. No real patient information is stored in Phase 1.
                </p>
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label htmlFor="pt-name" className="block text-sm font-semibold text-slate-800">
                    Full Name *
                  </label>
                  <input
                    id="pt-name"
                    type="text"
                    value={patient.fullName}
                    onChange={(e) => setPatient({ ...patient, fullName: e.target.value })}
                    placeholder="Jordan Taylor"
                    className="mt-1.5 w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm focus:border-clinic-primary focus:outline-none focus:ring-2 focus:ring-clinic-primary/20"
                  />
                  {formErrors.fullName && (
                    <p className="mt-1 text-xs font-medium text-red-600">{formErrors.fullName}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="pt-email" className="block text-sm font-semibold text-slate-800">
                    Email Address *
                  </label>
                  <input
                    id="pt-email"
                    type="email"
                    value={patient.email}
                    onChange={(e) => setPatient({ ...patient, email: e.target.value })}
                    placeholder="jordan@example.com"
                    className="mt-1.5 w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm focus:border-clinic-primary focus:outline-none focus:ring-2 focus:ring-clinic-primary/20"
                  />
                  {formErrors.email && (
                    <p className="mt-1 text-xs font-medium text-red-600">{formErrors.email}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="pt-phone" className="block text-sm font-semibold text-slate-800">
                    Phone Number *
                  </label>
                  <input
                    id="pt-phone"
                    type="tel"
                    value={patient.phone}
                    onChange={(e) => setPatient({ ...patient, phone: e.target.value })}
                    placeholder="(555) 123-4567"
                    className="mt-1.5 w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm focus:border-clinic-primary focus:outline-none focus:ring-2 focus:ring-clinic-primary/20"
                  />
                  {formErrors.phone && (
                    <p className="mt-1 text-xs font-medium text-red-600">{formErrors.phone}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="pt-dob" className="block text-sm font-semibold text-slate-800">
                    Date of Birth *
                  </label>
                  <input
                    id="pt-dob"
                    type="date"
                    value={patient.dateOfBirth}
                    onChange={(e) => setPatient({ ...patient, dateOfBirth: e.target.value })}
                    className="mt-1.5 w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm focus:border-clinic-primary focus:outline-none focus:ring-2 focus:ring-clinic-primary/20"
                  />
                  {formErrors.dateOfBirth && (
                    <p className="mt-1 text-xs font-medium text-red-600">{formErrors.dateOfBirth}</p>
                  )}
                </div>
              </div>

              <div>
                <span className="block text-sm font-semibold text-slate-800">
                  Patient Visit Type
                </span>
                <div className="mt-2 grid grid-cols-2 gap-3 sm:max-w-md">
                  <button
                    type="button"
                    onClick={() => setPatient({ ...patient, isNewPatient: true })}
                    className={`rounded-xl border px-4 py-2.5 text-sm font-semibold transition-colors cursor-pointer ${
                      patient.isNewPatient
                        ? 'border-clinic-primary bg-blue-50/80 text-clinic-primary ring-2 ring-blue-600/20'
                        : 'border-slate-300 bg-white text-slate-700 hover:border-blue-300'
                    }`}
                  >
                    New Patient
                  </button>
                  <button
                    type="button"
                    onClick={() => setPatient({ ...patient, isNewPatient: false })}
                    className={`rounded-xl border px-4 py-2.5 text-sm font-semibold transition-colors cursor-pointer ${
                      !patient.isNewPatient
                        ? 'border-clinic-primary bg-blue-50/80 text-clinic-primary ring-2 ring-blue-600/20'
                        : 'border-slate-300 bg-white text-slate-700 hover:border-blue-300'
                    }`}
                  >
                    Returning Patient
                  </button>
                </div>
              </div>

              <div>
                <label htmlFor="pt-reason" className="block text-sm font-semibold text-slate-800">
                  Reason for Visit (Optional)
                </label>
                <textarea
                  id="pt-reason"
                  rows={3}
                  value={patient.visitReason}
                  onChange={(e) => setPatient({ ...patient, visitReason: e.target.value })}
                  placeholder="Brief note for the doctor (e.g., annual checkup, follow-up)"
                  className="mt-1.5 w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm focus:border-clinic-primary focus:outline-none focus:ring-2 focus:ring-clinic-primary/20"
                />
              </div>

              <div className="flex items-center justify-between border-t border-slate-100 pt-5">
                <Button variant="outline" onClick={() => setStep(3)}>
                  <ArrowLeft className="h-4 w-4" />
                  Back
                </Button>
                <Button
                  onClick={() => {
                    if (validatePatientDetails()) {
                      setStep(5);
                    }
                  }}
                >
                  Review Appointment
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}

          {/* STEP 5: Review Appointment Information */}
          {step === 5 && selectedDoctor && (
            <div className="space-y-6">
              <div>
                <h2 className="font-display text-xl font-bold text-clinic-primary">
                  Step 5: Review Appointment Summary
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Please verify your appointment details before confirming your booking.
                </p>
              </div>

              <div className="grid gap-6 rounded-2xl border border-slate-200 bg-slate-50/70 p-6 sm:grid-cols-2">
                <div className="space-y-3">
                  <p className="text-xs font-bold uppercase tracking-wider text-blue-600">
                    Appointment Details
                  </p>
                  <div className="flex items-center gap-3">
                    <DoctorAvatar doctor={selectedDoctor} size="sm" />
                    <div>
                      <p className="font-display font-bold text-slate-900">{selectedDoctor.name}</p>
                      <p className="text-xs text-slate-600">
                        {selectedDoctor.specialty}
                        {matchedService ? ` • ${matchedService.name}` : ''}
                      </p>
                    </div>
                  </div>
                  <div className="space-y-1 text-sm text-slate-700">
                    <p className="inline-flex items-center gap-2">
                      <Calendar className="h-4 w-4 text-blue-600" />
                      Date: <strong>{selectedDate}</strong>
                    </p>
                    <p className="flex items-center gap-2">
                      <Clock className="h-4 w-4 text-blue-600" />
                      Time: <strong>{selectedTimeSlot}</strong>
                    </p>
                    <p>
                      Consultation Fee: <strong>${selectedDoctor.consultationFee}</strong>
                    </p>
                  </div>
                </div>

                <div className="space-y-3">
                  <p className="text-xs font-bold uppercase tracking-wider text-blue-600">
                    Patient Information (Demo)
                  </p>
                  <div className="space-y-1 text-sm text-slate-700">
                    <p className="inline-flex items-center gap-2">
                      <UserCheck className="h-4 w-4 text-blue-600" />
                      <strong>{patient.fullName}</strong>{' '}
                      <span className="text-xs text-slate-500">
                        ({patient.isNewPatient ? 'New Patient' : 'Returning Patient'})
                      </span>
                    </p>
                    <p>Email: {patient.email}</p>
                    <p>Phone: {patient.phone}</p>
                    <p>Date of Birth: {patient.dateOfBirth}</p>
                    {patient.visitReason && <p>Notes: {patient.visitReason}</p>}
                  </div>
                </div>
              </div>

              {bookingError && (
                <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
                  {bookingError}
                </div>
              )}

              <div className="flex items-start gap-2.5 rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 text-xs text-blue-900">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
                <span>
                  Demo Prototype Notice: Confirming saves this demo booking to the CareNest
                  database and displays it in the Admin Portal. Please use fictional details only.
                </span>
              </div>

              <div className="flex items-center justify-between border-t border-slate-100 pt-5">
                <Button variant="outline" onClick={() => setStep(4)}>
                  <ArrowLeft className="h-4 w-4" />
                  Edit Details
                </Button>
                <Button onClick={handleConfirmBooking} disabled={submitting} size="lg">
                  {submitting ? 'Confirming...' : 'Confirm Appointment'}
                  <CheckCircle2 className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}

          {/* STEP 6: Confirmation */}
          {step === 6 && confirmation && (
            <div className="space-y-6 py-4 text-center">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
                <CheckCircle2 className="h-9 w-9" />
              </div>

              <div>
                <Badge tone="emerald">{confirmation.status}</Badge>
                <h2 className="mt-3 font-display text-2xl font-extrabold text-clinic-primary sm:text-3xl">
                  Appointment Confirmed
                </h2>
                <p className="mt-2 text-sm text-slate-600">
                  Booking Reference ID:{' '}
                  <strong className="rounded-md bg-slate-100 px-2.5 py-1 font-mono text-clinic-primary">
                    {confirmation.referenceId}
                  </strong>
                </p>
              </div>

              <div className="mx-auto max-w-lg rounded-2xl border border-slate-200 bg-slate-50 p-6 text-left text-sm text-slate-700">
                <div className="flex justify-between border-b border-slate-200 pb-3">
                  <span className="text-slate-500">Doctor</span>
                  <strong className="text-slate-900">{confirmation.doctor.name}</strong>
                </div>
                <div className="flex justify-between border-b border-slate-200 py-3">
                  <span className="text-slate-500">Speciality</span>
                  <strong className="text-slate-900">{confirmation.doctor.specialty}</strong>
                </div>
                <div className="flex justify-between border-b border-slate-200 py-3">
                  <span className="text-slate-500">Date &amp; Time</span>
                  <strong className="text-slate-900">
                    {confirmation.date} at {confirmation.timeSlot}
                  </strong>
                </div>
                <div className="flex justify-between pt-3">
                  <span className="text-slate-500">Patient (Demo)</span>
                  <strong className="text-slate-900">{confirmation.patient.fullName}</strong>
                </div>
              </div>

              <div className="flex flex-wrap justify-center gap-3 pt-2">
                <Button onClick={resetFlow} variant="outline">
                  Book Another Demo Appointment
                </Button>
                <Button to="/">Return to Home</Button>
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

