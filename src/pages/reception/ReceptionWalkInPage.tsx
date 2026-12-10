import {
  BadgeCheck,
  CalendarClock,
  CalendarDays,
  CreditCard,
  Loader2,
  Printer,
  Search,
  UserPlus,
  UserRound,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Button } from '../../components/ui/Button';
import {
  adminApi,
  type ReceptionDoctor,
  type ReceptionPatientSummary,
  type ReceptionService,
  type ReceptionSlot,
  type WalkInResult,
} from '../../services/adminApi';
import { formatInr } from '../../utils/currency';
import { formatDateDdMmYyyy } from '../../utils/date';

type LookupState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'found'; patient: ReceptionPatientSummary }
  | { status: 'new' }
  | { status: 'conflict' };

const PAYMENT_METHODS = ['Cash', 'Card', 'UPI', 'Other'] as const;

function todayIso(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date());
}

const inputBase =
  'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-[#07162c] outline-none focus:border-[#1d4ed8] focus:ring-2 focus:ring-blue-100';
const labelBase = 'mb-1 block text-xs font-semibold text-slate-600';

export function ReceptionWalkInPage() {
  const [searchParams] = useSearchParams();
  // Set when the desk books directly from a follow-up record.
  const followupId = searchParams.get('followupId') ?? '';
  const presetPatientId = searchParams.get('patientId') ?? '';

  const [doctors, setDoctors] = useState<ReceptionDoctor[]>([]);
  const [services, setServices] = useState<ReceptionService[]>([]);

  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [lookup, setLookup] = useState<LookupState>({ status: 'idle' });
  const [patientId, setPatientId] = useState('');
  const [fullName, setFullName] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');

  const [doctorId, setDoctorId] = useState('');
  const [serviceId, setServiceId] = useState('');
  const [date, setDate] = useState(todayIso());
  const [timeSlot, setTimeSlot] = useState('');
  const [slots, setSlots] = useState<ReceptionSlot[]>([]);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [visitReason, setVisitReason] = useState('');
  const [nextVisitDate, setNextVisitDate] = useState('');
  const [followUpNotes, setFollowUpNotes] = useState('');

  const [paymentMethod, setPaymentMethod] = useState<string>('Cash');
  const [paymentStatus, setPaymentStatus] = useState<string>('Paid');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState<WalkInResult | null>(null);

  const selectedDoctor = useMemo(() => doctors.find((d) => d.id === doctorId), [doctors, doctorId]);
  const selectedService = useMemo(() => services.find((s) => s.id === serviceId), [services, serviceId]);
  const durationMinutes = selectedService?.durationMinutes ?? 30;
  const consultationFee = selectedDoctor?.consultationFee ?? 0;

  useEffect(() => {
    void (async () => {
      try {
        const [d, s] = await Promise.all([adminApi.getReceptionDoctors(), adminApi.getReceptionServices()]);
        setDoctors(d.doctors);
        setServices(s.services);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to load clinic reference data.');
      }
    })();
  }, []);

  // Returning-patient recognition: debounced lookup by phone (>=10 digits) or email.
  useEffect(() => {
    const digits = phone.replace(/\D/g, '');
    const hasPhone = digits.length >= 10;
    const hasEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
    if (!hasPhone && !hasEmail) {
      setLookup({ status: 'idle' });
      return;
    }
    const timer = window.setTimeout(() => {
      setLookup({ status: 'loading' });
      adminApi
        .lookupReceptionPatient(phone, email)
        .then((res) => {
          if (res.status === 'found') {
            setLookup({ status: 'found', patient: res.patient });
            setPatientId(res.patient.id);
            setFullName(res.patient.fullName);
            setDateOfBirth(res.patient.dateOfBirth);
          } else if (res.status === 'conflict') {
            setLookup({ status: 'conflict' });
          } else {
            setLookup({ status: 'new' });
            setPatientId('');
          }
        })
        .catch(() => setLookup({ status: 'idle' }));
    }, 500);
    return () => window.clearTimeout(timer);
  }, [phone, email]);

  // Pre-fill the patient when arriving from a follow-up "Book appointment".
  useEffect(() => {
    if (!presetPatientId) return;
    void (async () => {
      try {
        const detail = await adminApi.getReceptionPatient(presetPatientId);
        setPhone(detail.patient.phone);
        if (detail.patient.email) setEmail(detail.patient.email);
        setPatientId(detail.patient.id);
        setFullName(detail.patient.fullName);
        setDateOfBirth(detail.patient.dateOfBirth);
      } catch {
        // Fall back to manual entry if the record cannot be loaded.
      }
    })();
  }, [presetPatientId]);

  const loadSlots = useCallback(async () => {
    if (!doctorId || !date) {
      setSlots([]);
      return;
    }
    setSlotsLoading(true);
    try {
      const res = await adminApi.getReceptionSlots(doctorId, date, durationMinutes);
      setSlots(res.slots);
    } catch {
      setSlots([]);
    } finally {
      setSlotsLoading(false);
    }
  }, [doctorId, date, durationMinutes]);

  useEffect(() => {
    setTimeSlot('');
    void loadSlots();
  }, [loadSlots]);

  function resetForm() {
    setPhone('');
    setEmail('');
    setLookup({ status: 'idle' });
    setPatientId('');
    setFullName('');
    setDateOfBirth('');
    setDoctorId('');
    setServiceId('');
    setDate(todayIso());
    setTimeSlot('');
    setVisitReason('');
    setNextVisitDate('');
    setFollowUpNotes('');
    setPaymentMethod('Cash');
    setPaymentStatus('Paid');
    setError('');
    setSuccess(null);
  }

  const canSubmit =
    !submitting &&
    lookup.status !== 'conflict' &&
    !!doctorId &&
    !!timeSlot &&
    phone.replace(/\D/g, '').length >= 10 &&
    (lookup.status === 'found' || (fullName.trim().length >= 2 && !!dateOfBirth));

  async function handleSubmit() {
    if (!canSubmit) return;
    setSubmitting(true);
    setError('');
    try {
      const result = await adminApi.createWalkIn({
        doctorId,
        serviceId: serviceId || undefined,
        date,
        timeSlot,
        visitReason: visitReason.trim() || undefined,
        paymentMethod,
        paymentStatus,
        nextVisitDate: nextVisitDate || undefined,
        followUpNotes: followUpNotes.trim() || undefined,
        followupId: followupId || undefined,
        patient:
          lookup.status === 'found'
            ? { patientId, phone, email }
            : { fullName, email, phone, dateOfBirth },
      });
      setSuccess(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to complete the registration.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handlePrint(appointmentId: string) {
    try {
      const receipt = await adminApi.getReceptionAppointmentPayment(appointmentId);
      const a = receipt.appointment;
      const rows: Array<[string, string]> = [
        ['Reference ID', a.reference_id],
        ['Patient', a.patient_name],
        ['Phone', a.patient_phone],
        ['Doctor', `${a.doctor_name} (${a.specialty})`],
        ['Service', a.service_name ?? '—'],
        ['Date', a.appointment_date],
        ['Time', a.time_slot],
        ['Consultation Fee', formatInr(a.consultation_fee)],
        ['Payment Method', receipt.payment?.method ?? '—'],
        ['Payment Status', receipt.payment?.status ?? '—'],
        ['Recorded By', receipt.payment?.recordedBy ?? '—'],
      ];
      const html = `<!doctype html><html><head><title>Receipt ${a.reference_id}</title>
        <style>body{font-family:Arial,sans-serif;padding:32px;color:#0f172a}
        h1{font-size:18px;margin:0 0 4px}p.sub{margin:0 0 20px;color:#64748b;font-size:12px}
        table{width:100%;border-collapse:collapse;font-size:13px}
        td{padding:8px 0;border-bottom:1px solid #e2e8f0}td:first-child{color:#64748b;width:40%}
        .foot{margin-top:24px;font-size:11px;color:#94a3b8}</style></head><body>
        <h1>CareNest Clinic — Front Desk Receipt</h1>
        <p class="sub">Boulevard Road, Srinagar, Jammu &amp; Kashmir</p>
        <table>${rows.map(([k, v]) => `<tr><td>${k}</td><td>${v}</td></tr>`).join('')}</table>
        <p class="foot">This is a computer-generated receipt.</p>
        </body></html>`;
      const win = window.open('', '_blank', 'width=720,height=800');
      if (win) {
        win.document.write(html);
        win.document.close();
        win.focus();
        win.print();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load the receipt.');
    }
  }

  if (success) {
    return (
      <div className="mx-auto max-w-2xl space-y-5">
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-6 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
            <BadgeCheck className="h-6 w-6" />
          </div>
          <h1 className="font-display text-lg font-bold text-[#07162c]">Walk-in registered</h1>
          <p className="mt-1 text-sm text-slate-600">
            Reference <span className="font-semibold text-[#07162c]">{success.referenceId}</span>
            {success.isNewPatient ? ' · new patient record created' : ' · existing patient'}
          </p>
          <p className="mt-1 text-sm text-slate-600">
            Consultation fee {formatInr(success.consultationFee)} · {success.payment.method} ·{' '}
            {success.payment.status}
          </p>
          {success.followUp && (
            <p className="mt-1 text-sm text-slate-600">
              Follow-up scheduled for {formatDateDdMmYyyy(success.followUp.nextVisitDate)}
            </p>
          )}
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            <Button type="button" onClick={() => void handlePrint(success.appointmentId)}>
              <Printer className="h-4 w-4" />
              Print receipt
            </Button>
            <Button type="button" variant="outline" onClick={resetForm}>
              <UserPlus className="h-4 w-4" />
              New registration
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-xl font-bold text-[#07162c]">Walk-in Registration</h1>
        <p className="text-sm text-slate-500">
          Register an in-person patient and record the consultation payment at the desk.
        </p>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
          {error}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Patient identification */}
        <section className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="mb-4 flex items-center gap-2">
            <UserRound className="h-4 w-4 text-[#1d4ed8]" />
            <h2 className="font-display text-sm font-bold text-[#07162c]">Patient</h2>
          </div>

          <div className="space-y-3">
            <div>
              <label className={labelBase} htmlFor="wi-phone">
                Mobile number (required)
              </label>
              <input
                id="wi-phone"
                className={inputBase}
                inputMode="tel"
                placeholder="+91 98765 43210"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
            </div>
            <div>
              <label className={labelBase} htmlFor="wi-email">
                Email (optional)
              </label>
              <input
                id="wi-email"
                className={inputBase}
                type="email"
                placeholder="patient@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
          </div>

          <div className="mt-4">
            {lookup.status === 'loading' && (
              <p className="flex items-center gap-2 text-xs text-slate-500">
                <Loader2 className="h-3.5 w-3.5 animate-spin" /> Searching patient records…
              </p>
            )}
            {lookup.status === 'found' && (
              <div className="flex items-start gap-2 rounded-lg border border-blue-200 bg-blue-50 px-3 py-2.5 text-xs text-blue-800">
                <Search className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <span>
                  <span className="font-semibold">Returning patient found:</span> {lookup.patient.fullName} ·{' '}
                  {lookup.patient.phone}
                  <span className="block text-blue-600">
                    {lookup.patient.appointmentCount} previous visit(s)
                  </span>
                </span>
              </div>
            )}
            {lookup.status === 'new' && phone.replace(/\D/g, '').length >= 10 && (
              <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2.5 text-xs font-medium text-amber-700">
                No existing record — enter the patient’s full name and date of birth.
              </p>
            )}
            {lookup.status === 'conflict' && (
              <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-xs font-medium text-red-700">
                This mobile number and email belong to different patient records. Please verify the details.
              </p>
            )}
          </div>

          {lookup.status === 'new' && (
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <div>
                <label className={labelBase} htmlFor="wi-name">
                  Full name
                </label>
                <input
                  id="wi-name"
                  className={inputBase}
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                />
              </div>
              <div>
                <label className={labelBase} htmlFor="wi-dob">
                  Date of birth
                </label>
                <input
                  id="wi-dob"
                  className={inputBase}
                  type="date"
                  value={dateOfBirth}
                  onChange={(e) => setDateOfBirth(e.target.value)}
                />
              </div>
            </div>
          )}
        </section>

        {/* Appointment */}
        <section className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="mb-4 flex items-center gap-2">
            <CalendarDays className="h-4 w-4 text-[#1d4ed8]" />
            <h2 className="font-display text-sm font-bold text-[#07162c]">Appointment</h2>
          </div>

          <div className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className={labelBase} htmlFor="wi-doctor">
                  Doctor
                </label>
                <select
                  id="wi-doctor"
                  className={inputBase}
                  value={doctorId}
                  onChange={(e) => setDoctorId(e.target.value)}
                >
                  <option value="">Select doctor</option>
                  {doctors.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name} — {d.specialty}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className={labelBase} htmlFor="wi-date">
                  Date
                </label>
                <input
                  id="wi-date"
                  className={inputBase}
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                />
              </div>
            </div>

            <div>
              <label className={labelBase} htmlFor="wi-service">
                Service (optional)
              </label>
              <select
                id="wi-service"
                className={inputBase}
                value={serviceId}
                onChange={(e) => setServiceId(e.target.value)}
              >
                <option value="">General consultation ({30} min)</option>
                {services.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} — {s.durationMinutes} min · {formatInr(s.price)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className={labelBase}>Time slot</label>
              {!doctorId ? (
                <p className="text-xs text-slate-400">Select a doctor to view available slots.</p>
              ) : slotsLoading ? (
                <p className="flex items-center gap-2 text-xs text-slate-500">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" /> Loading slots…
                </p>
              ) : slots.length === 0 ? (
                <p className="text-xs text-slate-400">No schedule published for this doctor on {date}.</p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {slots.map((slot) => (
                    <button
                      key={slot.time}
                      type="button"
                      disabled={!slot.available}
                      onClick={() => setTimeSlot(slot.time)}
                      className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                        timeSlot === slot.time
                          ? 'border-[#1d4ed8] bg-[#1d4ed8] text-white'
                          : slot.available
                            ? 'border-slate-200 bg-white text-[#07162c] hover:border-blue-300 hover:bg-blue-50'
                            : 'cursor-not-allowed border-slate-100 bg-slate-50 text-slate-300 line-through'
                      }`}
                    >
                      {slot.time}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div>
              <label className={labelBase} htmlFor="wi-reason">
                Visit reason (optional)
              </label>
              <input
                id="wi-reason"
                className={inputBase}
                placeholder="e.g. Fever and sore throat"
                value={visitReason}
                onChange={(e) => setVisitReason(e.target.value)}
              />
            </div>

            {followupId ? (
              <div className="flex items-start gap-2 rounded-lg border border-blue-200 bg-blue-50 px-3 py-2.5 text-xs text-blue-800">
                <CalendarClock className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <span>
                  Booking from a follow-up record — this appointment is linked to it and the
                  follow-up will be marked <span className="font-semibold">Visit Scheduled</span>.
                </span>
              </div>
            ) : (
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                <div className="mb-2 flex items-center gap-2">
                  <CalendarClock className="h-3.5 w-3.5 text-[#1d4ed8]" />
                  <span className="text-xs font-semibold text-slate-600">Follow-up (optional)</span>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className={labelBase} htmlFor="wi-next-visit">
                      Next visit date
                    </label>
                    <input
                      id="wi-next-visit"
                      className={inputBase}
                      type="date"
                      value={nextVisitDate}
                      onChange={(e) => setNextVisitDate(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className={labelBase} htmlFor="wi-followup-notes">
                      Follow-up notes
                    </label>
                    <input
                      id="wi-followup-notes"
                      className={inputBase}
                      placeholder="e.g. Review after 2 weeks"
                      value={followUpNotes}
                      onChange={(e) => setFollowUpNotes(e.target.value)}
                    />
                  </div>
                </div>
                <p className="mt-2 text-[11px] text-slate-400">
                  A follow-up is a reminder only — it does not reserve a slot or charge the patient.
                </p>
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Payment */}
      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="mb-4 flex items-center gap-2">
          <CreditCard className="h-4 w-4 text-[#1d4ed8]" />
          <h2 className="font-display text-sm font-bold text-[#07162c]">Payment</h2>
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          <div>
            <label className={labelBase} htmlFor="wi-method">
              Method
            </label>
            <select
              id="wi-method"
              className={inputBase}
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value)}
            >
              {PAYMENT_METHODS.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelBase} htmlFor="wi-status">
              Status
            </label>
            <select
              id="wi-status"
              className={inputBase}
              value={paymentStatus}
              onChange={(e) => setPaymentStatus(e.target.value)}
            >
              <option value="Paid">Paid</option>
              <option value="Pending">Pending</option>
            </select>
          </div>
          <div>
            <label className={labelBase}>Amount (consultation fee)</label>
            <div className="flex h-[38px] items-center rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm font-semibold text-[#07162c]">
              {selectedDoctor ? formatInr(consultationFee) : '—'}
            </div>
          </div>
        </div>

        <div className="mt-5 flex items-center justify-between">
          <p className="text-xs text-slate-400">
            Fees are calculated from the doctor’s configured rate and stored server-side.
          </p>
          <Button type="button" onClick={() => void handleSubmit()} disabled={!canSubmit}>
            {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <UserPlus className="h-4 w-4" />}
            Register walk-in
          </Button>
        </div>
      </section>
    </div>
  );
}
