import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';
import { Router } from 'express';
import { db } from '../db/database.js';
import { type AuthenticatedRequest, requireAdmin } from '../middleware/auth.js';
import { logStaffActivity } from '../utils/audit.js';
import { intervalsOverlap, parseTimeToMinutes } from '../utils/time.js';
import { isValidEmail, isValidIsoDate, normalizeEmail, normalizePhone, slugify } from '../utils/validation.js';
import { mapDoctorsWithRelations, mapServices } from './public.js';

export const adminRouter = Router();
adminRouter.use(requireAdmin);

// 1. Dashboard Overview
adminRouter.get('/dashboard', async (_req, res) => {
  const appointments = await db.queryAll<{
    id: string;
    reference_id: string;
    appointment_date: string;
    time_slot: string;
    status: string;
    consultation_fee: number;
    doctor_name: string;
    specialty: string;
    patient_name: string;
  }>(
    `SELECT a.id, a.reference_id, a.appointment_date, a.time_slot, a.status, a.consultation_fee,
            d.name AS doctor_name, d.specialty, p.full_name AS patient_name
     FROM appointments a
     JOIN doctors d ON d.id = a.doctor_id
     JOIN patients p ON p.id = a.patient_id
     ORDER BY a.created_at DESC`,
  );

  const doctorCountRow = await db.queryOne<{ count: number }>(
    'SELECT COUNT(*) AS count FROM doctors WHERE active = $1',
    [true],
  );
  const serviceCountRow = await db.queryOne<{ count: number }>(
    'SELECT COUNT(*) AS count FROM services WHERE active = $1',
    [true],
  );
  const patientCountRow = await db.queryOne<{ count: number }>(
    'SELECT COUNT(*) AS count FROM patients',
  );
  const messageCountRow = await db.queryOne<{ count: number }>(
    "SELECT COUNT(*) AS count FROM contact_messages WHERE status = 'New'",
  );

  const statusCounts = {
    Confirmed: appointments.filter((a) => a.status === 'Confirmed').length,
    Completed: appointments.filter((a) => a.status === 'Completed').length,
    Cancelled: appointments.filter((a) => a.status === 'Cancelled').length,
  };

  const bySpecialityMap = new Map<string, number>();
  for (const appt of appointments) {
    bySpecialityMap.set(appt.specialty, (bySpecialityMap.get(appt.specialty) ?? 0) + 1);
  }
  const bySpeciality = Array.from(bySpecialityMap.entries()).map(([specialty, count]) => ({
    specialty,
    count,
  }));

  const estimatedRevenue = appointments
    .filter((a) => a.status !== 'Cancelled')
    .reduce((sum, a) => sum + Number(a.consultation_fee || 0), 0);

  res.json({
    stats: {
      totalAppointments: appointments.length,
      confirmedAppointments: statusCounts.Confirmed,
      activeDoctors: Number(doctorCountRow?.count ?? 0),
      activeServices: Number(serviceCountRow?.count ?? 0),
      totalPatients: Number(patientCountRow?.count ?? 0),
      newMessages: Number(messageCountRow?.count ?? 0),
      estimatedRevenue,
    },
    charts: {
      statusCounts,
      bySpeciality,
    },
    recentAppointments: appointments.slice(0, 6),
  });
});

// 2. Appointments Management
adminRouter.get('/appointments', async (req, res) => {
  const statusFilter = String(req.query.status ?? '').trim();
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
    consultation_fee: number;
    created_at: string;
    doctor_name: string;
    specialty: string;
    service_name: string | null;
    patient_name: string;
    patient_email: string;
    patient_phone: string;
    is_new_patient: number | boolean;
    payment_status: string | null;
    payment_order_id: string | null;
    payment_id: string | null;
    payment_method: string | null;
    payment_currency: string | null;
    payment_amount: number | null;
    payment_transaction_date: string | null;
  }>(
    `SELECT a.*, d.name AS doctor_name, d.specialty, s.name AS service_name,
            p.full_name AS patient_name, p.email AS patient_email, p.phone AS patient_phone, p.is_new_patient,
            pay.status AS payment_status, pay.razorpay_order_id AS payment_order_id,
            pay.razorpay_payment_id AS payment_id, pay.method AS payment_method,
            pay.currency AS payment_currency, pay.amount AS payment_amount,
            pay.transaction_date AS payment_transaction_date
     FROM appointments a
     JOIN doctors d ON d.id = a.doctor_id
     LEFT JOIN services s ON s.id = a.service_id
     JOIN patients p ON p.id = a.patient_id
     LEFT JOIN payments pay ON pay.appointment_id = a.id
     ORDER BY a.appointment_date DESC, a.created_at DESC`,
  );

  const filtered = rows.filter((r) => {
    const matchesStatus = !statusFilter || statusFilter === 'All' || r.status === statusFilter;
    const matchesSearch =
      !search ||
      r.reference_id.toLowerCase().includes(search) ||
      r.patient_name.toLowerCase().includes(search) ||
      r.doctor_name.toLowerCase().includes(search) ||
      r.specialty.toLowerCase().includes(search);
    return matchesStatus && matchesSearch;
  });

  res.json({
    appointments: filtered.map((r) => ({
      ...r,
      consultation_fee: Number(r.consultation_fee),
      is_new_patient: Boolean(r.is_new_patient),
      payment_amount: r.payment_amount === null ? null : Number(r.payment_amount),
    })),
  });
});

// Full transaction details + receipt payload for a single appointment's payment.
adminRouter.get('/appointments/:id/payment', async (req, res) => {
  const appt = await db.queryOne<{
    id: string;
    reference_id: string;
    appointment_date: string;
    time_slot: string;
    visit_reason: string;
    status: string;
    consultation_fee: number;
    created_at: string;
    doctor_name: string;
    specialty: string;
    patient_name: string;
    patient_email: string;
    patient_phone: string;
    is_new_patient: number | boolean;
  }>(
    `SELECT a.id, a.reference_id, a.appointment_date, a.time_slot, a.visit_reason, a.status,
            a.consultation_fee, a.created_at, d.name AS doctor_name, d.specialty,
            p.full_name AS patient_name, p.email AS patient_email, p.phone AS patient_phone,
            p.is_new_patient
     FROM appointments a
     JOIN doctors d ON d.id = a.doctor_id
     JOIN patients p ON p.id = a.patient_id
     WHERE a.id = $1`,
    [req.params.id],
  );
  if (!appt) {
    res.status(404).json({ error: 'Appointment not found.' });
    return;
  }

  const payment = await db.queryOne<{
    id: string;
    patient_id: string;
    appointment_id: string | null;
    razorpay_order_id: string;
    razorpay_payment_id: string | null;
    amount: number;
    currency: string;
    status: string;
    method: string | null;
    error_reason: string | null;
    transaction_date: string | null;
    created_at: string;
  }>(
    'SELECT id, patient_id, appointment_id, razorpay_order_id, razorpay_payment_id, amount, currency, status, method, error_reason, transaction_date, created_at FROM payments WHERE appointment_id = $1 ORDER BY created_at DESC LIMIT 1',
    [req.params.id],
  );

  res.json({
    appointment: {
      ...appt,
      consultation_fee: Number(appt.consultation_fee),
      is_new_patient: Boolean(appt.is_new_patient),
    },
    payment: payment
      ? {
          id: payment.id,
          patientId: payment.patient_id,
          appointmentId: payment.appointment_id,
          orderId: payment.razorpay_order_id,
          paymentId: payment.razorpay_payment_id,
          amount: Number(payment.amount),
          currency: payment.currency,
          status: payment.status,
          method: payment.method,
          errorReason: payment.error_reason,
          transactionDate: payment.transaction_date,
          createdAt: payment.created_at,
        }
      : null,
  });
});

adminRouter.patch('/appointments/:id/status', async (req, res) => {
  const { status } = req.body as { status?: string };
  if (!status || !['Confirmed', 'Completed', 'Cancelled'].includes(status)) {
    res.status(400).json({ error: 'Invalid status. Must be Confirmed, Completed, or Cancelled.' });
    return;
  }

  const result = await db.execute('UPDATE appointments SET status = $1 WHERE id = $2', [
    status,
    req.params.id,
  ]);
  if (result.changes === 0) {
    res.status(404).json({ error: 'Appointment not found.' });
    return;
  }
  res.json({ id: req.params.id, status });
});

adminRouter.patch('/appointments/:id/reschedule', async (req, res) => {
  const { date, timeSlot } = req.body as { date?: string; timeSlot?: string };
  if (!date || !isValidIsoDate(date) || !timeSlot?.trim()) {
    res.status(400).json({ error: 'Valid date (YYYY-MM-DD) and timeSlot are required.' });
    return;
  }

  const appt = await db.queryOne<{
    id: string;
    doctor_id: string;
    duration_minutes: number;
  }>('SELECT id, doctor_id, duration_minutes FROM appointments WHERE id = $1', [req.params.id]);
  if (!appt) {
    res.status(404).json({ error: 'Appointment not found.' });
    return;
  }

  const parsed = new Date(`${date}T12:00:00`);
  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const dayKey = dayNames[parsed.getDay()];

  const scheduleEntry = await db.queryOne<{ available: number | boolean }>(
    'SELECT available FROM doctor_schedules WHERE doctor_id = $1 AND day_of_week = $2 AND time_slot = $3',
    [appt.doctor_id, dayKey, timeSlot.trim()],
  );
  if (!scheduleEntry || !scheduleEntry.available) {
    res.status(409).json({ error: 'Selected time slot is not available on this doctor’s schedule.' });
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
    res.status(409).json({ error: 'Requested time overlaps with another active appointment.' });
    return;
  }

  await db.execute(
    "UPDATE appointments SET appointment_date = $1, time_slot = $2, status = 'Confirmed' WHERE id = $3",
    [date, timeSlot.trim(), appt.id],
  );

  res.json({ id: appt.id, date, timeSlot: timeSlot.trim(), status: 'Confirmed' });
});

// 3. Doctors Management
adminRouter.get('/doctors', async (_req, res) => {
  const doctors = await mapDoctorsWithRelations(false);
  const rawActive = await db.queryAll<{ id: string; active: number | boolean }>(
    'SELECT id, active FROM doctors',
  );
  const activeMap = new Map(rawActive.map((r) => [r.id, Boolean(r.active)]));

  res.json({
    doctors: doctors.map((d) => ({
      ...d,
      active: activeMap.get(d.id) ?? true,
    })),
  });
});

adminRouter.post('/doctors', async (req, res) => {
  const body = req.body as {
    name?: string;
    title?: string;
    specialty?: string;
    qualifications?: string;
    experienceYears?: number;
    consultationFee?: number;
    languages?: string[];
    shortBio?: string;
    fullBio?: string;
    serviceIds?: string[];
    featured?: boolean;
    acceptingNewPatients?: boolean;
  };

  if (!body.name?.trim() || !body.specialty?.trim() || !body.qualifications?.trim()) {
    res.status(400).json({ error: 'Doctor name, specialty, and qualifications are required.' });
    return;
  }

  const id = `doc-${crypto.randomUUID().slice(0, 8)}`;
  const slug = `${slugify(body.name)}-${id.slice(-4)}`;
  const specSlug = slugify(body.specialty);
  const specId = `spec-${specSlug}`;

  const specExists = await db.queryOne<{ id: string }>(
    'SELECT id FROM specialities WHERE id = $1',
    [specId],
  );
  if (!specExists) {
    await db.execute(
      'INSERT INTO specialities (id, name, slug, description) VALUES ($1, $2, $3, $4)',
      [specId, body.specialty.trim(), specSlug, `${body.specialty.trim()} department`],
    );
  }

  const initials = body.name
    .replace(/^Dr\.\s*/i, '')
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('') || 'DR';

  await db.execute(
    `INSERT INTO doctors
      (id, slug, name, title, speciality_id, specialty, qualifications, experience_years, rating, review_count, consultation_fee, languages_json, education_json, certifications_json, short_bio, full_bio, avatar_bg, avatar_initials, avatar_gender, featured, accepting_new_patients, active)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, $22)`,
    [
      id,
      slug,
      body.name.trim(),
      body.title?.trim() || `${body.specialty.trim()} Specialist`,
      specId,
      body.specialty.trim(),
      body.qualifications.trim(),
      Number(body.experienceYears ?? 5),
      4.9,
      0,
      Number(body.consultationFee ?? 800),
      JSON.stringify(body.languages?.length ? body.languages : ['English']),
      JSON.stringify(['Board-Certified Medical Training (Demo)']),
      JSON.stringify([`Certified in ${body.specialty.trim()}`]),
      body.shortBio?.trim() || `Specialist in ${body.specialty.trim()} at CareNest.`,
      body.fullBio?.trim() || body.shortBio?.trim() || `Specialist in ${body.specialty.trim()} at CareNest.`,
      'from-[#0f2942] to-[#1d5bd6]',
      initials,
      'female',
      Boolean(body.featured),
      body.acceptingNewPatients !== false,
      true,
    ],
  );

  for (const srvId of body.serviceIds ?? []) {
    await db.execute('INSERT INTO doctor_services (doctor_id, service_id) VALUES ($1, $2)', [
      id,
      srvId,
    ]);
  }

  // Seed default Mon-Fri slots for the new doctor
  const defaultDays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
  const defaultTimes = ['09:00 AM', '11:00 AM', '02:00 PM', '04:00 PM'];
  for (const day of defaultDays) {
    for (const time of defaultTimes) {
      const schedId = `sch-${id}-${day}-${time.replace(/[^a-zA-Z0-9]/g, '')}`;
      await db.execute(
        'INSERT INTO doctor_schedules (id, doctor_id, day_of_week, time_slot, available) VALUES ($1, $2, $3, $4, $5)',
        [schedId, id, day, time, true],
      );
    }
  }

  res.status(201).json({ id, slug });
});

adminRouter.put('/doctors/:id', async (req, res) => {
  const body = req.body as {
    name?: string;
    title?: string;
    specialty?: string;
    qualifications?: string;
    experienceYears?: number;
    consultationFee?: number;
    shortBio?: string;
    fullBio?: string;
    featured?: boolean;
    acceptingNewPatients?: boolean;
    active?: boolean;
    serviceIds?: string[];
  };

  if (!body.name?.trim() || !body.qualifications?.trim()) {
    res.status(400).json({ error: 'Doctor name and qualifications are required.' });
    return;
  }

  const result = await db.execute(
    `UPDATE doctors
     SET name = $1, title = $2, qualifications = $3, experience_years = $4,
         consultation_fee = $5, short_bio = $6, full_bio = $7,
         featured = $8, accepting_new_patients = $9, active = $10
     WHERE id = $11`,
    [
      body.name.trim(),
      body.title?.trim() || 'Consultant Physician',
      body.qualifications.trim(),
      Number(body.experienceYears ?? 5),
      Number(body.consultationFee ?? 800),
      body.shortBio?.trim() || '',
      body.fullBio?.trim() || body.shortBio?.trim() || '',
      Boolean(body.featured),
      body.acceptingNewPatients !== false,
      body.active !== false,
      req.params.id,
    ],
  );

  if (result.changes === 0) {
    res.status(404).json({ error: 'Doctor not found.' });
    return;
  }

  if (Array.isArray(body.serviceIds)) {
    await db.execute('DELETE FROM doctor_services WHERE doctor_id = $1', [req.params.id]);
    for (const srvId of body.serviceIds) {
      await db.execute('INSERT INTO doctor_services (doctor_id, service_id) VALUES ($1, $2)', [
        req.params.id,
        srvId,
      ]);
    }
  }

  res.json({ updated: true });
});

adminRouter.delete('/doctors/:id', async (req, res) => {
  const apptCount = await db.queryOne<{ count: number }>(
    'SELECT COUNT(*) AS count FROM appointments WHERE doctor_id = $1',
    [req.params.id],
  );
  if (Number(apptCount?.count ?? 0) > 0) {
    await db.execute('UPDATE doctors SET active = $1 WHERE id = $2', [false, req.params.id]);
    res.json({ archived: true, message: 'Doctor has existing appointments and was deactivated.' });
    return;
  }
  await db.execute('DELETE FROM doctors WHERE id = $1', [req.params.id]);
  res.json({ deleted: true });
});

// 4. Patients Management
adminRouter.get('/patients', async (req, res) => {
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
    `SELECT p.*, COUNT(a.id) AS appointment_count, MAX(a.appointment_date) AS last_visit_date
     FROM patients p
     LEFT JOIN appointments a ON a.patient_id = p.id
     GROUP BY p.id
     ORDER BY p.created_at DESC`,
  );

  const filtered = rows.filter(
    (p) =>
      !search ||
      p.full_name.toLowerCase().includes(search) ||
      p.email.toLowerCase().includes(search) ||
      p.phone.toLowerCase().includes(search),
  );

  res.json({
    patients: filtered.map((p) => ({
      ...p,
      is_new_patient: Boolean(p.is_new_patient),
      appointment_count: Number(p.appointment_count),
    })),
  });
});

// 5. Services & Specialities Management
adminRouter.get('/services', async (_req, res) => {
  const services = await mapServices(false);
  const specialities = await db.queryAll<{ id: string; name: string; slug: string }>(
    'SELECT id, name, slug FROM specialities ORDER BY name ASC',
  );
  res.json({ services, specialities });
});

adminRouter.post('/services', async (req, res) => {
  const body = req.body as {
    name?: string;
    category?: string;
    shortDescription?: string;
    fullDescription?: string;
    durationMinutes?: number;
    price?: number;
    iconName?: string;
    highlights?: string[];
  };

  if (!body.name?.trim() || !body.category?.trim() || !body.shortDescription?.trim()) {
    res.status(400).json({ error: 'Service name, category, and short description are required.' });
    return;
  }

  const id = `srv-${crypto.randomUUID().slice(0, 8)}`;
  const slug = `${slugify(body.name)}-${id.slice(-4)}`;
  const specSlug = slugify(body.category);
  const specId = `spec-${specSlug}`;

  const specExists = await db.queryOne<{ id: string }>(
    'SELECT id FROM specialities WHERE id = $1',
    [specId],
  );
  if (!specExists) {
    await db.execute(
      'INSERT INTO specialities (id, name, slug, description) VALUES ($1, $2, $3, $4)',
      [specId, body.category.trim(), specSlug, `${body.category.trim()} department`],
    );
  }

  await db.execute(
    `INSERT INTO services
      (id, slug, name, speciality_id, category, short_description, full_description, duration_minutes, price, featured, highlights_json, icon_name, active)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)`,
    [
      id,
      slug,
      body.name.trim(),
      specId,
      body.category.trim(),
      body.shortDescription.trim(),
      body.fullDescription?.trim() || body.shortDescription.trim(),
      Number(body.durationMinutes ?? 30),
      Number(body.price ?? 600),
      true,
      JSON.stringify(body.highlights?.length ? body.highlights : ['Specialist consultation']),
      body.iconName || 'Stethoscope',
      true,
    ],
  );

  res.status(201).json({ id, slug });
});

adminRouter.put('/services/:id', async (req, res) => {
  const body = req.body as {
    name?: string;
    category?: string;
    shortDescription?: string;
    fullDescription?: string;
    durationMinutes?: number;
    price?: number;
    iconName?: string;
    highlights?: string[];
  };

  if (!body.name?.trim() || !body.shortDescription?.trim()) {
    res.status(400).json({ error: 'Service name and short description are required.' });
    return;
  }

  const result = await db.execute(
    `UPDATE services
     SET name = $1, short_description = $2, full_description = $3,
         duration_minutes = $4, price = $5, icon_name = $6, highlights_json = $7
     WHERE id = $8`,
    [
      body.name.trim(),
      body.shortDescription.trim(),
      body.fullDescription?.trim() || body.shortDescription.trim(),
      Number(body.durationMinutes ?? 30),
      Number(body.price ?? 600),
      body.iconName || 'Stethoscope',
      JSON.stringify(body.highlights ?? []),
      req.params.id,
    ],
  );

  if (result.changes === 0) {
    res.status(404).json({ error: 'Service not found.' });
    return;
  }
  res.json({ updated: true });
});

adminRouter.delete('/services/:id', async (req, res) => {
  await db.execute('DELETE FROM services WHERE id = $1', [req.params.id]);
  res.json({ deleted: true });
});

// 6. Schedules & Availability Management
adminRouter.get('/schedules/:doctorId', async (req, res) => {
  const rows = await db.queryAll<{
    id: string;
    day_of_week: string;
    time_slot: string;
    available: number | boolean;
  }>(
    'SELECT id, day_of_week, time_slot, available FROM doctor_schedules WHERE doctor_id = $1',
    [req.params.doctorId],
  );

  res.json({
    slots: rows.map((r) => ({
      id: r.id,
      day: r.day_of_week,
      time: r.time_slot,
      available: Boolean(r.available),
    })),
  });
});

adminRouter.put('/schedules/:doctorId', async (req, res) => {
  const { slots } = req.body as {
    slots?: Array<{ day: string; time: string; available: boolean }>;
  };
  if (!Array.isArray(slots)) {
    res.status(400).json({ error: 'slots array is required.' });
    return;
  }

  await db.execute('DELETE FROM doctor_schedules WHERE doctor_id = $1', [req.params.doctorId]);
  for (const slot of slots) {
    if (!slot.day || !slot.time) continue;
    const schedId = `sch-${req.params.doctorId}-${slot.day}-${slot.time.replace(/[^a-zA-Z0-9]/g, '')}`;
    await db.execute(
      'INSERT INTO doctor_schedules (id, doctor_id, day_of_week, time_slot, available) VALUES ($1, $2, $3, $4, $5)',
      [schedId, req.params.doctorId, slot.day, slot.time, slot.available],
    );
  }

  res.json({ updated: true, count: slots.length });
});

// 7. Website Content Management (CMS)
adminRouter.get('/content', async (_req, res) => {
  const row = await db.queryOne<{
    content_json: string;
    published_at: string;
    updated_by: string | null;
  }>('SELECT content_json, published_at, updated_by FROM website_content WHERE key = $1', [
    'site_content',
  ]);
  if (!row) {
    res.status(404).json({ error: 'Website content not found.' });
    return;
  }
  res.json({
    content: JSON.parse(row.content_json),
    publishedAt: row.published_at,
    updatedBy: row.updated_by,
  });
});

adminRouter.put('/content', async (req: AuthenticatedRequest, res) => {
  const { content } = req.body as { content?: unknown };
  if (!content || typeof content !== 'object') {
    res.status(400).json({ error: 'Valid content object is required.' });
    return;
  }

  const nowIso = new Date().toISOString();
  await db.execute(
    'UPDATE website_content SET content_json = $1, published_at = $2, updated_by = $3 WHERE key = $4',
    [JSON.stringify(content), nowIso, req.admin?.email ?? 'admin', 'site_content'],
  );

  res.json({ published: true, publishedAt: nowIso });
});

// 8. Contact Messages
adminRouter.get('/messages', async (_req, res) => {
  const messages = await db.queryAll(
    'SELECT * FROM contact_messages ORDER BY created_at DESC',
  );
  res.json({ messages });
});

adminRouter.patch('/messages/:id/status', async (req, res) => {
  const { status } = req.body as { status?: string };
  if (!status || !['New', 'Reviewed', 'Resolved'].includes(status)) {
    res.status(400).json({ error: 'Invalid status.' });
    return;
  }
  await db.execute('UPDATE contact_messages SET status = $1 WHERE id = $2', [
    status,
    req.params.id,
  ]);
  res.json({ id: req.params.id, status });
});

// 9. Staff Management (admin only)
adminRouter.get('/staff', async (_req, res) => {
  const staff = await db.queryAll<{
    id: string;
    name: string;
    email: string;
    role: string;
    active: number | boolean;
    created_at: string;
  }>('SELECT id, name, email, role, active, created_at FROM admin_users ORDER BY role ASC, created_at ASC');

  const activityRows = await db.queryAll<{ staff_id: string | null; created_at: string }>(
    'SELECT staff_id, created_at FROM staff_activity ORDER BY created_at DESC',
  );
  const staffActivity = new Map<string, { count: number; lastActive: string | null }>();
  for (const a of activityRows) {
    if (!a.staff_id) continue;
    const cur = staffActivity.get(a.staff_id) ?? { count: 0, lastActive: null };
    cur.count += 1;
    if (!cur.lastActive) cur.lastActive = a.created_at;
    staffActivity.set(a.staff_id, cur);
  }

  res.json({
    staff: staff.map((s) => {
      const stats = staffActivity.get(s.id);
      return {
        id: s.id,
        name: s.name,
        email: s.email,
        role: s.role,
        active: typeof s.active === 'boolean' ? s.active : Number(s.active) === 1,
        createdAt: s.created_at,
        activityCount: stats?.count ?? 0,
        lastActive: stats?.lastActive ?? null,
      };
    }),
  });
});

adminRouter.post('/staff', async (req: AuthenticatedRequest, res) => {
  const { name, email, password, role } = req.body as {
    name?: string;
    email?: string;
    password?: string;
    role?: string;
  };
  if (!name?.trim() || !email?.trim() || !isValidEmail(email)) {
    res.status(400).json({ error: 'A valid name and email are required.' });
    return;
  }
  if (!password || password.length < 8) {
    res.status(400).json({ error: 'A password of at least 8 characters is required.' });
    return;
  }
  const staffRole = role === 'admin' ? 'admin' : 'receptionist';
  const normalizedEmail = email.trim().toLowerCase();
  const existing = await db.queryOne<{ id: string }>('SELECT id FROM admin_users WHERE email = $1', [
    normalizedEmail,
  ]);
  if (existing) {
    res.status(409).json({ error: 'A staff account with this email already exists.' });
    return;
  }

  const id = `stf-${crypto.randomUUID().slice(0, 8)}`;
  const hash = await bcrypt.hash(password, 10);
  await db.execute(
    'INSERT INTO admin_users (id, name, email, password_hash, role, active) VALUES ($1, $2, $3, $4, $5, $6)',
    [id, name.trim(), normalizedEmail, hash, staffRole, true],
  );
  await logStaffActivity(
    req,
    'staff.create',
    'staff',
    id,
    `Created ${staffRole} account for ${name.trim()} (${normalizedEmail})`,
  );
  res.status(201).json({ id, name: name.trim(), email: normalizedEmail, role: staffRole, active: true });
});

adminRouter.patch('/staff/:id', async (req: AuthenticatedRequest, res) => {
  const staffId = String(req.params.id);
  const { name, active, password } = req.body as {
    name?: string;
    active?: boolean;
    password?: string;
  };
  const staff = await db.queryOne<{ id: string; role: string }>(
    'SELECT id, role FROM admin_users WHERE id = $1',
    [staffId],
  );
  if (!staff) {
    res.status(404).json({ error: 'Staff account not found.' });
    return;
  }

  const updates: string[] = [];
  const params: Array<string | boolean> = [];
  let idx = 1;

  if (typeof name === 'string' && name.trim()) {
    updates.push(`name = $${idx++}`);
    params.push(name.trim());
  }
  if (typeof active === 'boolean') {
    if (staff.id === req.admin?.sub && active === false) {
      res.status(400).json({ error: 'You cannot deactivate your own account.' });
      return;
    }
    updates.push(`active = $${idx++}`);
    params.push(active);
  }
  if (typeof password === 'string' && password) {
    if (password.length < 8) {
      res.status(400).json({ error: 'A password of at least 8 characters is required.' });
      return;
    }
    updates.push(`password_hash = $${idx++}`);
    params.push(await bcrypt.hash(password, 10));
  }

  if (updates.length === 0) {
    res.status(400).json({ error: 'Nothing to update.' });
    return;
  }

  params.push(staffId);
  await db.execute(`UPDATE admin_users SET ${updates.join(', ')} WHERE id = $${idx}`, params);
  await logStaffActivity(
    req,
    'staff.update',
    'staff',
    staffId,
    `Updated staff account ${staffId}${typeof active === 'boolean' ? (active ? ' (activated)' : ' (deactivated)') : ''}`,
  );
  res.json({ id: staffId, updated: true });
});

adminRouter.get('/staff/activity', async (_req, res) => {
  const rows = await db.queryAll<{
    id: string;
    staff_id: string | null;
    staff_name: string;
    staff_role: string;
    action: string;
    entity_type: string;
    entity_id: string | null;
    detail: string;
    created_at: string;
  }>('SELECT * FROM staff_activity ORDER BY created_at DESC LIMIT 100');
  res.json({
    activity: rows.map((r) => ({
      id: r.id,
      staffId: r.staff_id,
      staffName: r.staff_name,
      staffRole: r.staff_role,
      action: r.action,
      entityType: r.entity_type,
      entityId: r.entity_id,
      detail: r.detail,
      createdAt: r.created_at,
    })),
  });
});

// 10. Registered contact-change requests (admin approval).
adminRouter.get('/contact-changes', async (_req, res) => {
  const rows = await db.queryAll<{
    id: string;
    patient_id: string;
    new_email: string;
    new_phone: string;
    otp_verified: number | boolean;
    status: string;
    requested_by_name: string;
    created_at: string;
  }>(
    `SELECT id, patient_id, new_email, new_phone, otp_verified, status, requested_by_name, created_at
     FROM contact_change_requests
     WHERE status = 'Pending'
     ORDER BY created_at DESC`,
  );

  const requests = [];
  for (const r of rows) {
    const p = await db.queryOne<{ full_name: string; email: string; phone: string }>(
      'SELECT full_name, email, phone FROM patients WHERE id = $1',
      [r.patient_id],
    );
    requests.push({
      id: r.id,
      patientId: r.patient_id,
      patientName: p?.full_name ?? 'Unknown patient',
      currentEmail: p?.email ?? '',
      currentPhone: p?.phone ?? '',
      newEmail: r.new_email,
      newPhone: r.new_phone,
      otpVerified: typeof r.otp_verified === 'boolean' ? r.otp_verified : Number(r.otp_verified) === 1,
      status: r.status,
      requestedBy: r.requested_by_name,
      createdAt: r.created_at,
    });
  }
  res.json({ requests });
});

adminRouter.post('/contact-changes/:id/approve', async (req: AuthenticatedRequest, res) => {
  const requestId = String(req.params.id);
  const record = await db.queryOne<{
    id: string;
    patient_id: string;
    new_email: string;
    new_phone: string;
    otp_verified: number | boolean;
    status: string;
  }>(
    'SELECT id, patient_id, new_email, new_phone, otp_verified, status FROM contact_change_requests WHERE id = $1',
    [requestId],
  );
  if (!record || record.status !== 'Pending') {
    res.status(404).json({ error: 'No pending contact change request was found.' });
    return;
  }
  const verified =
    typeof record.otp_verified === 'boolean' ? record.otp_verified : Number(record.otp_verified) === 1;
  if (!verified) {
    res.status(409).json({ error: 'This change has not completed OTP verification yet.' });
    return;
  }

  if (record.new_email) {
    const emailConflict = await db.queryOne<{ id: string }>(
      'SELECT id FROM patients WHERE email_normalized = $1 AND id <> $2',
      [normalizeEmail(record.new_email), record.patient_id],
    );
    if (emailConflict) {
      res.status(409).json({ error: 'That email address is now linked to another patient record.' });
      return;
    }
  }
  if (record.new_phone) {
    const phoneConflict = await db.queryOne<{ id: string }>(
      'SELECT id FROM patients WHERE phone_normalized = $1 AND id <> $2',
      [normalizePhone(record.new_phone), record.patient_id],
    );
    if (phoneConflict) {
      res.status(409).json({ error: 'That mobile number is now linked to another patient record.' });
      return;
    }
  }

  const patient = await db.queryOne<{ email: string; phone: string }>(
    'SELECT email, phone FROM patients WHERE id = $1',
    [record.patient_id],
  );
  const nextEmail = record.new_email || patient?.email || '';
  const nextPhone = record.new_phone || patient?.phone || '';

  await db.execute(
    'UPDATE patients SET email = $1, phone = $2, email_normalized = $3, phone_normalized = $4 WHERE id = $5',
    [nextEmail, nextPhone, normalizeEmail(nextEmail), normalizePhone(nextPhone), record.patient_id],
  );
  await db.execute(
    "UPDATE contact_change_requests SET status = 'Approved', reviewed_by = $1, reviewed_by_name = $2, reviewed_at = $3 WHERE id = $4",
    [req.admin?.sub ?? null, req.admin?.name ?? '', new Date().toISOString(), requestId],
  );
  await logStaffActivity(
    req,
    'patient.contact-change.approve',
    'patient',
    record.patient_id,
    'Approved and applied a registered contact change',
  );
  res.json({ approved: true });
});

adminRouter.post('/contact-changes/:id/reject', async (req: AuthenticatedRequest, res) => {
  const requestId = String(req.params.id);
  const record = await db.queryOne<{ id: string; patient_id: string; status: string }>(
    'SELECT id, patient_id, status FROM contact_change_requests WHERE id = $1',
    [requestId],
  );
  if (!record || record.status !== 'Pending') {
    res.status(404).json({ error: 'No pending contact change request was found.' });
    return;
  }
  await db.execute(
    "UPDATE contact_change_requests SET status = 'Rejected', reviewed_by = $1, reviewed_by_name = $2, reviewed_at = $3 WHERE id = $4",
    [req.admin?.sub ?? null, req.admin?.name ?? '', new Date().toISOString(), requestId],
  );
  await logStaffActivity(
    req,
    'patient.contact-change.reject',
    'patient',
    record.patient_id,
    'Rejected a registered contact change',
  );
  res.json({ rejected: true });
});

