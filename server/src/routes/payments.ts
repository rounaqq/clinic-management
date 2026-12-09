import crypto from 'node:crypto';
import type { Request, Response } from 'express';
import { Router } from 'express';
import { db } from '../db/database.js';
import {
  captureRazorpayPayment,
  createRazorpayOrder,
  fetchRazorpayPayment,
  getRazorpayConfig,
  isRazorpayEnabled,
  verifyPaymentSignature,
  verifyWebhookSignature,
} from '../payments/razorpay.js';
import { intervalsOverlap, parseTimeToMinutes } from '../utils/time.js';
import { isValidEmail, isValidIsoDate, isValidPhone } from '../utils/validation.js';
import { mapDoctorsWithRelations, resolveBookingPatient } from './public.js';

export const paymentsRouter = Router();

/** How long a slot is held for the patient while they complete payment. */
const SLOT_HOLD_MINUTES = 10;
const CURRENCY = 'INR';
const isProduction = process.env.NODE_ENV === 'production' || process.env.VERCEL === '1';

interface DoctorRow {
  id: string;
  name: string;
  specialty: string;
  consultation_fee: number;
}

interface ServiceRow {
  id: string;
  slug: string;
  name: string;
  category: string;
  short_description: string;
  full_description: string;
  duration_minutes: number;
  price: number;
  featured: number | boolean;
  highlights_json: string;
  icon_name: string;
}

interface PaymentRow {
  id: string;
  patient_id: string;
  appointment_id: string | null;
  razorpay_order_id: string;
  razorpay_payment_id: string | null;
  amount: number;
  currency: string;
  status: 'Pending' | 'Paid' | 'Failed' | 'Refunded';
  method: string | null;
  error_reason: string | null;
  transaction_date: string | null;
  booking_json: string;
  created_at: string;
}

interface ReservationRow {
  id: string;
  doctor_id: string;
  appointment_date: string;
  time_slot: string;
  patient_id: string | null;
  order_id: string | null;
  status: 'Active' | 'Consumed' | 'Expired' | 'Released';
  expires_at: string;
}

interface AppointmentRow {
  id: string;
  reference_id: string;
  doctor_id: string;
  service_id: string | null;
  patient_id: string;
  appointment_date: string;
  time_slot: string;
  visit_reason: string;
  status: string;
  duration_minutes: number;
  consultation_fee: number;
  created_at: string;
}

interface PatientRow {
  id: string;
  full_name: string;
  email: string;
  phone: string;
  date_of_birth: string;
  is_new_patient: number | boolean;
}

interface BookingIntent {
  doctorId: string;
  serviceId?: string;
  date: string;
  timeSlot: string;
  visitReason?: string;
}

interface BookingBody {
  doctorId?: string;
  serviceId?: string;
  date?: string;
  timeSlot?: string;
  patientToken?: string;
  patient?: {
    fullName?: string;
    email?: string;
    phone?: string;
    dateOfBirth?: string;
    visitReason?: string;
    isNewPatient?: boolean;
  };
}

function nowIso(): string {
  return new Date().toISOString();
}

function referenceId(): string {
  return `CN-${Math.floor(100000 + Math.random() * 900000)}`;
}

function mapService(row: ServiceRow) {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    category: row.category,
    shortDescription: row.short_description,
    fullDescription: row.full_description,
    durationMinutes: Number(row.duration_minutes),
    price: Number(row.price),
    featured: Boolean(row.featured),
    highlights: JSON.parse(row.highlights_json) as string[],
    iconName: row.icon_name,
  };
}

function paymentSummary(payment: PaymentRow) {
  return {
    orderId: payment.razorpay_order_id,
    paymentId: payment.razorpay_payment_id,
    amount: Number(payment.amount),
    currency: payment.currency,
    status: payment.status,
    method: payment.method,
    transactionDate: payment.transaction_date,
    errorReason: payment.error_reason,
  };
}

/** Marks slot holds whose grace period has elapsed so the slot frees up again. */
async function expireStaleReservations(): Promise<void> {
  await db.execute(
    "UPDATE slot_reservations SET status = 'Expired' WHERE status = 'Active' AND expires_at < $1",
    [nowIso()],
  );
}

type BookingValidation =
  | {
      ok: true;
      doctor: DoctorRow;
      durationMinutes: number;
      serviceId?: string;
    }
  | { ok: false; status: number; error: string };

/**
 * Validates the booking portion of a payment request: doctor, schedule slot,
 * and overlap rules. Amounts are never taken from the client.
 */
async function validateBooking(body: BookingBody): Promise<BookingValidation> {
  const { doctorId, date, timeSlot } = body;

  if (!doctorId || !date || !isValidIsoDate(date) || !timeSlot) {
    return { ok: false, status: 400, error: 'Doctor, valid date (YYYY-MM-DD), and timeSlot are required.' };
  }

  const patient = body.patient;
  if (
    !patient?.fullName ||
    patient.fullName.trim().length < 2 ||
    !patient.email ||
    !isValidEmail(patient.email) ||
    !patient.phone ||
    !isValidPhone(patient.phone) ||
    !patient.dateOfBirth ||
    !isValidIsoDate(patient.dateOfBirth)
  ) {
    return { ok: false, status: 400, error: 'Valid patient full name, email, phone, and date of birth are required.' };
  }

  const doctor = await db.queryOne<DoctorRow>(
    'SELECT id, name, specialty, consultation_fee FROM doctors WHERE id = $1 AND active = $2',
    [doctorId, true],
  );
  if (!doctor) {
    return { ok: false, status: 404, error: 'Selected doctor was not found or is inactive.' };
  }

  const parsed = new Date(`${date}T12:00:00`);
  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const dayKey = dayNames[parsed.getDay()];

  const scheduleEntry = await db.queryOne<{ available: number | boolean }>(
    'SELECT available FROM doctor_schedules WHERE doctor_id = $1 AND day_of_week = $2 AND time_slot = $3',
    [doctorId, dayKey, timeSlot],
  );
  if (!scheduleEntry || !scheduleEntry.available) {
    return { ok: false, status: 409, error: 'Selected time slot is not available on this doctor’s schedule.' };
  }

  const resolvedService = body.serviceId
    ? await db.queryOne<ServiceRow>('SELECT * FROM services WHERE id = $1', [body.serviceId])
    : undefined;
  const durationMinutes = Number(resolvedService?.duration_minutes ?? 30);
  const requestedStart = parseTimeToMinutes(timeSlot);

  const activeBookings = await db.queryAll<{ id: string; time_slot: string; duration_minutes: number }>(
    "SELECT id, time_slot, duration_minutes FROM appointments WHERE doctor_id = $1 AND appointment_date = $2 AND status <> 'Cancelled'",
    [doctorId, date],
  );
  const overlapping = activeBookings.find((b) => {
    if (b.time_slot === timeSlot) return true;
    const existingStart = parseTimeToMinutes(b.time_slot);
    if (requestedStart === null || existingStart === null) return false;
    return intervalsOverlap(requestedStart, durationMinutes, existingStart, Number(b.duration_minutes || 30));
  });
  if (overlapping) {
    return { ok: false, status: 409, error: 'This appointment slot is already booked. Please choose another time.' };
  }

  return { ok: true, doctor, durationMinutes, serviceId: resolvedService?.id };
}

// ---- Create a Razorpay order and hold the slot ----
paymentsRouter.post('/order', async (req, res) => {
  const body = req.body as BookingBody;

  // Simulated checkout is a development-only convenience and must never be
  // reachable in a real production deployment.
  if (isProduction && !isRazorpayEnabled()) {
    res.status(503).json({ error: 'Online payments are not configured. Please contact the clinic.' });
    return;
  }

  await expireStaleReservations();

  const validation = await validateBooking(body);
  if (!validation.ok) {
    res.status(validation.status).json({ error: validation.error });
    return;
  }
  const { doctor, durationMinutes, serviceId } = validation;

  // Resolve (create/update) the patient before holding the slot so the payment
  // can always be linked to a real patient record.
  const resolved = await resolveBookingPatient(body.patient!, body.patientToken);
  if (!resolved.ok) {
    res.status(resolved.status).json({
      error: resolved.error,
      ...(resolved.code ? { code: resolved.code } : {}),
    });
    return;
  }

  // If the same patient already holds this slot from an unpaid attempt, release
  // it so retries are always possible.
  const existingHold = await db.queryOne<ReservationRow>(
    "SELECT * FROM slot_reservations WHERE doctor_id = $1 AND appointment_date = $2 AND time_slot = $3 AND status = 'Active'",
    [body.doctorId!, body.date!, body.timeSlot!],
  );
  if (existingHold) {
    if (existingHold.patient_id && existingHold.patient_id !== resolved.patientId) {
      res.status(409).json({
        error: 'This slot is temporarily held while another payment is in progress. Please try again shortly.',
      });
      return;
    }
    await db.execute("UPDATE slot_reservations SET status = 'Released' WHERE id = $1", [existingHold.id]);
  }

  const expiresAt = new Date(Date.now() + SLOT_HOLD_MINUTES * 60 * 1000).toISOString();
  const reservationId = `resv-${crypto.randomUUID().slice(0, 10)}`;

  try {
    await db.execute(
      "INSERT INTO slot_reservations (id, doctor_id, appointment_date, time_slot, patient_id, status, expires_at) VALUES ($1, $2, $3, $4, $5, 'Active', $6)",
      [reservationId, body.doctorId!, body.date!, body.timeSlot!, resolved.patientId, expiresAt],
    );
  } catch {
    res.status(409).json({
      error: 'This slot was just reserved by another patient. Please choose another time.',
    });
    return;
  }

  const amountPaise = Math.round(Number(doctor.consultation_fee) * 100);
  const receipt = `rcpt-${reservationId}`.slice(0, 40);
  const notes: Record<string, string> = {
    patientId: resolved.patientId,
    doctorId: doctor.id,
    appointmentDate: body.date!,
    timeSlot: body.timeSlot!,
  };

  let orderId: string;
  if (isRazorpayEnabled()) {
    try {
      const order = await createRazorpayOrder({ amount: amountPaise, currency: CURRENCY, receipt, notes });
      orderId = order.id;
    } catch {
      await db.execute("UPDATE slot_reservations SET status = 'Released' WHERE id = $1", [reservationId]);
      res.status(502).json({ error: 'Unable to reach the payment gateway. Please try again.' });
      return;
    }
  } else {
    // Simulated fallback (no Razorpay keys configured) — see .env.example.
    orderId = `order_sim_${crypto.randomUUID().replace(/-/g, '').slice(0, 14)}`;
  }

  await db.execute('UPDATE slot_reservations SET order_id = $1 WHERE id = $2', [orderId, reservationId]);

  const paymentId = `pay-${crypto.randomUUID().slice(0, 10)}`;
  const bookingIntent: BookingIntent = {
    doctorId: doctor.id,
    serviceId,
    date: body.date!,
    timeSlot: body.timeSlot!,
    visitReason: (body.patient?.visitReason ?? '').trim(),
  };
  await db.execute(
    "INSERT INTO payments (id, patient_id, appointment_id, razorpay_order_id, amount, currency, status, booking_json) VALUES ($1, $2, $3, $4, $5, $6, 'Pending', $7)",
    [paymentId, resolved.patientId, null, orderId, Number(doctor.consultation_fee), CURRENCY, JSON.stringify(bookingIntent)],
  );

  const config = getRazorpayConfig();
  res.status(201).json({
    orderId,
    amount: Number(doctor.consultation_fee),
    amountPaise,
    currency: CURRENCY,
    keyId: config.enabled ? config.keyId : null,
    simulated: !config.enabled,
    reservationExpiresAt: expiresAt,
    doctorName: doctor.name,
    patientName: resolved.fullName,
  });
});

/**
 * Marks a payment paid and creates the confirmed appointment exactly once.
 * Shared by the client verify step and the webhook, so both are idempotent.
 */
async function finalizePaidBooking(
  payment: PaymentRow,
  paymentId: string,
  method: string | null,
  transactionDate: string,
): Promise<{ appointmentCreated: boolean; appointmentId?: string }> {
  if (payment.appointment_id) {
    return { appointmentCreated: true, appointmentId: payment.appointment_id };
  }

  const intent = JSON.parse(payment.booking_json || '{}') as BookingIntent;
  const reservation = await db.queryOne<ReservationRow>(
    'SELECT * FROM slot_reservations WHERE order_id = $1',
    [payment.razorpay_order_id],
  );
  const doctor = await db.queryOne<DoctorRow>(
    'SELECT id, name, specialty, consultation_fee FROM doctors WHERE id = $1',
    [intent.doctorId],
  );
  const service = intent.serviceId
    ? await db.queryOne<ServiceRow>('SELECT * FROM services WHERE id = $1', [intent.serviceId])
    : undefined;
  const durationMinutes = Number(service?.duration_minutes ?? 30);

  const apptId = `apt-${crypto.randomUUID().slice(0, 8)}`;
  const ref = referenceId();

  try {
    await db.execute(
      `INSERT INTO appointments
        (id, reference_id, doctor_id, service_id, patient_id, appointment_date, time_slot, visit_reason, status, duration_minutes, consultation_fee)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'Confirmed', $9, $10)`,
      [
        apptId,
        ref,
        intent.doctorId,
        service?.id ?? null,
        payment.patient_id,
        intent.date,
        intent.timeSlot,
        (intent.visitReason ?? '').trim(),
        durationMinutes,
        Number(doctor?.consultation_fee ?? payment.amount),
      ],
    );
  } catch {
    // Payment succeeded but the slot is no longer free (e.g. it expired and was
    // taken). Record the payment for manual reconciliation by the clinic.
    await db.execute(
      "UPDATE payments SET status = 'Paid', razorpay_payment_id = $1, method = $2, transaction_date = $3, error_reason = $4 WHERE id = $5",
      [paymentId, method, transactionDate, 'slot_conflict_after_payment', payment.id],
    );
    if (reservation) {
      await db.execute("UPDATE slot_reservations SET status = 'Released' WHERE id = $1", [reservation.id]);
    }
    return { appointmentCreated: false };
  }

  const linked = await db.execute(
    "UPDATE payments SET status = 'Paid', razorpay_payment_id = $1, method = $2, transaction_date = $3, appointment_id = $4, error_reason = NULL WHERE id = $5 AND appointment_id IS NULL",
    [paymentId, method, transactionDate, apptId, payment.id],
  );
  if (linked.changes === 0) {
    // A concurrent verify/webhook already confirmed this booking — drop our
    // duplicate appointment so exactly one survives.
    await db.execute('DELETE FROM appointments WHERE id = $1', [apptId]);
    const existing = await db.queryOne<PaymentRow>('SELECT * FROM payments WHERE id = $1', [payment.id]);
    if (reservation && existing?.appointment_id) {
      await db.execute("UPDATE slot_reservations SET status = 'Consumed' WHERE id = $1", [reservation.id]);
    }
    return {
      appointmentCreated: Boolean(existing?.appointment_id),
      appointmentId: existing?.appointment_id ?? undefined,
    };
  }
  if (reservation) {
    await db.execute("UPDATE slot_reservations SET status = 'Consumed' WHERE id = $1", [reservation.id]);
  }

  // Notify the front desk of the confirmed online booking (Razorpay or simulated).
  // Best-effort: a notification failure must never undo a completed payment.
  try {
    const patient = await db.queryOne<{ full_name: string }>(
      'SELECT full_name FROM patients WHERE id = $1',
      [payment.patient_id],
    );
    const patientName = patient?.full_name ?? '';
    await db.execute(
      `INSERT INTO notifications
        (id, type, appointment_id, patient_name, doctor_name, appointment_date, time_slot, reference_id, message, is_read, dedupe_key)
       VALUES ($1, 'online_booking', $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
      [
        `ntf-${crypto.randomUUID().slice(0, 8)}`,
        apptId,
        patientName,
        doctor?.name ?? '',
        intent.date,
        intent.timeSlot,
        ref,
        `New online booking ${ref} — ${patientName || 'Patient'} with ${doctor?.name ?? 'doctor'} on ${intent.date} at ${intent.timeSlot}.`,
        false,
        `online-booking:${apptId}`,
      ],
    );
  } catch {
    // Ignore notification failures.
  }

  return { appointmentCreated: true, appointmentId: apptId };
}

async function buildConfirmation(appointmentId: string) {
  const appt = await db.queryOne<AppointmentRow>('SELECT * FROM appointments WHERE id = $1', [appointmentId]);
  if (!appt) return null;
  const doctorsList = await mapDoctorsWithRelations(true);
  const fullDoctor = doctorsList.find((d) => d.id === appt.doctor_id);
  const service = appt.service_id
    ? await db.queryOne<ServiceRow>('SELECT * FROM services WHERE id = $1', [appt.service_id])
    : undefined;
  const patient = await db.queryOne<PatientRow>('SELECT * FROM patients WHERE id = $1', [appt.patient_id]);
  const payment = await db.queryOne<PaymentRow>(
    'SELECT * FROM payments WHERE appointment_id = $1 ORDER BY created_at DESC LIMIT 1',
    [appointmentId],
  );

  return {
    referenceId: appt.reference_id,
    status: appt.status,
    createdAt: appt.created_at,
    doctor: fullDoctor,
    service: service ? mapService(service) : undefined,
    date: appt.appointment_date,
    timeSlot: appt.time_slot,
    patient: {
      fullName: patient?.full_name ?? '',
      email: patient?.email ?? '',
      phone: patient?.phone ?? '',
      dateOfBirth: patient?.date_of_birth ?? '',
      visitReason: appt.visit_reason,
      isNewPatient: Boolean(patient?.is_new_patient),
    },
    payment: payment ? paymentSummary(payment) : undefined,
  };
}

// ---- Verify a completed payment and confirm the appointment ----
paymentsRouter.post('/verify', async (req, res) => {
  const { orderId, razorpayPaymentId, razorpaySignature, simulated } = req.body as {
    orderId?: string;
    razorpayPaymentId?: string;
    razorpaySignature?: string;
    simulated?: boolean;
  };

  if (!orderId || typeof orderId !== 'string') {
    res.status(400).json({ error: 'orderId is required.' });
    return;
  }

  const payment = await db.queryOne<PaymentRow>('SELECT * FROM payments WHERE razorpay_order_id = $1', [
    orderId,
  ]);
  if (!payment) {
    res.status(404).json({ error: 'Payment order not found.' });
    return;
  }

  // Idempotent: a payment already captured returns its confirmation.
  if (payment.status === 'Paid') {
    const confirmation = payment.appointment_id
      ? await buildConfirmation(payment.appointment_id)
      : null;
    res.json({ verified: true, appointmentCreated: Boolean(confirmation), confirmation, payment: paymentSummary(payment) });
    return;
  }

  const expectedPaise = Math.round(Number(payment.amount) * 100);
  let confirmedPaymentId: string;
  let method: string | null = null;

  if (isRazorpayEnabled()) {
    if (!razorpayPaymentId || !razorpaySignature) {
      res.status(400).json({ error: 'razorpayPaymentId and razorpaySignature are required.' });
      return;
    }
    if (payment.status === 'Failed' && payment.razorpay_payment_id === razorpayPaymentId) {
      // Already recorded as failed — do not retry the same payment id.
      res.status(409).json({ error: 'This payment was already marked as failed.' });
      return;
    }
    if (!verifyPaymentSignature(orderId, razorpayPaymentId, razorpaySignature)) {
      res.status(400).json({ error: 'Payment signature verification failed.' });
      return;
    }

    let entity;
    try {
      entity = await fetchRazorpayPayment(razorpayPaymentId);
    } catch {
      res.status(502).json({ error: 'Unable to verify the payment with Razorpay.' });
      return;
    }
    if (entity.order_id !== orderId || entity.currency !== CURRENCY || entity.amount !== expectedPaise) {
      res.status(400).json({ error: 'Payment details do not match this order.' });
      return;
    }

    if (entity.status === 'authorized') {
      try {
        await captureRazorpayPayment(razorpayPaymentId, expectedPaise, CURRENCY);
      } catch {
        res.status(402).json({ error: 'Unable to capture the payment. Please try again.' });
        return;
      }
    } else if (entity.status !== 'captured') {
      await db.execute("UPDATE payments SET status = 'Failed', error_reason = $1 WHERE id = $2", [
        `razorpay_status_${entity.status}`,
        payment.id,
      ]);
      await db.execute("UPDATE slot_reservations SET status = 'Released' WHERE order_id = $1 AND status = 'Active'", [orderId]);
      res.status(402).json({ error: 'Payment was not completed. Please retry.' });
      return;
    }

    confirmedPaymentId = razorpayPaymentId;
    method = entity.method;
  } else {
    // Simulated mode: only available when no Razorpay keys are configured, and
    // never in production.
    if (isProduction) {
      res.status(503).json({ error: 'Simulated payments are not available in production.' });
      return;
    }
    if (!simulated) {
      res.status(400).json({ error: 'Simulated payments must be explicitly enabled.' });
      return;
    }
    if (payment.status !== 'Pending') {
      res.status(409).json({ error: 'This payment is no longer active. Please start a new payment.' });
      return;
    }
    confirmedPaymentId = `pay_sim_${crypto.randomUUID().replace(/-/g, '').slice(0, 14)}`;
    method = 'simulated';
  }

  const result = await finalizePaidBooking(payment, confirmedPaymentId, method, nowIso());
  const updated = await db.queryOne<PaymentRow>('SELECT * FROM payments WHERE id = $1', [payment.id]);
  const confirmation = result.appointmentId ? await buildConfirmation(result.appointmentId) : null;

  res.json({
    verified: true,
    appointmentCreated: result.appointmentCreated,
    confirmation,
    payment: updated ? paymentSummary(updated) : paymentSummary(payment),
    message: result.appointmentCreated
      ? undefined
      : 'Payment received. Our team will confirm your slot shortly.',
  });
});

// ---- Cancel / abandon an unpaid order (also releases the hold) ----
paymentsRouter.post('/cancel', async (req, res) => {
  const { orderId, reason } = req.body as { orderId?: string; reason?: string };
  if (!orderId) {
    res.status(400).json({ error: 'orderId is required.' });
    return;
  }

  const payment = await db.queryOne<PaymentRow>('SELECT * FROM payments WHERE razorpay_order_id = $1', [orderId]);
  if (!payment) {
    res.status(404).json({ error: 'Payment order not found.' });
    return;
  }
  if (payment.status === 'Paid') {
    res.status(409).json({ error: 'This payment is already completed.' });
    return;
  }

  await db.execute("UPDATE payments SET status = 'Failed', error_reason = $1 WHERE id = $2", [
    reason?.slice(0, 120) || 'cancelled_by_user',
    payment.id,
  ]);
  await db.execute("UPDATE slot_reservations SET status = 'Released' WHERE order_id = $1 AND status = 'Active'", [orderId]);

  res.json({ cancelled: true, orderId });
});

/**
 * Razorpay webhook handler. Registered with a raw body parser so the payload
 * signature can be verified against the exact bytes Razorpay sent. Errors are
 * contained here so a bad/duplicate payload can never take down the API.
 */
export async function handleRazorpayWebhook(req: Request, res: Response): Promise<void> {
  try {
    await processRazorpayWebhook(req, res);
  } catch (err) {
    console.error('Razorpay webhook processing failed:', err);
    if (!res.headersSent) {
      res.status(500).json({ error: 'Webhook processing failed.' });
    }
  }
}

async function processRazorpayWebhook(req: Request, res: Response): Promise<void> {
  const signature = String(req.headers['x-razorpay-signature'] ?? '');
  const rawBody = Buffer.isBuffer(req.body) ? req.body.toString('utf8') : String(req.body ?? '');

  if (!getRazorpayConfig().webhookSecret) {
    res.status(503).json({ error: 'Webhook secret is not configured.' });
    return;
  }
  if (!verifyWebhookSignature(rawBody, signature)) {
    res.status(400).json({ error: 'Invalid webhook signature.' });
    return;
  }

  let payload: {
    event?: string;
    payload?: { payment?: { entity?: { id?: string; order_id?: string; method?: string; error_description?: string } } };
  };
  try {
    payload = JSON.parse(rawBody);
  } catch {
    res.status(400).json({ error: 'Invalid webhook payload.' });
    return;
  }

  const event = payload.event;
  const entity = payload.payload?.payment?.entity;
  const orderId = entity?.order_id;

  if (!orderId) {
    res.json({ received: true, ignored: true });
    return;
  }

  const payment = await db.queryOne<PaymentRow>('SELECT * FROM payments WHERE razorpay_order_id = $1', [orderId]);
  if (!payment) {
    res.json({ received: true, ignored: true });
    return;
  }

  if (event === 'payment.captured' || event === 'order.paid') {
    if (payment.status !== 'Paid' && entity?.id) {
      await finalizePaidBooking(payment, entity.id, entity.method ?? null, nowIso());
    }
  } else if (event === 'payment.failed') {
    if (payment.status === 'Pending') {
      await db.execute("UPDATE payments SET status = 'Failed', error_reason = $1 WHERE id = $2", [
        entity?.error_description?.slice(0, 200) || 'payment_failed',
        payment.id,
      ]);
      await db.execute("UPDATE slot_reservations SET status = 'Released' WHERE order_id = $1 AND status = 'Active'", [orderId]);
    }
  }

  res.json({ received: true });
}
