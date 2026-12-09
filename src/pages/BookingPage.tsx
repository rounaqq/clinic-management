import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  CreditCard,
  KeyRound,
  Loader2,
  LogOut,
  Mail,
  Phone,
  Receipt,
  RefreshCw,
  ShieldCheck,
  UserCheck,
  UserPlus,
  XCircle,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { DoctorAvatar } from '../components/ui/DoctorAvatar';
import { useSiteData } from '../context/useSiteData';
import {
  clinicService,
  loadRazorpayCheckout,
  type PaymentVerifyResult,
} from '../services/clinicService';
import { formatInr } from '../utils/currency';
import { formatDateDdMmYyyy, formatDateTimeDdMmYyyy } from '../utils/date';
import { isValidIndianMobile } from '../utils/phone';
import type {
  AppointmentConfirmation,
  PatientAccount,
  PatientDetails,
  PatientLookupStatus,
  PaymentSummary,
  ServiceCategory,
  TimeSlot,
} from '../types/clinic';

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
    const dayName = d.toLocaleDateString('en-IN', { weekday: 'short' });
    const label = `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`;
    result.push({ iso, label, dayName });
  }
  return result;
}

function formatPaymentMethod(method: string | null | undefined): string {
  if (!method) return '—';
  switch (method.toLowerCase()) {
    case 'upi':
      return 'UPI';
    case 'card':
      return 'Debit / Credit Card';
    case 'netbanking':
      return 'Net Banking';
    case 'wallet':
      return 'Wallet';
    case 'simulated':
      return 'Simulated (Test Mode)';
    default:
      return method;
  }
}

function paymentStatusTone(status: PaymentSummary['status']): 'emerald' | 'amber' | 'slate' {
  if (status === 'Paid') return 'emerald';
  if (status === 'Pending') return 'amber';
  return 'slate';
}

export function BookingPage() {
  const [searchParams] = useSearchParams();
  const { doctors, services, pages } = useSiteData();
  const bookingCopy = pages.booking;
  const stepLabels = bookingCopy.stepLabels;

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
  const [paymentStage, setPaymentStage] = useState<
    'idle' | 'creating' | 'awaiting' | 'verifying' | 'error'
  >('idle');
  const [paymentError, setPaymentError] = useState('');
  const [confirmation, setConfirmation] = useState<AppointmentConfirmation | null>(null);
  const [availableSlots, setAvailableSlots] = useState<TimeSlot[]>([]);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [slotsError, setSlotsError] = useState('');

  // Returning-patient recognition & identity verification
  const [lookup, setLookup] = useState<{
    status: 'idle' | 'checking' | PatientLookupStatus;
    matchedVia?: 'email' | 'phone' | 'both';
  }>({ status: 'idle' });
  const [otpRequested, setOtpRequested] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [demoCode, setDemoCode] = useState('');
  const [otpError, setOtpError] = useState('');
  const [otpLoading, setOtpLoading] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [verifiedPatient, setVerifiedPatient] = useState<PatientAccount | null>(null);
  const [verifiedToken, setVerifiedToken] = useState<string | null>(null);
  const [sessionRestoring, setSessionRestoring] = useState(false);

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
          setSlotsError('');
        }
      })
      .finally(() => {
        if (active) setSlotsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [selectedDoctorId, selectedDate, doctors, matchedService?.durationMinutes]);

  // Restore a persistent patient session from the database (works across page reloads).
  useEffect(() => {
    const token = clinicService.getStoredPatientToken();
    if (!token) return;
    let active = true;
    setSessionRestoring(true);
    clinicService
      .getPatientAccount(token)
      .then((account) => {
        if (!active) return;
        setVerifiedPatient(account);
        setVerifiedToken(token);
        setPatient((prev) => ({
          ...prev,
          fullName: account.fullName,
          email: account.email,
          phone: account.phone,
          dateOfBirth: account.dateOfBirth,
          isNewPatient: false,
        }));
      })
      .catch(() => {
        clinicService.clearPatientSession();
      })
      .finally(() => {
        if (active) setSessionRestoring(false);
      });
    return () => {
      active = false;
    };
  }, []);

  // Detect whether the entered email/phone already maps to a patient (no PII returned).
  useEffect(() => {
    if (verifiedPatient) return;
    const email = patient.email.trim();
    const phone = patient.phone.trim();
    const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
    const phoneOk = isValidIndianMobile(phone);

    if (!emailOk && !phoneOk) {
      setLookup({ status: 'idle' });
      return;
    }

    let active = true;
    setLookup({ status: 'checking' });
    const timer = setTimeout(() => {
      clinicService
        .lookupPatient({ email: emailOk ? email : undefined, phone: phoneOk ? phone : undefined })
        .then((result) => {
          if (active) setLookup({ status: result.status, matchedVia: result.matchedVia });
        })
        .catch(() => {
          if (active) setLookup({ status: 'idle' });
        });
    }, 600);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [patient.email, patient.phone, verifiedPatient]);

  // Reset the OTP challenge whenever the match result changes.
  useEffect(() => {
    if (lookup.status !== 'found') {
      setOtpRequested(false);
      setOtpCode('');
      setDemoCode('');
      setOtpError('');
    }
  }, [lookup.status]);

  async function handleRequestOtp() {
    setOtpLoading(true);
    setOtpError('');
    try {
      const { demoCode: code } = await clinicService.requestPatientOtp({
        email: patient.email.trim() || undefined,
        phone: patient.phone.trim() || undefined,
      });
      setDemoCode(code);
      setOtpRequested(true);
      setOtpCode('');
    } catch (err) {
      setOtpError(err instanceof Error ? err.message : 'Unable to send a verification code.');
    } finally {
      setOtpLoading(false);
    }
  }

  async function handleVerifyOtp() {
    if (!/^\d{6}$/.test(otpCode.trim())) {
      setOtpError('Enter the 6-digit code shown above.');
      return;
    }
    setVerifying(true);
    setOtpError('');
    try {
      const { patient: account, token } = await clinicService.verifyPatientOtp({
        email: patient.email.trim() || undefined,
        phone: patient.phone.trim() || undefined,
        code: otpCode.trim(),
      });
      setVerifiedPatient(account);
      setVerifiedToken(token);
      setPatient((prev) => ({
        ...prev,
        fullName: account.fullName,
        email: account.email,
        phone: account.phone,
        dateOfBirth: account.dateOfBirth,
        isNewPatient: false,
      }));
      setOtpRequested(false);
      setOtpCode('');
      setDemoCode('');
    } catch (err) {
      setOtpError(err instanceof Error ? err.message : 'Verification failed.');
    } finally {
      setVerifying(false);
    }
  }

  function handleForgetPatient() {
    clinicService.clearPatientSession();
    setVerifiedPatient(null);
    setVerifiedToken(null);
    setLookup({ status: 'idle' });
    setOtpRequested(false);
    setOtpCode('');
    setDemoCode('');
    setOtpError('');
    setPatient((prev) => ({
      ...prev,
      fullName: '',
      email: '',
      phone: '',
      dateOfBirth: '',
      isNewPatient: true,
    }));
  }

  function validatePatientDetails(): boolean {
    const errors: Record<string, string> = {};
    if (!patient.fullName.trim() || patient.fullName.trim().length < 2) {
      errors.fullName = 'Please enter a full name (at least 2 characters).';
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(patient.email.trim())) {
      errors.email = 'Please enter a valid email address.';
    }
    if (!isValidIndianMobile(patient.phone.trim())) {
      errors.phone = 'Please enter a valid 10-digit Indian mobile number (with +91).';
    }
    if (!patient.dateOfBirth) {
      errors.dateOfBirth = 'Please select a date of birth.';
    }
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  }

  function applyVerifiedPayment(result: PaymentVerifyResult): void {
    if (result.appointmentCreated && result.confirmation) {
      setConfirmation(result.confirmation);
      setPaymentStage('idle');
      setPaymentError('');
      setStep(6);
      return;
    }
    // Payment was captured but the appointment could not be auto-created
    // (e.g. the reservation expired). Surface the gateway message for follow-up.
    setPaymentStage('error');
    setPaymentError(
      result.message ||
        'Your payment was received but the slot could not be confirmed. Our team will contact you shortly.',
    );
  }

  async function handlePayAndConfirm() {
    if (!selectedDoctorId || !selectedDate || !selectedTimeSlot) return;
    setBookingError('');
    setPaymentError('');

    // 1. Create the order (and hold the slot) on the backend.
    setPaymentStage('creating');
    let order: Awaited<ReturnType<typeof clinicService.createPaymentOrder>>;
    try {
      order = await clinicService.createPaymentOrder({
        doctorId: selectedDoctorId,
        serviceId: matchedService?.id,
        date: selectedDate,
        timeSlot: selectedTimeSlot,
        patient,
        patientToken: verifiedToken ?? undefined,
      });
    } catch (err) {
      const code = (err as Error & { code?: string }).code;
      if (code === 'VERIFICATION_REQUIRED' || code === 'IDENTITY_CONFLICT') {
        setBookingError(err instanceof Error ? err.message : 'Please verify your details.');
        setStep(4);
        setPaymentStage('idle');
        return;
      }
      setPaymentStage('error');
      setPaymentError(err instanceof Error ? err.message : 'Unable to start the payment.');
      return;
    }

    // 2a. Simulated mode (no Razorpay keys configured on the server).
    if (order.simulated || !order.keyId) {
      setPaymentStage('verifying');
      try {
        const result = await clinicService.verifyPayment({
          orderId: order.orderId,
          simulated: true,
        });
        applyVerifiedPayment(result);
      } catch (err) {
        setPaymentStage('error');
        setPaymentError(err instanceof Error ? err.message : 'Payment verification failed.');
      }
      return;
    }

    // 2b. Live Razorpay Checkout (UPI, cards, net banking, wallets per the account settings).
    setPaymentStage('awaiting');
    const RazorpayCheckout = await loadRazorpayCheckout();
    if (!RazorpayCheckout) {
      await clinicService.cancelPaymentOrder(order.orderId, 'checkout_unavailable');
      setPaymentStage('error');
      setPaymentError(
        'Unable to load the payment gateway. Please check your connection and try again.',
      );
      return;
    }

    const checkout = new RazorpayCheckout({
      key: order.keyId,
      amount: order.amountPaise,
      currency: order.currency,
      name: 'CareNest Clinic',
      description: `${selectedDoctor?.name ?? 'Consultation'} • ${formatDateDdMmYyyy(
        selectedDate,
      )} ${selectedTimeSlot}`,
      order_id: order.orderId,
      prefill: {
        name: patient.fullName,
        email: patient.email,
        contact: patient.phone,
      },
      notes: { reference: 'CareNest Appointment' },
      theme: { color: '#07162c' },
      handler: (response) => {
        void (async () => {
          setPaymentStage('verifying');
          try {
            const result = await clinicService.verifyPayment({
              orderId: order.orderId,
              razorpayPaymentId: response.razorpay_payment_id,
              razorpaySignature: response.razorpay_signature,
            });
            applyVerifiedPayment(result);
          } catch (err) {
            setPaymentStage('error');
            setPaymentError(err instanceof Error ? err.message : 'Payment verification failed.');
          }
        })();
      },
      modal: {
        ondismiss: () => {
          void clinicService.cancelPaymentOrder(order.orderId, 'checkout_dismissed');
          setPaymentStage('error');
          setPaymentError('Payment was cancelled. You can retry whenever you are ready.');
        },
      },
    });
    checkout.open();
  }

  function resetFlow() {
    setStep(1);
    setSelectedServiceId(preselectedService?.id ?? '');
    setSelectedTimeSlot('');
    setConfirmation(null);
    setFormErrors({});
    setBookingError('');
    setPaymentStage('idle');
    setPaymentError('');
    setPatient(
      verifiedPatient
        ? {
            fullName: verifiedPatient.fullName,
            email: verifiedPatient.email,
            phone: verifiedPatient.phone,
            dateOfBirth: verifiedPatient.dateOfBirth,
            visitReason: '',
            isNewPatient: false,
          }
        : {
            fullName: '',
            email: '',
            phone: '',
            dateOfBirth: '',
            visitReason: '',
            isNewPatient: true,
          },
    );
  }

  const paymentProcessing =
    paymentStage === 'creating' || paymentStage === 'awaiting' || paymentStage === 'verifying';

  const payButtonLabel =
    paymentStage === 'creating'
      ? 'Preparing secure payment...'
      : paymentStage === 'awaiting'
        ? 'Awaiting payment...'
        : paymentStage === 'verifying'
          ? 'Verifying payment...'
          : paymentStage === 'error'
            ? 'Retry Payment'
            : 'Pay & Confirm Appointment';

  return (
    <div className="animate-fade-in-up bg-slate-50/70 pb-20">
      {/* Header */}
      <section className="bg-gradient-to-b from-[#071426] via-[#0b1f3b] to-[#102b52] py-10 text-white sm:py-12">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="inline-flex items-center rounded-full border border-white/15 bg-white/10 px-3.5 py-1 text-xs font-semibold text-sky-200 backdrop-blur-md">
              {bookingCopy.badge}
            </span>
            <span className="text-xs font-medium text-slate-300">{bookingCopy.disclaimer}</span>
          </div>
          <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
            {bookingCopy.heading}
          </h1>
          <p className="mt-2 text-sm text-slate-300 sm:text-base">{bookingCopy.description}</p>

          {/* Progress Roadmap — Desktop: all six steps horizontal with labels */}
          <ol
            className="mt-8 hidden items-start sm:flex"
            aria-label="Appointment booking progress"
          >
            {stepLabels.map((label, index) => {
              const stepNum = index + 1;
              const isCompleted = step > stepNum;
              const isCurrent = step === stepNum;
              const isLast = stepNum === stepLabels.length;
              const leftLine =
                index === 0
                  ? 'border-transparent'
                  : isCompleted || isCurrent
                    ? 'border-sky-400/60'
                    : 'border-white/15';
              const rightLine = isLast
                ? 'border-transparent'
                : isCompleted
                  ? 'border-sky-400/60'
                  : 'border-white/15';
              return (
                <li key={label} className="flex flex-1 flex-col items-center">
                  <div className="flex w-full items-center">
                    <span
                      className={`h-0 flex-1 border-t-2 border-dotted transition-colors duration-300 ${leftLine}`}
                    />
                    <span
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 text-sm font-bold transition-all duration-300 ${
                        isCompleted
                          ? 'border-sky-400 bg-sky-500 text-white'
                          : isCurrent
                            ? 'scale-110 border-sky-300 bg-blue-600 text-white ring-4 ring-sky-400/25'
                            : 'border-white/20 bg-white/5 text-slate-400'
                      }`}
                    >
                      {isCompleted ? <Check className="h-4 w-4" strokeWidth={3} /> : stepNum}
                    </span>
                    <span
                      className={`h-0 flex-1 border-t-2 border-dotted transition-colors duration-300 ${rightLine}`}
                    />
                  </div>
                  <span
                    className={`mt-3 w-full px-1 text-center text-[11px] font-semibold leading-snug transition-colors duration-300 ${
                      isCurrent ? 'text-white' : isCompleted ? 'text-sky-200' : 'text-slate-400'
                    }`}
                  >
                    {label}
                  </span>
                </li>
              );
            })}
          </ol>

          {/* Progress Roadmap — Mobile: compact dotted stepper with current title & step count */}
          <div className="mt-8 sm:hidden" aria-label="Appointment booking progress">
            <div className="rounded-2xl border border-white/10 bg-white/5 px-4 py-4 backdrop-blur-md">
              <ol className="flex items-center">
                {stepLabels.map((label, index) => {
                  const stepNum = index + 1;
                  const isCompleted = step > stepNum;
                  const isCurrent = step === stepNum;
                  const isLast = stepNum === stepLabels.length;
                  const leftLine =
                    index === 0
                      ? 'border-transparent'
                      : isCompleted || isCurrent
                        ? 'border-sky-400/60'
                        : 'border-white/15';
                  const rightLine = isLast
                    ? 'border-transparent'
                    : isCompleted
                      ? 'border-sky-400/60'
                      : 'border-white/15';
                  return (
                    <li key={label} className="flex flex-1 items-center">
                      <span
                        className={`h-0 flex-1 border-t-2 border-dotted transition-colors duration-300 ${leftLine}`}
                      />
                      <span
                        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 text-[11px] font-bold transition-all duration-300 ${
                          isCompleted
                            ? 'border-sky-400 bg-sky-500 text-white'
                            : isCurrent
                              ? 'scale-110 border-sky-300 bg-blue-600 text-white ring-4 ring-sky-400/25'
                              : 'border-white/20 bg-white/5 text-slate-400'
                        }`}
                      >
                        {isCompleted ? <Check className="h-3.5 w-3.5" strokeWidth={3} /> : stepNum}
                      </span>
                      <span
                        className={`h-0 flex-1 border-t-2 border-dotted transition-colors duration-300 ${rightLine}`}
                      />
                    </li>
                  );
                })}
              </ol>
              <div className="mt-3.5 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 border-t border-white/10 pt-3">
                <p className="text-sm font-bold leading-snug text-white">{stepLabels[step - 1]}</p>
                <span className="shrink-0 text-[11px] font-semibold uppercase tracking-wider text-sky-300">
                  Step {step} of {stepLabels.length}
                </span>
              </div>
            </div>
          </div>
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
                            {formatInr(doc.consultationFee)}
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
                          {srv.name} ({formatInr(srv.price)})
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
                  Enter your email or phone first — we&apos;ll check whether you&apos;ve visited
                  CareNest before.
                </p>
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label htmlFor="pt-email" className="block text-sm font-semibold text-slate-800">
                    Email Address *
                  </label>
                  <input
                    id="pt-email"
                    type="email"
                    value={patient.email}
                    onChange={(e) => setPatient({ ...patient, email: e.target.value })}
                    placeholder="aariz@example.com"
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
                    placeholder="+91 98765 43210"
                    className="mt-1.5 w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm focus:border-clinic-primary focus:outline-none focus:ring-2 focus:ring-clinic-primary/20"
                  />
                  {formErrors.phone && (
                    <p className="mt-1 text-xs font-medium text-red-600">{formErrors.phone}</p>
                  )}
                </div>

                {/* Returning-patient recognition panel (spans both columns) */}
                {(sessionRestoring || lookup.status !== 'idle') && (
                  <div className="sm:col-span-2">
                    {sessionRestoring ? (
                      <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-600">
                        <Loader2 className="h-4 w-4 animate-spin text-blue-600" />
                        Restoring your saved CareNest session...
                      </div>
                    ) : verifiedPatient ? (
                      <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 sm:p-5">
                        <div className="flex items-start gap-3">
                          <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-white">
                            <UserCheck className="h-5 w-5" />
                          </span>
                          <div className="flex-1">
                            <p className="font-display text-sm font-bold text-emerald-900">
                              Welcome back, {verifiedPatient.fullName.split(' ')[0]}!
                            </p>
                            <p className="mt-0.5 text-xs text-emerald-800">
                              We recognised your CareNest profile and filled in your saved details
                              below. You can update them if anything has changed.
                            </p>
                            <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-emerald-900/90">
                              <span className="inline-flex items-center gap-1.5">
                                <Mail className="h-3.5 w-3.5" /> {verifiedPatient.email}
                              </span>
                              <span className="inline-flex items-center gap-1.5">
                                <Phone className="h-3.5 w-3.5" /> {verifiedPatient.phone}
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={handleForgetPatient}
                              className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-800 underline decoration-emerald-400 underline-offset-2 hover:text-emerald-900"
                            >
                              <LogOut className="h-3.5 w-3.5" /> Not you? Use different details
                            </button>
                          </div>
                        </div>
                      </div>
                    ) : lookup.status === 'checking' ? (
                      <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-600">
                        <Loader2 className="h-4 w-4 animate-spin text-blue-600" />
                        Checking for an existing CareNest profile...
                      </div>
                    ) : lookup.status === 'found' ? (
                      <div className="rounded-2xl border border-blue-200 bg-blue-50 p-4 sm:p-5">
                        <div className="flex items-start gap-3">
                          <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blue-600 text-white">
                            {otpRequested ? (
                              <KeyRound className="h-5 w-5" />
                            ) : (
                              <ShieldCheck className="h-5 w-5" />
                            )}
                          </span>
                          <div className="flex-1">
                            {otpRequested ? (
                              <>
                                <p className="font-display text-sm font-bold text-clinic-primary">
                                  Enter your one-time verification code
                                </p>
                                <p className="mt-0.5 text-xs text-blue-900/80">
                                  We sent a 6-digit code to your registered{' '}
                                  {lookup.matchedVia === 'phone' ? 'phone number' : 'email address'}.
                                  Enter it below to continue.
                                </p>
                                <div className="mt-2 inline-flex items-center gap-2 rounded-lg border border-dashed border-blue-400 bg-white px-3 py-1.5">
                                  <span className="text-[11px] font-semibold uppercase tracking-wider text-blue-500">
                                    Demo code
                                  </span>
                                  <span className="font-mono text-sm font-bold text-clinic-primary">
                                    {demoCode}
                                  </span>
                                </div>
                                <div className="mt-3 flex flex-wrap items-center gap-2">
                                  <input
                                    inputMode="numeric"
                                    maxLength={6}
                                    value={otpCode}
                                    onChange={(e) =>
                                      setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))
                                    }
                                    placeholder="123456"
                                    aria-label="One-time verification code"
                                    className="w-36 rounded-xl border border-slate-300 px-3 py-2 text-center font-mono text-base tracking-[0.3em] focus:border-clinic-primary focus:outline-none focus:ring-2 focus:ring-clinic-primary/20"
                                  />
                                  <Button
                                    type="button"
                                    size="sm"
                                    onClick={handleVerifyOtp}
                                    disabled={verifying}
                                  >
                                    {verifying ? (
                                      <>
                                        <Loader2 className="h-4 w-4 animate-spin" /> Verifying...
                                      </>
                                    ) : (
                                      'Verify & Continue'
                                    )}
                                  </Button>
                                  <button
                                    type="button"
                                    onClick={handleRequestOtp}
                                    disabled={otpLoading}
                                    className="text-xs font-semibold text-blue-700 hover:underline disabled:opacity-50"
                                  >
                                    Resend code
                                  </button>
                                </div>
                              </>
                            ) : (
                              <>
                                <p className="font-display text-sm font-bold text-clinic-primary">
                                  We found an existing CareNest profile
                                </p>
                                <p className="mt-0.5 text-xs text-blue-900/80">
                                  For your security, verify your identity with a one-time code before
                                  we load your personal details.
                                </p>
                                <div className="mt-3">
                                  <Button
                                    type="button"
                                    size="sm"
                                    onClick={handleRequestOtp}
                                    disabled={otpLoading}
                                  >
                                    {otpLoading ? (
                                      <>
                                        <Loader2 className="h-4 w-4 animate-spin" /> Sending...
                                      </>
                                    ) : (
                                      <>
                                        <KeyRound className="h-4 w-4" /> Verify with OTP
                                      </>
                                    )}
                                  </Button>
                                </div>
                              </>
                            )}
                            {otpError && (
                              <p className="mt-2 text-xs font-medium text-red-600">{otpError}</p>
                            )}
                          </div>
                        </div>
                      </div>
                    ) : lookup.status === 'conflict' ? (
                      <div className="flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
                        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
                        <span>
                          This email and phone number belong to two different CareNest profiles.
                          Please use matching details or contact the clinic for help.
                        </span>
                      </div>
                    ) : (
                      <div className="flex items-start gap-3 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-600">
                        <UserPlus className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
                        <span>
                          No existing profile found for these details — you&apos;ll be registered as
                          a new patient.
                        </span>
                      </div>
                    )}
                  </div>
                )}

                <div>
                  <label htmlFor="pt-name" className="block text-sm font-semibold text-slate-800">
                    Full Name *
                  </label>
                  <input
                    id="pt-name"
                    type="text"
                    value={patient.fullName}
                    onChange={(e) => setPatient({ ...patient, fullName: e.target.value })}
                    placeholder="Aariz Khan"
                    className="mt-1.5 w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm focus:border-clinic-primary focus:outline-none focus:ring-2 focus:ring-clinic-primary/20"
                  />
                  {formErrors.fullName && (
                    <p className="mt-1 text-xs font-medium text-red-600">{formErrors.fullName}</p>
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

              {!verifiedPatient && (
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
              )}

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

              {lookup.status === 'conflict' && (
                <p className="text-xs font-medium text-red-600">
                  Please adjust your email or phone so both belong to the same profile before
                  continuing.
                </p>
              )}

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
                      Date: <strong>{formatDateDdMmYyyy(selectedDate)}</strong>
                    </p>
                    <p className="flex items-center gap-2">
                      <Clock className="h-4 w-4 text-blue-600" />
                      Time: <strong>{selectedTimeSlot}</strong>
                    </p>
                    <p>
                      Consultation Fee: <strong>{formatInr(selectedDoctor.consultationFee)}</strong>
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
                    <p>Date of Birth: {formatDateDdMmYyyy(patient.dateOfBirth)}</p>
                    {patient.visitReason && <p>Notes: {patient.visitReason}</p>}
                  </div>
                </div>
              </div>

              {bookingError && (
                <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
                  {bookingError}
                </div>
              )}

              {/* Payment */}
              <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-start gap-3">
                    <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-clinic-primary/5 text-clinic-primary">
                      <CreditCard className="h-5 w-5" />
                    </span>
                    <div>
                      <p className="font-display text-sm font-bold text-clinic-primary">
                        Secure Online Payment
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        Pay the consultation fee to confirm your appointment.
                      </p>
                      <p className="mt-1 text-[11px] font-medium text-slate-500">
                        UPI • Debit Card • Credit Card • Net Banking
                      </p>
                    </div>
                  </div>
                  <div className="text-left sm:text-right">
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Amount Payable
                    </p>
                    <p className="font-display text-2xl font-extrabold text-clinic-primary">
                      {formatInr(selectedDoctor.consultationFee)}
                    </p>
                  </div>
                </div>

                {paymentStage !== 'idle' && paymentStage !== 'error' && (
                  <div className="mt-4 flex items-center gap-2.5 rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-900">
                    <Loader2 className="h-4 w-4 shrink-0 animate-spin text-blue-600" />
                    <span>
                      {paymentStage === 'creating' && 'Creating a secure payment order...'}
                      {paymentStage === 'awaiting' && 'Waiting for you to complete the payment...'}
                      {paymentStage === 'verifying' &&
                        'Verifying your payment with the gateway...'}
                    </span>
                  </div>
                )}

                {paymentStage === 'error' && paymentError && (
                  <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
                    <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
                    <div>
                      <p className="font-semibold">Payment not completed</p>
                      <p className="mt-0.5 text-red-700">{paymentError}</p>
                      <p className="mt-1 text-xs text-red-700/80">
                        Your slot is held for a short time — you can safely retry below.
                      </p>
                    </div>
                  </div>
                )}

                <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 text-xs text-blue-900">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
                  <span>
                    Payments are processed by Razorpay. Your card details are never stored by
                    CareNest, and no health information is shared with the payment gateway.
                  </span>
                </div>
              </div>

              <div className="flex flex-col-reverse items-stretch justify-between gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:items-center">
                <Button
                  variant="outline"
                  onClick={() => setStep(4)}
                  disabled={paymentProcessing}
                >
                  <ArrowLeft className="h-4 w-4" />
                  Edit Details
                </Button>
                <Button onClick={handlePayAndConfirm} disabled={paymentProcessing} size="lg">
                  {paymentProcessing ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      {payButtonLabel}
                    </>
                  ) : paymentStage === 'error' ? (
                    <>
                      <RefreshCw className="h-4 w-4" />
                      {payButtonLabel}
                    </>
                  ) : (
                    <>
                      <CreditCard className="h-4 w-4" />
                      {payButtonLabel}
                    </>
                  )}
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
                <Badge tone="emerald">Paid &amp; Confirmed</Badge>
                <h2 className="mt-3 font-display text-2xl font-extrabold text-clinic-primary sm:text-3xl">
                  Appointment Confirmed
                </h2>
                <p className="mt-2 text-sm text-slate-600">
                  Your payment was received and your appointment is confirmed.
                </p>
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
                    {formatDateDdMmYyyy(confirmation.date)} at {confirmation.timeSlot}
                  </strong>
                </div>
                <div className="flex justify-between border-b border-slate-200 py-3">
                  <span className="text-slate-500">Consultation Fee</span>
                  <strong className="text-slate-900">
                    {formatInr(confirmation.doctor.consultationFee)}
                  </strong>
                </div>
                <div className="flex justify-between pt-3">
                  <span className="text-slate-500">Patient (Demo)</span>
                  <strong className="text-slate-900">{confirmation.patient.fullName}</strong>
                </div>
              </div>

              {confirmation.payment && (
                <div className="mx-auto max-w-lg rounded-2xl border border-slate-200 bg-white p-6 text-left text-sm text-slate-700">
                  <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                    <span className="inline-flex items-center gap-2 font-display text-sm font-bold text-clinic-primary">
                      <Receipt className="h-4 w-4" /> Payment Receipt
                    </span>
                    <Badge tone={paymentStatusTone(confirmation.payment.status)}>
                      {confirmation.payment.status}
                    </Badge>
                  </div>
                  <div className="flex justify-between border-b border-slate-200 py-3">
                    <span className="text-slate-500">Amount Paid</span>
                    <strong className="text-slate-900">
                      {formatInr(confirmation.payment.amount)}
                    </strong>
                  </div>
                  <div className="flex justify-between border-b border-slate-200 py-3">
                    <span className="text-slate-500">Payment Method</span>
                    <strong className="text-slate-900">
                      {formatPaymentMethod(confirmation.payment.method)}
                    </strong>
                  </div>
                  <div className="flex justify-between border-b border-slate-200 py-3">
                    <span className="text-slate-500">Payment ID</span>
                    <strong className="break-all font-mono text-xs text-slate-900">
                      {confirmation.payment.paymentId ?? '—'}
                    </strong>
                  </div>
                  <div className="flex justify-between border-b border-slate-200 py-3">
                    <span className="text-slate-500">Transaction Date</span>
                    <strong className="text-slate-900">
                      {formatDateTimeDdMmYyyy(confirmation.payment.transactionDate)}
                    </strong>
                  </div>
                  <div className="flex justify-between pt-3">
                    <span className="text-slate-500">Order ID</span>
                    <strong className="break-all font-mono text-xs text-slate-900">
                      {confirmation.payment.orderId}
                    </strong>
                  </div>
                </div>
              )}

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

