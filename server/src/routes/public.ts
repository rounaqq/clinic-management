import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';
import { Router } from 'express';
import { db } from '../db/database.js';
import {
  type AuthenticatedRequest,
  requirePatient,
  signPatientToken,
  verifyPatientToken,
} from '../middleware/auth.js';
import { intervalsOverlap, parseTimeToMinutes } from '../utils/time.js';
import {
  isValidEmail,
  isValidIsoDate,
  isValidOtp,
  isValidPhone,
  normalizeEmail,
  normalizePhone,
} from '../utils/validation.js';

export const publicRouter = Router();

interface DoctorRow {
  id: string;
  slug: string;
  name: string;
  title: string;
  specialty: string;
  qualifications: string;
  experience_years: number;
  rating: number;
  review_count: number;
  consultation_fee: number;
  languages_json: string;
  education_json: string;
  certifications_json: string;
  short_bio: string;
  full_bio: string;
  avatar_url: string | null;
  avatar_bg: string;
  avatar_initials: string;
  avatar_gender: 'female' | 'male';
  featured: number | boolean;
  accepting_new_patients: number | boolean;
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

interface ScheduleRow {
  doctor_id: string;
  day_of_week: string;
  time_slot: string;
  available: number | boolean;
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
}

interface PatientVerificationRow {
  id: string;
  patient_id: string;
  code_hash: string;
  attempts: number;
  consumed: number | boolean;
  expires_at: string;
}

const OTP_TTL_MINUTES = 10;
const OTP_MAX_ATTEMPTS = 5;
const isProduction = process.env.NODE_ENV === 'production' || process.env.VERCEL === '1';

function toPatientAccount(patient: PatientRow, isNewPatient: boolean) {
  return {
    id: patient.id,
    fullName: patient.full_name,
    email: patient.email,
    phone: patient.phone,
    dateOfBirth: patient.date_of_birth,
    isNewPatient,
  };
}

async function findPatientByEmail(email: string): Promise<PatientRow | undefined> {
  const normalized = normalizeEmail(email);
  if (!normalized) return undefined;
  return db.queryOne<PatientRow>(
    'SELECT * FROM patients WHERE email_normalized = $1 OR lower(trim(email)) = $1',
    [normalized],
  );
}

async function findPatientByPhone(phone: string): Promise<PatientRow | undefined> {
  const normalized = normalizePhone(phone);
  if (!normalized) return undefined;
  return db.queryOne<PatientRow>('SELECT * FROM patients WHERE phone_normalized = $1', [normalized]);
}

export async function mapDoctorsWithRelations(onlyActive = true) {
  const doctorRows = await db.queryAll<DoctorRow>(
    onlyActive
      ? 'SELECT * FROM doctors WHERE active = $1 ORDER BY featured DESC, name ASC'
      : 'SELECT * FROM doctors ORDER BY featured DESC, name ASC',
    onlyActive ? [true] : [],
  );
  const serviceLinks = await db.queryAll<{ doctor_id: string; service_id: string }>(
    'SELECT doctor_id, service_id FROM doctor_services',
  );
  const schedules = await db.queryAll<ScheduleRow>(
    'SELECT doctor_id, day_of_week, time_slot, available FROM doctor_schedules',
  );

  const dayOrder = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

  return doctorRows.map((row) => {
    const docServices = serviceLinks
      .filter((l) => l.doctor_id === row.id)
      .map((l) => l.service_id);

    const docSched = schedules.filter((s) => s.doctor_id === row.id);
    const byDay = new Map<string, Array<{ time: string; available: boolean }>>();
    for (const entry of docSched) {
      const list = byDay.get(entry.day_of_week) ?? [];
      list.push({ time: entry.time_slot, available: Boolean(entry.available) });
      byDay.set(entry.day_of_week, list);
    }

    const availability = dayOrder
      .filter((day) => byDay.has(day))
      .map((day) => ({
        day,
        slots: byDay.get(day) ?? [],
      }));

    return {
      id: row.id,
      slug: row.slug,
      name: row.name,
      title: row.title,
      specialty: row.specialty,
      qualifications: row.qualifications,
      experienceYears: Number(row.experience_years),
      rating: Number(row.rating),
      reviewCount: Number(row.review_count),
      consultationFee: Number(row.consultation_fee),
      languages: JSON.parse(row.languages_json) as string[],
      education: JSON.parse(row.education_json) as string[],
      certifications: JSON.parse(row.certifications_json) as string[],
      shortBio: row.short_bio,
      fullBio: row.full_bio,
      serviceIds: docServices,
      availability,
      avatarUrl: row.avatar_url ?? undefined,
      avatarTheme: {
        bg: row.avatar_bg,
        initials: row.avatar_initials,
        gender: row.avatar_gender,
      },
      featured: Boolean(row.featured),
      acceptingNewPatients: Boolean(row.accepting_new_patients),
    };
  });
}

export async function mapServices(onlyActive = true) {
  const rows = await db.queryAll<ServiceRow>(
    onlyActive
      ? 'SELECT * FROM services WHERE active = $1 ORDER BY name ASC'
      : 'SELECT * FROM services ORDER BY name ASC',
    onlyActive ? [true] : [],
  );

  return rows.map((row) => ({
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
  }));
}

publicRouter.get('/site', async (_req, res) => {
  const contentRow = await db.queryOne<{ content_json: string; published_at: string }>(
    'SELECT content_json, published_at FROM website_content WHERE key = $1',
    ['site_content'],
  );

  const [doctors, services] = await Promise.all([
    mapDoctorsWithRelations(true),
    mapServices(true),
  ]);

  const parsedContent = contentRow ? JSON.parse(contentRow.content_json) : null;

  res.json({
    content: parsedContent,
    publishedAt: contentRow?.published_at ?? null,
    doctors,
    services,
  });
});

publicRouter.get('/doctors', async (_req, res) => {
  const doctors = await mapDoctorsWithRelations(true);
  res.json({ doctors });
});

publicRouter.get('/doctors/:slug', async (req, res) => {
  const doctors = await mapDoctorsWithRelations(true);
  const doctor = doctors.find((d) => d.slug === req.params.slug);
  if (!doctor) {
    res.status(404).json({ error: 'Doctor not found.' });
    return;
  }
  res.json({ doctor });
});

publicRouter.get('/services', async (_req, res) => {
  const services = await mapServices(true);
  res.json({ services });
});

publicRouter.get('/slots', async (req, res) => {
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

  // Slots currently held by an in-progress payment are hidden so other patients
  // are not shown a slot that would be rejected at checkout.
  const heldRows = await db.queryAll<{ time_slot: string }>(
    "SELECT time_slot FROM slot_reservations WHERE doctor_id = $1 AND appointment_date = $2 AND status = 'Active' AND expires_at >= $3",
    [doctorId, dateStr, new Date().toISOString()],
  );

  const overlaps = (
    rows: Array<{ time_slot: string; duration_minutes?: number }>,
    slotTime: string,
    slotStart: number | null,
  ) =>
    rows.some((b) => {
      if (b.time_slot === slotTime) return true;
      const bStart = parseTimeToMinutes(b.time_slot);
      if (slotStart === null || bStart === null) return false;
      return intervalsOverlap(slotStart, requestedDuration, bStart, Number(b.duration_minutes || 30));
    });

  const slots = scheduleSlots.map((slot) => {
    const slotStart = parseTimeToMinutes(slot.time_slot);
    const blocked = overlaps(bookedRows, slot.time_slot, slotStart) || overlaps(heldRows, slot.time_slot, slotStart);
    return {
      time: slot.time_slot,
      available: Boolean(slot.available) && !blocked,
    };
  });

  res.json({ doctorId, date: dateStr, day: dayKey, slots });
});

// ---- Returning-patient recognition & identity verification ----

// Reports whether an email/phone maps to an existing patient WITHOUT exposing PII.
publicRouter.post('/patients/lookup', async (req, res) => {
  const { email, phone } = req.body as { email?: string; phone?: string };
  const emailInput = email?.trim() ?? '';
  const phoneInput = phone?.trim() ?? '';

  if (!emailInput && !phoneInput) {
    res.status(400).json({ error: 'Provide an email address or phone number to check.' });
    return;
  }

  const emailMatch = emailInput ? await findPatientByEmail(emailInput) : undefined;
  const phoneMatch = phoneInput ? await findPatientByPhone(phoneInput) : undefined;

  if (emailMatch && phoneMatch && emailMatch.id !== phoneMatch.id) {
    res.json({ status: 'conflict' });
    return;
  }

  const match = emailMatch ?? phoneMatch;
  if (!match) {
    res.json({ status: 'new' });
    return;
  }

  res.json({
    status: 'found',
    matchedVia: emailMatch && phoneMatch ? 'both' : emailMatch ? 'email' : 'phone',
  });
});

// Issues a single-use, expiring OTP for a recognised patient (no PII is returned).
publicRouter.post('/patients/otp/request', async (req, res) => {
  const { email, phone } = req.body as { email?: string; phone?: string };
  const emailInput = email?.trim() ?? '';
  const phoneInput = phone?.trim() ?? '';

  if (!emailInput && !phoneInput) {
    res.status(400).json({ error: 'Provide an email address or phone number.' });
    return;
  }

  const emailMatch = emailInput ? await findPatientByEmail(emailInput) : undefined;
  const phoneMatch = phoneInput ? await findPatientByPhone(phoneInput) : undefined;

  if (emailMatch && phoneMatch && emailMatch.id !== phoneMatch.id) {
    res.status(409).json({
      error:
        'This email and phone number belong to different patient records. Please contact the clinic.',
      code: 'IDENTITY_CONFLICT',
    });
    return;
  }

  const patient = emailMatch ?? phoneMatch;
  if (!patient) {
    res.status(404).json({
      error: 'No existing patient record found for these details.',
      code: 'NOT_FOUND',
    });
    return;
  }

  const code = String(Math.floor(100000 + Math.random() * 900000));
  const codeHash = await bcrypt.hash(code, 10);
  const expiresAt = new Date(Date.now() + OTP_TTL_MINUTES * 60 * 1000).toISOString();

  // Invalidate any outstanding codes before issuing a new one
  await db.execute('DELETE FROM patient_verifications WHERE patient_id = $1 AND consumed = $2', [
    patient.id,
    false,
  ]);

  const id = `otp-${crypto.randomUUID().slice(0, 8)}`;
  await db.execute(
    'INSERT INTO patient_verifications (id, patient_id, code_hash, attempts, consumed, expires_at) VALUES ($1, $2, $3, $4, $5, $6)',
    [id, patient.id, codeHash, 0, false, expiresAt],
  );

  // Demo system: the code is surfaced so it can be shown on screen (no email/SMS
  // provider). This is disabled in production so demo OTPs can never be used.
  res.json({
    otpSent: true,
    ...(isProduction ? {} : { demo: true, demoCode: code }),
    expiresInSeconds: OTP_TTL_MINUTES * 60,
  });
});

// Verifies an OTP and returns a persistent patient session token + the patient's saved details.
publicRouter.post('/patients/otp/verify', async (req, res) => {
  const { email, phone, code } = req.body as { email?: string; phone?: string; code?: string };
  const emailInput = email?.trim() ?? '';
  const phoneInput = phone?.trim() ?? '';

  if ((!emailInput && !phoneInput) || !code || !isValidOtp(code)) {
    res.status(400).json({ error: 'Valid contact details and a 6-digit code are required.' });
    return;
  }

  const emailMatch = emailInput ? await findPatientByEmail(emailInput) : undefined;
  const phoneMatch = phoneInput ? await findPatientByPhone(phoneInput) : undefined;

  if (emailMatch && phoneMatch && emailMatch.id !== phoneMatch.id) {
    res.status(409).json({
      error: 'This email and phone number belong to different patient records.',
      code: 'IDENTITY_CONFLICT',
    });
    return;
  }

  const patient = emailMatch ?? phoneMatch;
  if (!patient) {
    res.status(404).json({ error: 'No existing patient record found.', code: 'NOT_FOUND' });
    return;
  }

  const record = await db.queryOne<PatientVerificationRow>(
    'SELECT * FROM patient_verifications WHERE patient_id = $1 AND consumed = $2 ORDER BY created_at DESC LIMIT 1',
    [patient.id, false],
  );
  if (!record) {
    res
      .status(400)
      .json({ error: 'No active verification code. Please request a new one.', code: 'NO_CODE' });
    return;
  }
  if (new Date(record.expires_at).getTime() < Date.now()) {
    res.status(410).json({
      error: 'Your verification code has expired. Please request a new one.',
      code: 'EXPIRED',
    });
    return;
  }
  if (Number(record.attempts) >= OTP_MAX_ATTEMPTS) {
    res.status(429).json({
      error: 'Too many incorrect attempts. Please request a new code.',
      code: 'TOO_MANY_ATTEMPTS',
    });
    return;
  }

  const isMatch = await bcrypt.compare(code.trim(), record.code_hash);
  if (!isMatch) {
    await db.execute('UPDATE patient_verifications SET attempts = attempts + 1 WHERE id = $1', [
      record.id,
    ]);
    res.status(401).json({ error: 'Incorrect verification code.', code: 'INVALID_CODE' });
    return;
  }

  await db.execute('UPDATE patient_verifications SET consumed = $1 WHERE id = $2', [true, record.id]);

  const token = signPatientToken(patient.id, patient.email);
  res.json({ verified: true, token, patient: toPatientAccount(patient, false) });
});

// Restores a persistent patient session and returns the saved details (PII gated by token).
publicRouter.get('/patients/me', requirePatient, async (req: AuthenticatedRequest, res) => {
  const patient = await db.queryOne<PatientRow>('SELECT * FROM patients WHERE id = $1', [
    req.patient?.sub ?? '',
  ]);
  if (!patient) {
    res.status(404).json({ error: 'Patient record not found.' });
    return;
  }
  res.json({ patient: toPatientAccount(patient, Boolean(patient.is_new_patient)) });
});

// Lets a verified returning patient update their saved details.
publicRouter.put('/patients/me', requirePatient, async (req: AuthenticatedRequest, res) => {
  const { fullName, email, phone, dateOfBirth } = req.body as {
    fullName?: string;
    email?: string;
    phone?: string;
    dateOfBirth?: string;
  };

  const patient = await db.queryOne<PatientRow>('SELECT * FROM patients WHERE id = $1', [
    req.patient?.sub ?? '',
  ]);
  if (!patient) {
    res.status(404).json({ error: 'Patient record not found.' });
    return;
  }

  const nextName = fullName?.trim() || patient.full_name;
  const nextEmail = email?.trim() || patient.email;
  const nextPhone = phone?.trim() || patient.phone;
  const nextDob = dateOfBirth?.trim() || patient.date_of_birth;

  if (!isValidEmail(nextEmail) || !isValidPhone(nextPhone) || !isValidIsoDate(nextDob)) {
    res.status(400).json({ error: 'Valid email, phone, and date of birth are required.' });
    return;
  }

  const emailNorm = normalizeEmail(nextEmail);
  const phoneNorm = normalizePhone(nextPhone);

  const emailConflict = await db.queryOne<{ id: string }>(
    'SELECT id FROM patients WHERE email_normalized = $1 AND id <> $2',
    [emailNorm, patient.id],
  );
  const phoneConflict = await db.queryOne<{ id: string }>(
    'SELECT id FROM patients WHERE phone_normalized = $1 AND id <> $2',
    [phoneNorm, patient.id],
  );
  if (emailConflict || phoneConflict) {
    res.status(409).json({
      error: 'That email or phone number is already linked to another patient record.',
      code: 'CONTACT_CONFLICT',
    });
    return;
  }

  await db.execute(
    'UPDATE patients SET full_name = $1, email = $2, phone = $3, date_of_birth = $4, email_normalized = $5, phone_normalized = $6 WHERE id = $7',
    [nextName, emailNorm, nextPhone, nextDob, emailNorm, phoneNorm, patient.id],
  );

  const updated = await db.queryOne<PatientRow>('SELECT * FROM patients WHERE id = $1', [patient.id]);
  res.json({ patient: toPatientAccount(updated ?? patient, Boolean(updated?.is_new_patient)) });
});

export interface BookingPatientInput {
  fullName?: string;
  email?: string;
  phone?: string;
  dateOfBirth?: string;
  visitReason?: string;
  isNewPatient?: boolean;
}

export type ResolveBookingPatientResult =
  | {
      ok: true;
      patientId: string;
      isNewPatient: boolean;
      email: string;
      phone: string;
      dateOfBirth: string;
      fullName: string;
      visitReason: string;
    }
  | { ok: false; status: number; error: string; code?: string };

/**
 * Resolves the patient identity for a booking, enforcing CareNest's duplicate
 * and identity-conflict rules. Returns the unique patient id to link to the
 * appointment/payment, or a typed error the route should surface to the client.
 */
export async function resolveBookingPatient(
  patient: BookingPatientInput,
  patientToken?: string,
): Promise<ResolveBookingPatientResult> {
  const emailNorm = normalizeEmail(patient.email ?? '');
  const phoneNorm = normalizePhone(patient.phone ?? '');
  const session = patientToken ? verifyPatientToken(patientToken) : null;

  let patientId: string;
  let isNewPatient = patient.isNewPatient !== false;

  if (session) {
    // Verified returning patient: reuse the existing unique patient ID and update details.
    const existing = await db.queryOne<PatientRow>('SELECT * FROM patients WHERE id = $1', [
      session.sub,
    ]);
    if (!existing) {
      return {
        ok: false,
        status: 404,
        error: 'Your patient session is no longer valid. Please verify your identity again.',
        code: 'SESSION_INVALID',
      };
    }

    const emailConflict = await db.queryOne<{ id: string }>(
      'SELECT id FROM patients WHERE email_normalized = $1 AND id <> $2',
      [emailNorm, existing.id],
    );
    const phoneConflict = await db.queryOne<{ id: string }>(
      'SELECT id FROM patients WHERE phone_normalized = $1 AND id <> $2',
      [phoneNorm, existing.id],
    );
    if (emailConflict || phoneConflict) {
      return {
        ok: false,
        status: 409,
        error: 'The updated email or phone is already linked to another patient record.',
        code: 'CONTACT_CONFLICT',
      };
    }

    await db.execute(
      'UPDATE patients SET full_name = $1, email = $2, phone = $3, date_of_birth = $4, email_normalized = $5, phone_normalized = $6, is_new_patient = $7 WHERE id = $8',
      [
        patient.fullName!.trim(),
        emailNorm,
        patient.phone!.trim(),
        patient.dateOfBirth!,
        emailNorm,
        phoneNorm,
        false,
        existing.id,
      ],
    );
    patientId = existing.id;
    isNewPatient = false;
  } else {
    // No verified session: refuse to create a duplicate record for an already-known patient.
    const emailExisting = await db.queryOne<{ id: string }>(
      'SELECT id FROM patients WHERE email_normalized = $1',
      [emailNorm],
    );
    const phoneExisting = await db.queryOne<{ id: string }>(
      'SELECT id FROM patients WHERE phone_normalized = $1',
      [phoneNorm],
    );
    if (emailExisting || phoneExisting) {
      return {
        ok: false,
        status: 409,
        error:
          'An existing CareNest profile matches these details. Please verify your identity to continue.',
        code: 'VERIFICATION_REQUIRED',
      };
    }

    patientId = `pat-${crypto.randomUUID().slice(0, 8)}`;
    try {
      await db.execute(
        'INSERT INTO patients (id, full_name, email, phone, date_of_birth, is_new_patient, email_normalized, phone_normalized) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)',
        [
          patientId,
          patient.fullName!.trim(),
          emailNorm,
          patient.phone!.trim(),
          patient.dateOfBirth!,
          isNewPatient,
          emailNorm,
          phoneNorm,
        ],
      );
    } catch {
      // Unique index rejected a concurrent duplicate insert
      return {
        ok: false,
        status: 409,
        error:
          'An existing CareNest profile matches these details. Please verify your identity to continue.',
        code: 'VERIFICATION_REQUIRED',
      };
    }
  }

  return {
    ok: true,
    patientId,
    isNewPatient,
    email: emailNorm,
    phone: patient.phone!.trim(),
    dateOfBirth: patient.dateOfBirth!,
    fullName: patient.fullName!.trim(),
    visitReason: (patient.visitReason ?? '').trim(),
  };
}

publicRouter.post('/appointments', async (req, res) => {
  const { doctorId, serviceId, date, timeSlot, patient, patientToken } = req.body as {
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
  };

  if (!doctorId || !date || !isValidIsoDate(date) || !timeSlot) {
    res.status(400).json({ error: 'Doctor, valid date (YYYY-MM-DD), and timeSlot are required.' });
    return;
  }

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
    res.status(400).json({ error: 'Valid patient full name, email, phone, and date of birth are required.' });
    return;
  }

  const doctor = await db.queryOne<DoctorRow>(
    'SELECT * FROM doctors WHERE id = $1 AND active = $2',
    [doctorId, true],
  );
  if (!doctor) {
    res.status(404).json({ error: 'Selected doctor was not found or is inactive.' });
    return;
  }

  // Verify the doctor has an available schedule slot on that weekday
  const parsed = new Date(`${date}T12:00:00`);
  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const dayKey = dayNames[parsed.getDay()];

  const scheduleEntry = await db.queryOne<{ available: number | boolean }>(
    'SELECT available FROM doctor_schedules WHERE doctor_id = $1 AND day_of_week = $2 AND time_slot = $3',
    [doctorId, dayKey, timeSlot],
  );

  if (!scheduleEntry || !scheduleEntry.available) {
    res.status(409).json({ error: 'Selected time slot is not available on this doctor’s schedule.' });
    return;
  }

  const resolvedService = serviceId
    ? await db.queryOne<ServiceRow>('SELECT * FROM services WHERE id = $1', [serviceId])
    : undefined;
  const durationMinutes = Number(resolvedService?.duration_minutes ?? 30);
  const requestedStart = parseTimeToMinutes(timeSlot);

  // Prevent duplicate or overlapping active bookings for the same doctor and date
  const activeBookings = await db.queryAll<{ id: string; time_slot: string; duration_minutes: number }>(
    "SELECT id, time_slot, duration_minutes FROM appointments WHERE doctor_id = $1 AND appointment_date = $2 AND status <> 'Cancelled'",
    [doctorId, date],
  );
  const overlapping = activeBookings.find((b) => {
    if (b.time_slot === timeSlot) return true;
    const existingStart = parseTimeToMinutes(b.time_slot);
    if (requestedStart === null || existingStart === null) return false;
    return intervalsOverlap(
      requestedStart,
      durationMinutes,
      existingStart,
      Number(b.duration_minutes || 30),
    );
  });
  if (overlapping) {
    res.status(409).json({
      error: 'This appointment slot overlaps with an existing booking. Please choose another time.',
    });
    return;
  }

  const resolved = await resolveBookingPatient(patient, patientToken);
  if (!resolved.ok) {
    res.status(resolved.status).json({
      error: resolved.error,
      ...(resolved.code ? { code: resolved.code } : {}),
    });
    return;
  }
  const patientId = resolved.patientId;
  const isNewPatient = resolved.isNewPatient;
  const emailNorm = resolved.email;

  const apptId = `apt-${crypto.randomUUID().slice(0, 8)}`;
  const referenceId = `CN-${Math.floor(100000 + Math.random() * 900000)}`;

  try {
    await db.execute(
      `INSERT INTO appointments
        (id, reference_id, doctor_id, service_id, patient_id, appointment_date, time_slot, visit_reason, status, duration_minutes, consultation_fee)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
      [
        apptId,
        referenceId,
        doctor.id,
        resolvedService?.id ?? null,
        patientId,
        date,
        timeSlot,
        (patient.visitReason ?? '').trim(),
        'Confirmed',
        durationMinutes,
        Number(doctor.consultation_fee),
      ],
    );
  } catch {
    res.status(409).json({ error: 'This appointment slot was just booked. Please select another slot.' });
    return;
  }

  // Queue a front-desk notification for the new online booking. Best-effort:
  // a notification failure must never undo a confirmed appointment.
  try {
    await db.execute(
      `INSERT INTO notifications
        (id, type, appointment_id, patient_name, doctor_name, appointment_date, time_slot, reference_id, message, is_read, dedupe_key)
       VALUES ($1, 'online_booking', $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
      [
        `ntf-${crypto.randomUUID().slice(0, 8)}`,
        apptId,
        patient.fullName.trim(),
        doctor.name,
        date,
        timeSlot,
        referenceId,
        `New online booking ${referenceId} — ${patient.fullName.trim()} with ${doctor.name} on ${date} at ${timeSlot}.`,
        false,
        `online-booking:${apptId}`,
      ],
    );
  } catch {
    // Ignore notification failures.
  }

  const doctorsList = await mapDoctorsWithRelations(true);
  const fullDoctor = doctorsList.find((d) => d.id === doctor.id);

  res.status(201).json({
    confirmation: {
      referenceId,
      status: 'Confirmed',
      createdAt: new Date().toISOString(),
      doctor: fullDoctor,
      service: resolvedService
        ? {
            id: resolvedService.id,
            slug: resolvedService.slug,
            name: resolvedService.name,
            category: resolvedService.category,
            shortDescription: resolvedService.short_description,
            fullDescription: resolvedService.full_description,
            durationMinutes: Number(resolvedService.duration_minutes),
            price: Number(resolvedService.price),
            featured: Boolean(resolvedService.featured),
            highlights: JSON.parse(resolvedService.highlights_json) as string[],
            iconName: resolvedService.icon_name,
          }
        : undefined,
      date,
      timeSlot,
      patient: {
        fullName: patient.fullName.trim(),
        email: emailNorm,
        phone: patient.phone.trim(),
        dateOfBirth: patient.dateOfBirth,
        visitReason: (patient.visitReason ?? '').trim(),
        isNewPatient,
      },
    },
  });
});

publicRouter.post('/contact', async (req, res) => {
  const { name, email, phone, subject, message } = req.body as {
    name?: string;
    email?: string;
    phone?: string;
    subject?: string;
    message?: string;
  };

  if (!name?.trim() || !email?.trim() || !isValidEmail(email) || !message?.trim()) {
    res.status(400).json({ error: 'Valid name, email address, and message are required.' });
    return;
  }

  const id = `msg-${crypto.randomUUID().slice(0, 8)}`;
  const ticketId = `CN-MSG-${Math.floor(1000 + Math.random() * 9000)}`;

  await db.execute(
    'INSERT INTO contact_messages (id, ticket_id, name, email, phone, subject, message, status) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)',
    [
      id,
      ticketId,
      name.trim(),
      email.trim().toLowerCase(),
      phone?.trim() || null,
      subject?.trim() || 'General Inquiry',
      message.trim(),
      'New',
    ],
  );

  res.status(201).json({ ticketId });
});
