import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';
import { Router } from 'express';
import { db } from '../db/database.js';
import { type AuthenticatedRequest, requireStaff } from '../middleware/auth.js';
import { logStaffActivity } from '../utils/audit.js';
import { intervalsOverlap, parseTimeToMinutes } from '../utils/time.js';
import {
  isValidEmail,
  isValidIsoDate,
  isValidOtp,
  isValidPhone,
  normalizeEmail,
  normalizePhone,
} from '../utils/validation.js';

export const receptionRouter = Router();

// All front-desk routes require a signed-in admin or receptionist.
receptionRouter.use(requireStaff);

const CLINIC_TIME_ZONE = 'Asia/Kolkata';
const OTP_TTL_MINUTES = 10;
const OTP_MAX_ATTEMPTS = 5;
const isProduction = process.env.NODE_ENV === 'production' || process.env.VERCEL === '1';

/** Normalises a stored timestamp to the clinic's local calendar date (YYYY-MM-DD). */
function clinicDate(value: string | Date | null | undefined): string {
  if (value === null || value === undefined) return '';
  const date =
    value instanceof Date
      ? value
      : new Date(
          String(value).includes('T') ? String(value) : `${String(value).replace(' ', 'T')}Z`,
        );
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('en-CA', { timeZone: CLINIC_TIME_ZONE }).format(date);
}

/** Today's date in the clinic's timezone, as YYYY-MM-DD. */
function clinicToday(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: CLINIC_TIME_ZONE }).format(new Date());
}

function isActiveFlag(value: number | boolean | null | undefined): boolean {
  return typeof value === 'boolean' ? value : Number(value) === 1;
}

interface AppointmentRow {
  id: string;
  reference_id: string;
  appointment_date: string;
  time_slot: string;
  status: string;
  booking_source: string;
  queue_status: string;
  consultation_fee: number;
  doctor_name: string;
  specialty: string;
  patient_name: string;
  patient_phone: string;
}

function toAppointment(row: AppointmentRow) {
  return { ...row, consultation_fee: Number(row.consultation_fee) };
}

interface PatientRow {
  id: string;
  full_name: string;
  email: string;
  phone: string;
  date_of_birth: string;
  is_new_patient: number | boolean;
  email_normalized?: string;
  phone_normalized?: string;
  created_at?: string;
}

const FOLLOWUP_STATUSES = ['Pending', 'Contacted', 'Visit Scheduled', 'Completed', 'Cancelled'];

interface FollowUpRow {
  id: string;
  patient_id: string;
  previous_visit_date: string;
  next_visit_date: string;
  notes: string;
  status: string;
  appointment_id: string | null;
  created_by: string | null;
  created_by_name: string;
  updated_at: string | null;
  created_at: string;
  patient_name?: string;
  patient_phone?: string;
}

function toFollowUp(row: FollowUpRow) {
  return {
    id: row.id,
    patientId: row.patient_id,
    patientName: row.patient_name ?? '',
    patientPhone: row.patient_phone ?? '',
    previousVisitDate: row.previous_visit_date,
    nextVisitDate: row.next_visit_date,
    notes: row.notes,
    status: row.status,
    appointmentId: row.appointment_id,
    createdByName: row.created_by_name,
    createdAt: row.created_at,
    updatedAt: row.updated_at ?? row.created_at,
  };
}

/**
 * Raises idempotent front-desk reminders for follow-ups that fall due today or
 * have slipped overdue. Reminders reuse the existing notifications table; the
 * deterministic dedupe_key (follow-up id + scheduled date) guarantees a single
 * reminder per follow-up date. Overdue reminders are never auto-cleared — they
 * persist until the follow-up is resolved (Completed/Cancelled) or a reminder
 * is booked. IST is used for all date comparisons via clinicToday().
 */
async function ensureFollowupReminders(): Promise<void> {
  const today = clinicToday();
  let due: FollowUpRow[];
  try {
    due = await db.queryAll<FollowUpRow>(
      `SELECT f.*, p.full_name AS patient_name, p.phone AS patient_phone
       FROM patient_followups f
       JOIN patients p ON p.id = f.patient_id
       WHERE f.next_visit_date <= $1
         AND f.status IN ('Pending', 'Contacted')`,
      [today],
    );
  } catch {
    // The follow-ups table may not exist yet on databases seeded before this
    // feature shipped. Reminder generation is best-effort and must never break
    // the front-desk dashboard.
    return;
  }

  for (const f of due) {
    const label = f.next_visit_date < today ? 'Overdue' : 'Today';
    try {
      await db.execute(
        `INSERT INTO notifications
          (id, type, appointment_id, followup_id, patient_name, doctor_name, appointment_date, time_slot, reference_id, message, is_read, dedupe_key)
         VALUES ($1, 'followup_reminder', $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
        [
          `ntf-${crypto.randomUUID().slice(0, 8)}`,
          f.appointment_id ?? null,
          f.id,
          f.patient_name ?? '',
          '',
          f.next_visit_date,
          '',
          '',
          `${label}: follow-up with ${f.patient_name || 'patient'} (${f.patient_phone || 'no phone'}) for ${f.next_visit_date}${f.notes ? ` — ${f.notes}` : ''}.`,
          false,
          `followup-reminder:${f.id}:${f.next_visit_date}`,
        ],
      );
    } catch {
      // A unique dedupe_key violation means this reminder already exists.
    }
  }
}

/** Sweeps due reminders and returns follow-ups grouped for the dashboard. */
async function loadFollowUpGroups() {
  await ensureFollowupReminders();
  const today = clinicToday();
  let rows: FollowUpRow[];
  try {
    rows = await db.queryAll<FollowUpRow>(
      `SELECT f.*, p.full_name AS patient_name, p.phone AS patient_phone
       FROM patient_followups f
       JOIN patients p ON p.id = f.patient_id
       ORDER BY f.next_visit_date ASC, f.created_at DESC`,
    );
  } catch {
    // The follow-ups table may not exist yet on databases seeded before this
    // feature shipped. Return an empty grouping so the dashboard still renders.
    return {
      date: today,
      counts: { today: 0, upcoming: 0, overdue: 0 },
      today: [],
      upcoming: [],
      overdue: [],
    };
  }
  const open = rows.map(toFollowUp).filter((f) => f.status !== 'Completed' && f.status !== 'Cancelled');
  return {
    date: today,
    counts: {
      today: open.filter((f) => f.nextVisitDate === today).length,
      upcoming: open.filter((f) => f.nextVisitDate > today).length,
      overdue: open.filter((f) => f.nextVisitDate < today).length,
    },
    today: open.filter((f) => f.nextVisitDate === today),
    upcoming: open.filter((f) => f.nextVisitDate > today),
    overdue: open.filter((f) => f.nextVisitDate < today),
  };
}

// ---------------------------------------------------------------------------
// 1. Front-desk dashboard: live counts and today's schedule.
// ---------------------------------------------------------------------------
receptionRouter.get('/dashboard', async (_req, res) => {
  const today = clinicToday();
  // Raise any due follow-up reminders before counting unread notifications.
  const followUps = await loadFollowUpGroups();

  const appointments = await db.queryAll<AppointmentRow>(
    `SELECT a.id, a.reference_id, a.appointment_date, a.time_slot, a.status,
            a.booking_source, a.queue_status, a.consultation_fee,
            d.name AS doctor_name, d.specialty,
            p.full_name AS patient_name, p.phone AS patient_phone
     FROM appointments a
     JOIN doctors d ON d.id = a.doctor_id
     JOIN patients p ON p.id = a.patient_id
     ORDER BY a.appointment_date DESC, a.created_at DESC`,
  );

  const todays = appointments.filter((a) => a.appointment_date === today);
  const activeToday = todays.filter((a) => a.status !== 'Cancelled');

  const patientRows = await db.queryAll<{ created_at: string | Date }>(
    'SELECT created_at FROM patients',
  );
  const newPatientsToday = patientRows.filter((p) => clinicDate(p.created_at) === today).length;

  const unreadRow = await db.queryOne<{ count: number }>(
    'SELECT COUNT(*) AS count FROM notifications WHERE is_read = $1',
    [false],
  );

  const upcoming = appointments
    .filter((a) => a.appointment_date > today && a.status !== 'Cancelled')
    .sort((a, b) => a.appointment_date.localeCompare(b.appointment_date))
    .slice(0, 6);

  res.json({
    date: today,
    stats: {
      todayTotal: activeToday.length,
      onlineToday: activeToday.filter((a) => a.booking_source === 'Online').length,
      walkInToday: activeToday.filter((a) => a.booking_source === 'Walk-in').length,
      waiting: activeToday.filter((a) => a.queue_status === 'Waiting').length,
      inConsultation: activeToday.filter((a) => a.queue_status === 'In-consultation').length,
      completedToday: todays.filter((a) => a.status === 'Completed').length,
      cancelledToday: todays.filter((a) => a.status === 'Cancelled').length,
      newPatientsToday,
      unreadNotifications: Number(unreadRow?.count ?? 0),
    },
    todayAppointments: activeToday
      .sort((a, b) => (parseTimeToMinutes(a.time_slot) ?? 0) - (parseTimeToMinutes(b.time_slot) ?? 0))
      .map(toAppointment),
    upcoming: upcoming.map(toAppointment),
    followUps,
  });
});

// ---------------------------------------------------------------------------
// 2. Reference data: doctors, services, and slot availability.
// ---------------------------------------------------------------------------
receptionRouter.get('/doctors', async (_req, res) => {
  const doctors = await db.queryAll<{
    id: string;
    name: string;
    specialty: string;
    consultation_fee: number;
  }>('SELECT id, name, specialty, consultation_fee FROM doctors WHERE active = $1 ORDER BY name ASC', [
    true,
  ]);
  res.json({
    doctors: doctors.map((d) => ({
      id: d.id,
      name: d.name,
      specialty: d.specialty,
      consultationFee: Number(d.consultation_fee),
    })),
  });
});

receptionRouter.get('/services', async (_req, res) => {
  const services = await db.queryAll<{
    id: string;
    name: string;
    category: string;
    price: number;
    duration_minutes: number;
  }>(
    'SELECT id, name, category, price, duration_minutes FROM services WHERE active = $1 ORDER BY name ASC',
    [true],
  );
  res.json({
    services: services.map((s) => ({
      id: s.id,
      name: s.name,
      category: s.category,
      price: Number(s.price),
      durationMinutes: Number(s.duration_minutes),
    })),
  });
});

receptionRouter.get('/slots', async (req, res) => {
  const doctorId = String(req.query.doctorId ?? '').trim();
  const dateStr = String(req.query.date ?? '').trim();
  const requestedDuration = Math.max(Number(req.query.durationMinutes ?? 30) || 30, 5);

  if (!doctorId || !isValidIsoDate(dateStr)) {
    res.status(400).json({ error: 'Valid doctorId and date (YYYY-MM-DD) are required.' });
    return;
  }

  const parsed = new Date(`${dateStr}T12:00:00`);
  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const dayKey = dayNames[parsed.getDay()];

  const scheduleSlots = await db.queryAll<{ time_slot: string; available: number | boolean }>(
    'SELECT time_slot, available FROM doctor_schedules WHERE doctor_id = $1 AND day_of_week = $2',
    [doctorId, dayKey],
  );
  const bookedRows = await db.queryAll<{ time_slot: string; duration_minutes: number }>(
    "SELECT time_slot, duration_minutes FROM appointments WHERE doctor_id = $1 AND appointment_date = $2 AND status <> 'Cancelled'",
    [doctorId, dateStr],
  );
  // Slots held by an in-progress online payment are hidden too, so the front
  // desk never books a slot that the payment would reject at checkout.
  const heldRows = await db.queryAll<{ time_slot: string }>(
    "SELECT time_slot FROM slot_reservations WHERE doctor_id = $1 AND appointment_date = $2 AND status = 'Active' AND expires_at >= $3",
    [doctorId, dateStr, new Date().toISOString()],
  );
  const heldTimes = new Set(heldRows.map((h) => h.time_slot));

  const slots = scheduleSlots.map((slot) => {
    const slotStart = parseTimeToMinutes(slot.time_slot);
    const booked = bookedRows.some((b) => {
      if (b.time_slot === slot.time_slot) return true;
      const bStart = parseTimeToMinutes(b.time_slot);
      if (slotStart === null || bStart === null) return false;
      return intervalsOverlap(slotStart, requestedDuration, bStart, Number(b.duration_minutes || 30));
    });
    const blocked = booked || heldTimes.has(slot.time_slot);
    return { time: slot.time_slot, available: isActiveFlag(slot.available) && !blocked };
  });

  res.json({ doctorId, date: dateStr, day: dayKey, slots });
});

// ---------------------------------------------------------------------------
// 3. Walk-in registration + offline (at-desk) payments.
// ---------------------------------------------------------------------------

interface WalkInPatientInput {
  fullName?: string;
  email?: string;
  phone?: string;
  dateOfBirth?: string;
  patientId?: string;
}

type ResolveResult =
  | { ok: true; patientId: string; patient: PatientRow; isNewPatient: boolean }
  | { ok: false; status: number; error: string; code?: string };

/**
 * Resolves a patient identity for an in-person (front-desk) transaction.
 * Receptionists act with the patient physically present, so a recognised
 * record is reused rather than duplicated. Email/phone that belong to a
 * *different* record are rejected as an identity conflict.
 */
async function resolveFrontDeskPatient(input: WalkInPatientInput): Promise<ResolveResult> {
  const phoneRaw = input.phone?.trim() ?? '';
  if (!phoneRaw || !isValidPhone(phoneRaw)) {
    return { ok: false, status: 400, error: 'A valid Indian mobile number is required.', code: 'PHONE_INVALID' };
  }
  const emailRaw = input.email?.trim() ?? '';
  if (emailRaw && !isValidEmail(emailRaw)) {
    return { ok: false, status: 400, error: 'Please enter a valid email address.', code: 'EMAIL_INVALID' };
  }

  const phoneNorm = normalizePhone(phoneRaw);
  const emailNorm = emailRaw ? normalizeEmail(emailRaw) : '';

  if (input.patientId?.trim()) {
    const existing = await db.queryOne<PatientRow>('SELECT * FROM patients WHERE id = $1', [
      input.patientId.trim(),
    ]);
    if (!existing) {
      return { ok: false, status: 404, error: 'Patient record not found.', code: 'NOT_FOUND' };
    }
    const phoneConflict = await db.queryOne<{ id: string }>(
      'SELECT id FROM patients WHERE phone_normalized = $1 AND id <> $2',
      [phoneNorm, existing.id],
    );
    if (phoneConflict) {
      return {
        ok: false,
        status: 409,
        error: 'That mobile number is already linked to another patient record.',
        code: 'IDENTITY_CONFLICT',
      };
    }
    if (emailNorm) {
      const emailConflict = await db.queryOne<{ id: string }>(
        'SELECT id FROM patients WHERE email_normalized = $1 AND id <> $2',
        [emailNorm, existing.id],
      );
      if (emailConflict) {
        return {
          ok: false,
          status: 409,
          error: 'That email address is already linked to another patient record.',
          code: 'IDENTITY_CONFLICT',
        };
      }
    }
    return { ok: true, patientId: existing.id, patient: existing, isNewPatient: false };
  }

  const phoneMatch = await db.queryOne<PatientRow>(
    'SELECT * FROM patients WHERE phone_normalized = $1',
    [phoneNorm],
  );
  const emailMatch = emailNorm
    ? await db.queryOne<PatientRow>('SELECT * FROM patients WHERE email_normalized = $1', [emailNorm])
    : undefined;

  if (phoneMatch && emailMatch && phoneMatch.id !== emailMatch.id) {
    return {
      ok: false,
      status: 409,
      error: 'This mobile number and email address belong to different patient records.',
      code: 'IDENTITY_CONFLICT',
    };
  }

  const existing = phoneMatch ?? emailMatch;
  if (existing) {
    return { ok: true, patientId: existing.id, patient: existing, isNewPatient: false };
  }

  const fullName = input.fullName?.trim() ?? '';
  if (fullName.length < 2) {
    return { ok: false, status: 400, error: "Patient's full name is required.", code: 'NAME_REQUIRED' };
  }
  const dob = input.dateOfBirth?.trim() ?? '';
  if (!dob || !isValidIsoDate(dob)) {
    return { ok: false, status: 400, error: 'A valid date of birth is required.', code: 'DOB_INVALID' };
  }

  const patientId = `pat-${crypto.randomUUID().slice(0, 8)}`;
  try {
    await db.execute(
      'INSERT INTO patients (id, full_name, email, phone, date_of_birth, is_new_patient, email_normalized, phone_normalized) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)',
      [patientId, fullName, emailRaw ? emailNorm : '', phoneRaw, dob, true, emailNorm, phoneNorm],
    );
  } catch {
    return {
      ok: false,
      status: 409,
      error: 'A patient with these details already exists. Please search for the patient instead.',
      code: 'DUPLICATE_PATIENT',
    };
  }

  const created = await db.queryOne<PatientRow>('SELECT * FROM patients WHERE id = $1', [patientId]);
  if (!created) {
    return { ok: false, status: 500, error: 'Failed to create the patient record.' };
  }
  return { ok: true, patientId, patient: created, isNewPatient: true };
}

receptionRouter.post('/walk-ins', async (req: AuthenticatedRequest, res) => {
  const body = req.body as {
    doctorId?: string;
    serviceId?: string;
    date?: string;
    timeSlot?: string;
    visitReason?: string;
    paymentMethod?: string;
    paymentStatus?: string;
    nextVisitDate?: string;
    followUpNotes?: string;
    followupId?: string;
    patient?: WalkInPatientInput;
  };

  const doctorId = body.doctorId?.trim() ?? '';
  const date = body.date?.trim() || clinicToday();
  const timeSlot = body.timeSlot?.trim() ?? '';

  if (!doctorId || !timeSlot) {
    res.status(400).json({ error: 'Doctor and time slot are required.' });
    return;
  }
  if (!isValidIsoDate(date)) {
    res.status(400).json({ error: 'A valid appointment date (YYYY-MM-DD) is required.' });
    return;
  }
  if (parseTimeToMinutes(timeSlot) === null) {
    res.status(400).json({ error: 'Time slot must look like "10:30 AM".' });
    return;
  }
  if (!body.patient) {
    res.status(400).json({ error: 'Patient details are required.' });
    return;
  }

  const doctor = await db.queryOne<{
    id: string;
    consultation_fee: number;
    name: string;
  }>('SELECT id, name, consultation_fee FROM doctors WHERE id = $1 AND active = $2', [doctorId, true]);
  if (!doctor) {
    res.status(404).json({ error: 'Selected doctor was not found or is inactive.' });
    return;
  }

  const resolvedService = body.serviceId?.trim()
    ? await db.queryOne<{ id: string; duration_minutes: number }>(
        'SELECT id, duration_minutes FROM services WHERE id = $1',
        [body.serviceId.trim()],
      )
    : undefined;
  const durationMinutes = Number(resolvedService?.duration_minutes ?? 30);
  const requestedStart = parseTimeToMinutes(timeSlot);
  const consultationFee = Number(doctor.consultation_fee);

  const resolved = await resolveFrontDeskPatient(body.patient);
  if (!resolved.ok) {
    res.status(resolved.status).json({
      error: resolved.error,
      ...(resolved.code ? { code: resolved.code } : {}),
    });
    return;
  }

  // Respect a slot currently held by an in-progress online payment.
  const held = await db.queryOne<{ id: string }>(
    "SELECT id FROM slot_reservations WHERE doctor_id = $1 AND appointment_date = $2 AND time_slot = $3 AND status = 'Active' AND expires_at >= $4",
    [doctor.id, date, timeSlot, new Date().toISOString()],
  );
  if (held) {
    res.status(409).json({
      error:
        'This slot is temporarily held while an online payment is in progress. Please choose another time.',
    });
    return;
  }

  // Prevent overlapping active bookings for the same doctor and date.
  const activeBookings = await db.queryAll<{
    id: string;
    time_slot: string;
    duration_minutes: number;
  }>(
    "SELECT id, time_slot, duration_minutes FROM appointments WHERE doctor_id = $1 AND appointment_date = $2 AND status <> 'Cancelled'",
    [doctor.id, date],
  );
  const overlapping = activeBookings.find((b) => {
    if (b.time_slot === timeSlot) return true;
    const bStart = parseTimeToMinutes(b.time_slot);
    if (requestedStart === null || bStart === null) return false;
    return intervalsOverlap(requestedStart, durationMinutes, bStart, Number(b.duration_minutes || 30));
  });
  if (overlapping) {
    res.status(409).json({
      error: 'That time slot overlaps an existing booking for this doctor. Choose another time.',
    });
    return;
  }

  const apptId = `apt-${crypto.randomUUID().slice(0, 8)}`;
  const referenceId = `CN-${Math.floor(100000 + Math.random() * 900000)}`;

  try {
    await db.execute(
      `INSERT INTO appointments
        (id, reference_id, doctor_id, service_id, patient_id, appointment_date, time_slot, visit_reason,
         status, duration_minutes, consultation_fee, booking_source, queue_status, created_by_staff)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)`,
      [
        apptId,
        referenceId,
        doctor.id,
        resolvedService?.id ?? null,
        resolved.patientId,
        date,
        timeSlot,
        (body.visitReason ?? '').trim(),
        'Confirmed',
        durationMinutes,
        consultationFee,
        'Walk-in',
        'Waiting',
        req.admin?.sub ?? null,
      ],
    );
  } catch {
    res.status(409).json({ error: 'This slot was just booked. Please choose another time.' });
    return;
  }

  const paymentMethod = ['Cash', 'Card', 'UPI', 'Other'].includes(body.paymentMethod ?? '')
    ? (body.paymentMethod as string)
    : 'Cash';
  const paymentStatus = ['Paid', 'Pending'].includes(body.paymentStatus ?? '')
    ? (body.paymentStatus as string)
    : 'Paid';

  const paymentId = `off-${crypto.randomUUID().slice(0, 8)}`;
  const nowIso = new Date().toISOString();
  await db.execute(
    `INSERT INTO offline_payments
      (id, patient_id, appointment_id, amount, currency, method, status, reference_note, recorded_by, recorded_by_name, received_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
    [
      paymentId,
      resolved.patientId,
      apptId,
      consultationFee,
      'INR',
      paymentMethod,
      paymentStatus,
      `Walk-in registration (${referenceId})`,
      req.admin?.sub ?? null,
      req.admin?.name ?? '',
      paymentStatus === 'Paid' ? nowIso : null,
    ],
  );

  await logStaffActivity(
    req,
    'walk-in.register',
    'appointment',
    apptId,
    `Registered walk-in ${referenceId} for ${doctor.name} on ${date} ${timeSlot} (${paymentMethod}/${paymentStatus})`,
  );

  // Optional follow-up captured at the desk. A follow-up is a reminder only —
  // it never reserves a slot and never charges the patient.
  const nextVisitDate = body.nextVisitDate?.trim() ?? '';
  let followUp: ReturnType<typeof toFollowUp> | null = null;
  if (body.followupId?.trim()) {
    // Finishing a pre-existing follow-up: link it to the new appointment.
    const existing = await db.queryOne<{ id: string; patient_id: string }>(
      'SELECT id, patient_id FROM patient_followups WHERE id = $1',
      [body.followupId.trim()],
    );
    if (existing && existing.patient_id === resolved.patientId) {
      await db.execute(
        "UPDATE patient_followups SET status = 'Visit Scheduled', appointment_id = $1, updated_at = $2 WHERE id = $3",
        [apptId, new Date().toISOString(), existing.id],
      );
      await logStaffActivity(req, 'followup.book', 'followup', existing.id, `Booked appointment ${referenceId} from follow-up`);
      const row = await db.queryOne<FollowUpRow>(
        `SELECT f.*, p.full_name AS patient_name, p.phone AS patient_phone
         FROM patient_followups f JOIN patients p ON p.id = f.patient_id WHERE f.id = $1`,
        [existing.id],
      );
      followUp = row ? toFollowUp(row) : null;
    }
  } else if (nextVisitDate && isValidIsoDate(nextVisitDate)) {
    const fuId = `fup-${crypto.randomUUID().slice(0, 8)}`;
    await db.execute(
      `INSERT INTO patient_followups
        (id, patient_id, previous_visit_date, next_visit_date, notes, status, created_by, created_by_name, updated_at)
       VALUES ($1, $2, $3, $4, $5, 'Pending', $6, $7, $8)`,
      [
        fuId,
        resolved.patientId,
        date,
        nextVisitDate,
        (body.followUpNotes ?? '').trim(),
        req.admin?.sub ?? null,
        req.admin?.name ?? '',
        new Date().toISOString(),
      ],
    );
    await logStaffActivity(
      req,
      'followup.create',
      'patient',
      resolved.patientId,
      `Scheduled follow-up for ${resolved.patient.full_name} on ${nextVisitDate}`,
    );
    const row = await db.queryOne<FollowUpRow>(
      `SELECT f.*, p.full_name AS patient_name, p.phone AS patient_phone
       FROM patient_followups f JOIN patients p ON p.id = f.patient_id WHERE f.id = $1`,
      [fuId],
    );
    followUp = row ? toFollowUp(row) : null;
  }

  res.status(201).json({
    referenceId,
    appointmentId: apptId,
    patientId: resolved.patientId,
    isNewPatient: resolved.isNewPatient,
    consultationFee,
    payment: { id: paymentId, amount: consultationFee, method: paymentMethod, status: paymentStatus },
    followUp,
  });
});

// ---------------------------------------------------------------------------
// 4. Patient CRM (search, recognition, profile, history).
// ---------------------------------------------------------------------------
receptionRouter.get('/patients', async (req, res) => {
  const search = String(req.query.search ?? '').trim().toLowerCase();
  const rows = await db.queryAll<{
    id: string;
    full_name: string;
    email: string;
    phone: string;
    date_of_birth: string;
    is_new_patient: number | boolean;
    created_at: string;
    appointment_count: number;
    last_visit_date: string | null;
  }>(
    `SELECT p.id, p.full_name, p.email, p.phone, p.date_of_birth, p.is_new_patient, p.created_at,
            COUNT(a.id) AS appointment_count, MAX(a.appointment_date) AS last_visit_date
     FROM patients p
     LEFT JOIN appointments a ON a.patient_id = p.id
     GROUP BY p.id, p.full_name, p.email, p.phone, p.date_of_birth, p.is_new_patient, p.created_at
     ORDER BY p.created_at DESC`,
  );

  const filtered = rows.filter(
    (p) =>
      !search ||
      p.full_name.toLowerCase().includes(search) ||
      p.email.toLowerCase().includes(search) ||
      p.phone.toLowerCase().includes(search) ||
      p.id.toLowerCase().includes(search),
  );

  res.json({
    patients: filtered.slice(0, 100).map((p) => ({
      id: p.id,
      fullName: p.full_name,
      email: p.email,
      phone: p.phone,
      dateOfBirth: p.date_of_birth,
      isNewPatient: isActiveFlag(p.is_new_patient),
      appointmentCount: Number(p.appointment_count),
      lastVisitDate: p.last_visit_date,
    })),
  });
});

// Recognition lookup used by the walk-in form (returns PII to authenticated staff only).
receptionRouter.get('/patients/lookup', async (req, res) => {
  const phone = String(req.query.phone ?? '').trim();
  const email = String(req.query.email ?? '').trim();
  if (!phone && !email) {
    res.status(400).json({ error: 'Provide a phone number or email to search.' });
    return;
  }

  const phoneNorm = phone ? normalizePhone(phone) : '';
  const emailNorm = email ? normalizeEmail(email) : '';

  const phoneMatch = phoneNorm
    ? await db.queryOne<PatientRow>('SELECT * FROM patients WHERE phone_normalized = $1', [phoneNorm])
    : undefined;
  const emailMatch = emailNorm
    ? await db.queryOne<PatientRow>('SELECT * FROM patients WHERE email_normalized = $1', [emailNorm])
    : undefined;

  if (phoneMatch && emailMatch && phoneMatch.id !== emailMatch.id) {
    res.json({ status: 'conflict' });
    return;
  }

  const match = phoneMatch ?? emailMatch;
  if (!match) {
    res.json({ status: 'new' });
    return;
  }

  const stats = await db.queryOne<{ appointment_count: number; last_visit_date: string | null }>(
    'SELECT COUNT(*) AS appointment_count, MAX(appointment_date) AS last_visit_date FROM appointments WHERE patient_id = $1',
    [match.id],
  );

  res.json({
    status: 'found',
    matchedVia: phoneMatch && emailMatch ? 'both' : phoneMatch ? 'phone' : 'email',
    patient: {
      id: match.id,
      fullName: match.full_name,
      email: match.email,
      phone: match.phone,
      dateOfBirth: match.date_of_birth,
      isNewPatient: isActiveFlag(match.is_new_patient),
      appointmentCount: Number(stats?.appointment_count ?? 0),
      lastVisitDate: stats?.last_visit_date ?? null,
    },
  });
});

receptionRouter.get('/patients/:id', async (req, res) => {
  const patient = await db.queryOne<PatientRow>('SELECT * FROM patients WHERE id = $1', [
    req.params.id,
  ]);
  if (!patient) {
    res.status(404).json({ error: 'Patient record not found.' });
    return;
  }

  const appointments = await db.queryAll<{
    id: string;
    reference_id: string;
    appointment_date: string;
    time_slot: string;
    status: string;
    queue_status: string;
    booking_source: string;
    visit_reason: string;
    consultation_fee: number;
    doctor_name: string;
    specialty: string;
    service_name: string | null;
  }>(
    `SELECT a.id, a.reference_id, a.appointment_date, a.time_slot, a.status, a.queue_status,
            a.booking_source, a.visit_reason, a.consultation_fee,
            d.name AS doctor_name, d.specialty, s.name AS service_name
     FROM appointments a
     JOIN doctors d ON d.id = a.doctor_id
     LEFT JOIN services s ON s.id = a.service_id
     WHERE a.patient_id = $1
     ORDER BY a.appointment_date DESC, a.created_at DESC`,
    [patient.id],
  );

  const onlinePays = await db.queryAll<{
    id: string;
    amount: number;
    currency: string;
    status: string;
    method: string | null;
    transaction_date: string | null;
    created_at: string;
  }>(
    'SELECT id, amount, currency, status, method, transaction_date, created_at FROM payments WHERE patient_id = $1',
    [patient.id],
  );
  const offlinePays = await db.queryAll<{
    id: string;
    amount: number;
    currency: string;
    status: string;
    method: string | null;
    received_at: string | null;
    created_at: string;
  }>(
    'SELECT id, amount, currency, status, method, received_at, created_at FROM offline_payments WHERE patient_id = $1',
    [patient.id],
  );

  const payments = [
    ...onlinePays.map((p) => ({
      id: p.id,
      source: 'Online',
      amount: Number(p.amount),
      currency: p.currency,
      status: p.status,
      method: p.method,
      date: p.transaction_date ?? p.created_at,
    })),
    ...offlinePays.map((p) => ({
      id: p.id,
      source: 'Front Desk',
      amount: Number(p.amount),
      currency: p.currency,
      status: p.status,
      method: p.method,
      date: p.received_at ?? p.created_at,
    })),
  ].sort((a, b) => String(b.date).localeCompare(String(a.date)));

  const completedVisits = appointments.filter((a) => a.status === 'Completed');
  const totalPaid = payments
    .filter((p) => p.status === 'Paid')
    .reduce((sum, p) => sum + Number(p.amount), 0);

  const pendingChanges = await db.queryAll<{
    id: string;
    new_email: string;
    new_phone: string;
    otp_verified: number | boolean;
    status: string;
    created_at: string;
  }>(
    "SELECT id, new_email, new_phone, otp_verified, status, created_at FROM contact_change_requests WHERE patient_id = $1 AND status = 'Pending' ORDER BY created_at DESC",
    [patient.id],
  );

  const followUpRows = await db.queryAll<FollowUpRow>(
    `SELECT f.*, p.full_name AS patient_name, p.phone AS patient_phone
     FROM patient_followups f JOIN patients p ON p.id = f.patient_id
     WHERE f.patient_id = $1
     ORDER BY f.created_at DESC`,
    [patient.id],
  );

  res.json({
    patient: {
      id: patient.id,
      fullName: patient.full_name,
      email: patient.email,
      phone: patient.phone,
      dateOfBirth: patient.date_of_birth,
      isNewPatient: isActiveFlag(patient.is_new_patient),
      createdAt: patient.created_at ?? null,
    },
    summary: {
      totalVisits: appointments.length,
      completedVisits: completedVisits.length,
      lastVisitDate: appointments[0]?.appointment_date ?? null,
      totalPaid,
    },
    appointments: appointments.map((a) => ({ ...a, consultation_fee: Number(a.consultation_fee) })),
    payments,
    followUps: followUpRows.map(toFollowUp),
    pendingContactChanges: pendingChanges.map((c) => ({
      id: c.id,
      newEmail: c.new_email,
      newPhone: c.new_phone,
      otpVerified: isActiveFlag(c.otp_verified),
      status: c.status,
      createdAt: c.created_at,
    })),
  });
});

// ---------------------------------------------------------------------------
// 5. Registered contact changes (OTP verification + admin approval).
// ---------------------------------------------------------------------------
receptionRouter.post('/patients/:id/contact-change', async (req: AuthenticatedRequest, res) => {
  const { newEmail, newPhone } = req.body as { newEmail?: string; newPhone?: string };
  const emailRaw = newEmail?.trim() ?? '';
  const phoneRaw = newPhone?.trim() ?? '';

  if (!emailRaw && !phoneRaw) {
    res.status(400).json({ error: 'Provide a new email address or mobile number.' });
    return;
  }
  if (emailRaw && !isValidEmail(emailRaw)) {
    res.status(400).json({ error: 'Please enter a valid email address.' });
    return;
  }
  if (phoneRaw && !isValidPhone(phoneRaw)) {
    res.status(400).json({ error: 'Please enter a valid Indian mobile number.' });
    return;
  }

  const patient = await db.queryOne<PatientRow>('SELECT * FROM patients WHERE id = $1', [
    String(req.params.id),
  ]);
  if (!patient) {
    res.status(404).json({ error: 'Patient record not found.' });
    return;
  }

  const emailNorm = emailRaw ? normalizeEmail(emailRaw) : '';
  const phoneNorm = phoneRaw ? normalizePhone(phoneRaw) : '';

  if (emailNorm) {
    const conflict = await db.queryOne<{ id: string }>(
      'SELECT id FROM patients WHERE email_normalized = $1 AND id <> $2',
      [emailNorm, patient.id],
    );
    if (conflict) {
      res.status(409).json({
        error: 'That email address is already linked to another patient record.',
        code: 'CONTACT_CONFLICT',
      });
      return;
    }
  }
  if (phoneNorm) {
    const conflict = await db.queryOne<{ id: string }>(
      'SELECT id FROM patients WHERE phone_normalized = $1 AND id <> $2',
      [phoneNorm, patient.id],
    );
    if (conflict) {
      res.status(409).json({
        error: 'That mobile number is already linked to another patient record.',
        code: 'CONTACT_CONFLICT',
      });
      return;
    }
  }

  // A new request supersedes any earlier pending request for this patient.
  await db.execute("DELETE FROM contact_change_requests WHERE patient_id = $1 AND status = 'Pending'", [
    patient.id,
  ]);

  const code = String(Math.floor(100000 + Math.random() * 900000));
  const codeHash = await bcrypt.hash(code, 10);
  const id = `ccr-${crypto.randomUUID().slice(0, 8)}`;
  await db.execute(
    `INSERT INTO contact_change_requests
      (id, patient_id, new_email, new_phone, otp_hash, otp_attempts, otp_verified, status, requested_by, requested_by_name)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
    [id, patient.id, emailNorm, phoneRaw, codeHash, 0, false, 'Pending', req.admin?.sub ?? null, req.admin?.name ?? ''],
  );

  await logStaffActivity(
    req,
    'patient.contact-change.request',
    'patient',
    patient.id,
    `Requested contact change for ${patient.full_name}`,
  );

  // Demo system: the OTP is surfaced so it can be shared with the patient in
  // person. This is disabled in production so demo OTPs can never be used.
  res.status(201).json({
    requestId: id,
    otpSent: true,
    ...(isProduction ? {} : { demo: true, demoCode: code }),
    expiresInSeconds: OTP_TTL_MINUTES * 60,
  });
});

receptionRouter.post(
  '/patients/:id/contact-change/:requestId/verify',
  async (req: AuthenticatedRequest, res) => {
    const { code } = req.body as { code?: string };
    if (!code || !isValidOtp(code)) {
      res.status(400).json({ error: 'A valid 6-digit verification code is required.' });
      return;
    }

    const record = await db.queryOne<{
      id: string;
      patient_id: string;
      otp_hash: string;
      otp_attempts: number;
      otp_verified: number | boolean;
      status: string;
    }>(
      "SELECT id, patient_id, otp_hash, otp_attempts, otp_verified, status FROM contact_change_requests WHERE id = $1 AND patient_id = $2",
      [String(req.params.requestId), String(req.params.id)],
    );
    if (!record || record.status !== 'Pending') {
      res.status(404).json({ error: 'No pending contact change request was found.' });
      return;
    }
    if (Number(record.otp_attempts) >= OTP_MAX_ATTEMPTS) {
      res.status(429).json({ error: 'Too many incorrect attempts. Please start a new request.' });
      return;
    }

    const match = await bcrypt.compare(code.trim(), record.otp_hash);
    if (!match) {
      await db.execute(
        'UPDATE contact_change_requests SET otp_attempts = otp_attempts + 1 WHERE id = $1',
        [record.id],
      );
      res.status(401).json({ error: 'Incorrect verification code.' });
      return;
    }

    await db.execute('UPDATE contact_change_requests SET otp_verified = $1 WHERE id = $2', [
      true,
      record.id,
    ]);
    await logStaffActivity(
      req,
      'patient.contact-change.verify',
      'patient',
      record.patient_id,
      'Verified OTP for contact change (awaiting admin approval)',
    );

    res.json({ verified: true, status: 'Pending', message: 'Contact change verified and awaiting administrator approval.' });
  },
);

// ---------------------------------------------------------------------------
// 6. Notifications (online bookings + follow-up reminders) — polled by the UI.
// ---------------------------------------------------------------------------
receptionRouter.get('/notifications', async (_req, res) => {
  // Sweep due follow-ups so their reminders surface through the same bell.
  await ensureFollowupReminders();

  const rows = await db.queryAll<{
    id: string;
    type: string;
    appointment_id: string | null;
    followup_id: string | null;
    patient_name: string;
    doctor_name: string;
    appointment_date: string;
    time_slot: string;
    reference_id: string;
    message: string;
    is_read: number | boolean;
    created_at: string;
  }>('SELECT * FROM notifications ORDER BY created_at DESC LIMIT 40');

  const unreadRow = await db.queryOne<{ count: number }>(
    'SELECT COUNT(*) AS count FROM notifications WHERE is_read = $1',
    [false],
  );

  res.json({
    unread: Number(unreadRow?.count ?? 0),
    notifications: rows.map((n) => ({
      id: n.id,
      type: n.type,
      appointmentId: n.appointment_id,
      followupId: n.followup_id ?? null,
      patientName: n.patient_name,
      doctorName: n.doctor_name,
      appointmentDate: n.appointment_date,
      timeSlot: n.time_slot,
      referenceId: n.reference_id,
      message: n.message,
      isRead: isActiveFlag(n.is_read),
      createdAt: n.created_at,
    })),
  });
});

receptionRouter.post('/notifications/:id/read', async (req: AuthenticatedRequest, res) => {
  const result = await db.execute('UPDATE notifications SET is_read = $1 WHERE id = $2', [
    true,
    String(req.params.id),
  ]);
  if (result.changes === 0) {
    res.status(404).json({ error: 'Notification not found.' });
    return;
  }
  res.json({ id: req.params.id, isRead: true });
});

receptionRouter.post('/notifications/read-all', async (_req, res) => {
  await db.execute('UPDATE notifications SET is_read = $1 WHERE is_read = $2', [true, false]);
  res.json({ readAll: true });
});

// ---------------------------------------------------------------------------
// 7. Follow-ups / visit reminders.
// ---------------------------------------------------------------------------
receptionRouter.get('/follow-ups', async (_req, res) => {
  res.json(await loadFollowUpGroups());
});

receptionRouter.post('/follow-ups', async (req: AuthenticatedRequest, res) => {
  const body = req.body as {
    patientId?: string;
    nextVisitDate?: string;
    notes?: string;
    previousVisitDate?: string;
  };
  const patientId = body.patientId?.trim() ?? '';
  const nextVisitDate = body.nextVisitDate?.trim() ?? '';

  if (!patientId) {
    res.status(400).json({ error: 'A patient is required.' });
    return;
  }
  if (!isValidIsoDate(nextVisitDate)) {
    res.status(400).json({ error: 'A valid next visit date (YYYY-MM-DD) is required.' });
    return;
  }

  const patient = await db.queryOne<{ id: string; full_name: string }>(
    'SELECT id, full_name FROM patients WHERE id = $1',
    [patientId],
  );
  if (!patient) {
    res.status(404).json({ error: 'Patient record not found.' });
    return;
  }

  let previousVisitDate = body.previousVisitDate?.trim() ?? '';
  if (previousVisitDate && !isValidIsoDate(previousVisitDate)) {
    res.status(400).json({ error: 'Previous visit date must be YYYY-MM-DD.' });
    return;
  }
  if (!previousVisitDate) {
    const lastVisit = await db.queryOne<{ last: string | null }>(
      "SELECT MAX(appointment_date) AS last FROM appointments WHERE patient_id = $1 AND status <> 'Cancelled'",
      [patientId],
    );
    previousVisitDate = lastVisit?.last ?? '';
  }

  const id = `fup-${crypto.randomUUID().slice(0, 8)}`;
  await db.execute(
    `INSERT INTO patient_followups
      (id, patient_id, previous_visit_date, next_visit_date, notes, status, created_by, created_by_name, updated_at)
     VALUES ($1, $2, $3, $4, $5, 'Pending', $6, $7, $8)`,
    [
      id,
      patientId,
      previousVisitDate,
      nextVisitDate,
      (body.notes ?? '').trim(),
      req.admin?.sub ?? null,
      req.admin?.name ?? '',
      new Date().toISOString(),
    ],
  );
  await logStaffActivity(
    req,
    'followup.create',
    'patient',
    patientId,
    `Scheduled follow-up for ${patient.full_name} on ${nextVisitDate}`,
  );

  const row = await db.queryOne<FollowUpRow>(
    `SELECT f.*, p.full_name AS patient_name, p.phone AS patient_phone
     FROM patient_followups f JOIN patients p ON p.id = f.patient_id WHERE f.id = $1`,
    [id],
  );
  res.status(201).json({ followUp: row ? toFollowUp(row) : null });
});

receptionRouter.patch('/follow-ups/:id', async (req: AuthenticatedRequest, res) => {
  const body = req.body as { nextVisitDate?: string; notes?: string; status?: string };
  const existing = await db.queryOne<FollowUpRow>('SELECT * FROM patient_followups WHERE id = $1', [
    String(req.params.id),
  ]);
  if (!existing) {
    res.status(404).json({ error: 'Follow-up record not found.' });
    return;
  }

  const sets: string[] = [];
  const values: string[] = [];
  let i = 1;

  if (body.nextVisitDate !== undefined) {
    const nextVisitDate = body.nextVisitDate.trim();
    if (!isValidIsoDate(nextVisitDate)) {
      res.status(400).json({ error: 'A valid next visit date (YYYY-MM-DD) is required.' });
      return;
    }
    sets.push(`next_visit_date = $${i++}`);
    values.push(nextVisitDate);
  }
  if (body.notes !== undefined) {
    sets.push(`notes = $${i++}`);
    values.push(String(body.notes).trim());
  }
  if (body.status !== undefined) {
    if (!FOLLOWUP_STATUSES.includes(body.status)) {
      res.status(400).json({ error: 'Invalid follow-up status.' });
      return;
    }
    sets.push(`status = $${i++}`);
    values.push(body.status);
  }
  if (sets.length === 0) {
    res.status(400).json({ error: 'Nothing to update.' });
    return;
  }

  sets.push(`updated_at = $${i++}`);
  values.push(new Date().toISOString());
  values.push(String(req.params.id));
  await db.execute(`UPDATE patient_followups SET ${sets.join(', ')} WHERE id = $${i}`, values);
  await logStaffActivity(
    req,
    'followup.update',
    'followup',
    String(req.params.id),
    `Updated follow-up${body.status ? ` → ${body.status}` : ''}${body.nextVisitDate ? ` (next visit ${body.nextVisitDate})` : ''}`,
  );

  const row = await db.queryOne<FollowUpRow>(
    `SELECT f.*, p.full_name AS patient_name, p.phone AS patient_phone
     FROM patient_followups f JOIN patients p ON p.id = f.patient_id WHERE f.id = $1`,
    [String(req.params.id)],
  );
  res.json({ followUp: row ? toFollowUp(row) : null });
});

receptionRouter.post('/follow-ups/:id/cancel', async (req: AuthenticatedRequest, res) => {
  const result = await db.execute(
    "UPDATE patient_followups SET status = 'Cancelled', updated_at = $1 WHERE id = $2",
    [new Date().toISOString(), String(req.params.id)],
  );
  if (result.changes === 0) {
    res.status(404).json({ error: 'Follow-up record not found.' });
    return;
  }
  await logStaffActivity(req, 'followup.cancel', 'followup', String(req.params.id), 'Cancelled follow-up');
  res.json({ id: req.params.id, status: 'Cancelled' });
});

// ---------------------------------------------------------------------------
// 8. Appointment management (front desk).
// ---------------------------------------------------------------------------
receptionRouter.get('/appointments', async (req, res) => {
  const statusFilter = String(req.query.status ?? '').trim();
  const sourceFilter = String(req.query.source ?? '').trim();
  const queueFilter = String(req.query.queue ?? '').trim();
  const dateFilter = String(req.query.date ?? '').trim();
  const search = String(req.query.search ?? '').trim().toLowerCase();

  const rows = await db.queryAll<{
    id: string;
    reference_id: string;
    doctor_id: string;
    service_id: string | null;
    patient_id: string;
    appointment_date: string;
    time_slot: string;
    visit_reason: string;
    status: string;
    queue_status: string;
    booking_source: string;
    checked_in_at: string | null;
    created_by_staff: string | null;
    consultation_fee: number;
    doctor_name: string;
    specialty: string;
    service_name: string | null;
    patient_name: string;
    patient_email: string;
    patient_phone: string;
  }>(
    `SELECT a.id, a.reference_id, a.doctor_id, a.service_id, a.patient_id, a.appointment_date, a.time_slot,
            a.visit_reason, a.status, a.queue_status, a.booking_source, a.checked_in_at, a.created_by_staff,
            a.consultation_fee, d.name AS doctor_name, d.specialty, s.name AS service_name,
            p.full_name AS patient_name, p.email AS patient_email, p.phone AS patient_phone
     FROM appointments a
     JOIN doctors d ON d.id = a.doctor_id
     LEFT JOIN services s ON s.id = a.service_id
     JOIN patients p ON p.id = a.patient_id
     ORDER BY a.appointment_date DESC, a.created_at DESC`,
  );

  const onlinePays = await db.queryAll<{ appointment_id: string | null; status: string }>(
    'SELECT appointment_id, status FROM payments WHERE appointment_id IS NOT NULL',
  );
  const offlinePays = await db.queryAll<{ appointment_id: string | null; status: string }>(
    'SELECT appointment_id, status FROM offline_payments WHERE appointment_id IS NOT NULL',
  );
  const payStatus = new Map<string, string>();
  for (const p of offlinePays) {
    if (p.appointment_id) payStatus.set(p.appointment_id, p.status);
  }
  for (const p of onlinePays) {
    if (p.appointment_id && !payStatus.has(p.appointment_id)) {
      payStatus.set(p.appointment_id, p.status);
    }
  }

  const filtered = rows.filter((r) => {
    const matchesStatus = !statusFilter || statusFilter === 'All' || r.status === statusFilter;
    const matchesSource = !sourceFilter || sourceFilter === 'All' || r.booking_source === sourceFilter;
    const matchesQueue = !queueFilter || queueFilter === 'All' || r.queue_status === queueFilter;
    const matchesDate = !dateFilter || r.appointment_date === dateFilter;
    const matchesSearch =
      !search ||
      r.reference_id.toLowerCase().includes(search) ||
      r.patient_name.toLowerCase().includes(search) ||
      r.patient_phone.toLowerCase().includes(search) ||
      r.doctor_name.toLowerCase().includes(search);
    return matchesStatus && matchesSource && matchesQueue && matchesDate && matchesSearch;
  });

  res.json({
    appointments: filtered.map((r) => ({
      ...r,
      consultation_fee: Number(r.consultation_fee),
      payment_status: payStatus.get(r.id) ?? null,
    })),
  });
});

receptionRouter.patch('/appointments/:id/status', async (req: AuthenticatedRequest, res) => {
  const { status } = req.body as { status?: string };
  if (!status || !['Confirmed', 'Completed', 'Cancelled'].includes(status)) {
    res.status(400).json({ error: 'Invalid status. Must be Confirmed, Completed, or Cancelled.' });
    return;
  }

  const queue = status === 'Completed' ? 'Done' : status === 'Cancelled' ? 'Not-arrived' : 'Waiting';
  const result = await db.execute('UPDATE appointments SET status = $1, queue_status = $2 WHERE id = $3', [
    status,
    queue,
    String(req.params.id),
  ]);
  if (result.changes === 0) {
    res.status(404).json({ error: 'Appointment not found.' });
    return;
  }
  await logStaffActivity(req, 'appointment.status', 'appointment', String(req.params.id), `Marked appointment ${status}`);
  res.json({ id: req.params.id, status, queueStatus: queue });
});

receptionRouter.patch('/appointments/:id/queue', async (req: AuthenticatedRequest, res) => {
  const { queueStatus } = req.body as { queueStatus?: string };
  const allowed = ['Not-arrived', 'Waiting', 'In-consultation', 'Done'];
  if (!queueStatus || !allowed.includes(queueStatus)) {
    res.status(400).json({ error: 'Invalid queue status.' });
    return;
  }

  const appt = await db.queryOne<{ id: string; checked_in_at: string | null }>(
    'SELECT id, checked_in_at FROM appointments WHERE id = $1',
    [String(req.params.id)],
  );
  if (!appt) {
    res.status(404).json({ error: 'Appointment not found.' });
    return;
  }

  const checkedInAt = queueStatus === 'Not-arrived' ? null : appt.checked_in_at ?? new Date().toISOString();
  await db.execute(
    'UPDATE appointments SET queue_status = $1, checked_in_at = $2 WHERE id = $3',
    [queueStatus, checkedInAt, appt.id],
  );
  await logStaffActivity(req, 'appointment.queue', 'appointment', appt.id, `Queue status set to ${queueStatus}`);
  res.json({ id: appt.id, queueStatus, checkedInAt });
});

receptionRouter.patch('/appointments/:id/check-in', async (req: AuthenticatedRequest, res) => {
  const result = await db.execute(
    "UPDATE appointments SET queue_status = 'Waiting', checked_in_at = $1 WHERE id = $2",
    [new Date().toISOString(), String(req.params.id)],
  );
  if (result.changes === 0) {
    res.status(404).json({ error: 'Appointment not found.' });
    return;
  }
  await logStaffActivity(req, 'appointment.check-in', 'appointment', String(req.params.id), 'Patient checked in');
  res.json({ id: req.params.id, queueStatus: 'Waiting' });
});

receptionRouter.patch('/appointments/:id/reschedule', async (req: AuthenticatedRequest, res) => {
  const { date, timeSlot } = req.body as { date?: string; timeSlot?: string };
  if (!date || !isValidIsoDate(date) || !timeSlot?.trim() || parseTimeToMinutes(timeSlot.trim()) === null) {
    res.status(400).json({ error: 'A valid date (YYYY-MM-DD) and time slot (e.g. 10:30 AM) are required.' });
    return;
  }

  const appt = await db.queryOne<{ id: string; doctor_id: string; duration_minutes: number }>(
    'SELECT id, doctor_id, duration_minutes FROM appointments WHERE id = $1',
    [String(req.params.id)],
  );
  if (!appt) {
    res.status(404).json({ error: 'Appointment not found.' });
    return;
  }

  const requestedStart = parseTimeToMinutes(timeSlot.trim());
  const durationMinutes = Number(appt.duration_minutes || 30);
  const existing = await db.queryAll<{ id: string; time_slot: string; duration_minutes: number }>(
    "SELECT id, time_slot, duration_minutes FROM appointments WHERE doctor_id = $1 AND appointment_date = $2 AND status <> 'Cancelled' AND id <> $3",
    [appt.doctor_id, date, appt.id],
  );
  const conflict = existing.find((b) => {
    if (b.time_slot === timeSlot.trim()) return true;
    const bStart = parseTimeToMinutes(b.time_slot);
    if (requestedStart === null || bStart === null) return false;
    return intervalsOverlap(requestedStart, durationMinutes, bStart, Number(b.duration_minutes || 30));
  });
  if (conflict) {
    res.status(409).json({ error: 'That time overlaps another active appointment for this doctor.' });
    return;
  }

  await db.execute(
    "UPDATE appointments SET appointment_date = $1, time_slot = $2, status = 'Confirmed' WHERE id = $3",
    [date, timeSlot.trim(), appt.id],
  );
  await logStaffActivity(req, 'appointment.reschedule', 'appointment', appt.id, `Rescheduled to ${date} ${timeSlot.trim()}`);
  res.json({ id: appt.id, date, timeSlot: timeSlot.trim(), status: 'Confirmed' });
});

// Receipt payload for a single appointment (online + offline payments).
receptionRouter.get('/appointments/:id/payment', async (req, res) => {
  const appt = await db.queryOne<{
    id: string;
    reference_id: string;
    appointment_date: string;
    time_slot: string;
    visit_reason: string;
    status: string;
    booking_source: string;
    consultation_fee: number;
    created_at: string;
    doctor_name: string;
    specialty: string;
    service_name: string | null;
    patient_name: string;
    patient_email: string;
    patient_phone: string;
  }>(
    `SELECT a.id, a.reference_id, a.appointment_date, a.time_slot, a.visit_reason, a.status, a.booking_source,
            a.consultation_fee, a.created_at, d.name AS doctor_name, d.specialty, s.name AS service_name,
            p.full_name AS patient_name, p.email AS patient_email, p.phone AS patient_phone
     FROM appointments a
     JOIN doctors d ON d.id = a.doctor_id
     LEFT JOIN services s ON s.id = a.service_id
     JOIN patients p ON p.id = a.patient_id
     WHERE a.id = $1`,
    [req.params.id],
  );
  if (!appt) {
    res.status(404).json({ error: 'Appointment not found.' });
    return;
  }

  const online = await db.queryOne<{
    id: string;
    razorpay_order_id: string;
    razorpay_payment_id: string | null;
    amount: number;
    currency: string;
    status: string;
    method: string | null;
    transaction_date: string | null;
  }>(
    'SELECT id, razorpay_order_id, razorpay_payment_id, amount, currency, status, method, transaction_date FROM payments WHERE appointment_id = $1 ORDER BY created_at DESC LIMIT 1',
    [req.params.id],
  );
  const offline = await db.queryOne<{
    id: string;
    amount: number;
    currency: string;
    status: string;
    method: string | null;
    received_at: string | null;
    recorded_by_name: string;
  }>(
    'SELECT id, amount, currency, status, method, received_at, recorded_by_name FROM offline_payments WHERE appointment_id = $1 ORDER BY created_at DESC LIMIT 1',
    [req.params.id],
  );

  const payment = offline
    ? {
        source: 'Front Desk',
        id: offline.id,
        amount: Number(offline.amount),
        currency: offline.currency,
        status: offline.status,
        method: offline.method,
        orderId: null,
        paymentId: null,
        transactionDate: offline.received_at,
        recordedBy: offline.recorded_by_name,
      }
    : online
      ? {
          source: 'Online',
          id: online.id,
          amount: Number(online.amount),
          currency: online.currency,
          status: online.status,
          method: online.method,
          orderId: online.razorpay_order_id,
          paymentId: online.razorpay_payment_id,
          transactionDate: online.transaction_date,
          recordedBy: 'Razorpay',
        }
      : null;

  res.json({
    appointment: { ...appt, consultation_fee: Number(appt.consultation_fee) },
    payment,
  });
});
