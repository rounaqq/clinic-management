import crypto from 'node:crypto';
import { Router } from 'express';
import { db } from '../db/database.js';
import { intervalsOverlap, parseTimeToMinutes } from '../utils/time.js';
import { isValidEmail, isValidIsoDate, isValidPhone } from '../utils/validation.js';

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

  const slots = scheduleSlots.map((slot) => {
    const slotStart = parseTimeToMinutes(slot.time_slot);
    const hasOverlap = bookedRows.some((b) => {
      if (b.time_slot === slot.time_slot) return true;
      const bStart = parseTimeToMinutes(b.time_slot);
      if (slotStart === null || bStart === null) return false;
      return intervalsOverlap(slotStart, requestedDuration, bStart, Number(b.duration_minutes || 30));
    });
    return {
      time: slot.time_slot,
      available: Boolean(slot.available) && !hasOverlap,
    };
  });

  res.json({ doctorId, date: dateStr, day: dayKey, slots });
});

publicRouter.post('/appointments', async (req, res) => {
  const { doctorId, serviceId, date, timeSlot, patient } = req.body as {
    doctorId?: string;
    serviceId?: string;
    date?: string;
    timeSlot?: string;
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

  const patientId = `pat-${crypto.randomUUID().slice(0, 8)}`;
  await db.execute(
    'INSERT INTO patients (id, full_name, email, phone, date_of_birth, is_new_patient) VALUES ($1, $2, $3, $4, $5, $6)',
    [
      patientId,
      patient.fullName.trim(),
      patient.email.trim().toLowerCase(),
      patient.phone.trim(),
      patient.dateOfBirth,
      patient.isNewPatient !== false,
    ],
  );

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
        email: patient.email.trim().toLowerCase(),
        phone: patient.phone.trim(),
        dateOfBirth: patient.dateOfBirth,
        visitReason: (patient.visitReason ?? '').trim(),
        isNewPatient: patient.isNewPatient !== false,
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
