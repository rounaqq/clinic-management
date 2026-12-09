import bcrypt from 'bcryptjs';
import { clinicConfig } from '../../../src/data/clinicConfig.js';
import { doctorsData } from '../../../src/data/doctors.js';
import { faqsData } from '../../../src/data/faqs.js';
import { servicesData } from '../../../src/data/services.js';
import {
  DEFAULT_FOOTER,
  DEFAULT_NAVIGATION,
  DEFAULT_PAGES,
  DEFAULT_SEO,
  DEFAULT_SITE_IMAGES,
  DEFAULT_SECTION_VISIBILITY,
} from '../../../src/data/siteContent.js';
import { normalizeEmail, normalizePhone } from '../utils/validation.js';
import { db } from './database.js';

const isProduction = process.env.NODE_ENV === 'production' || process.env.VERCEL === '1';

export interface SiteTestimonial {
  id: string;
  patientName: string;
  patientContext: string;
  department: string;
  doctorName: string;
  rating: number;
  quote: string;
}

export interface SiteImagesConfig {
  heroBackground: string;
  whyChoose3d: string;
  about3d: string;
  clinicInterior: string;
  navbarLogo: string;
  footerLogo: string;
}

export interface SectionVisibilityConfig {
  specialities: boolean;
  statsStrip: boolean;
  whyChooseUs: boolean;
  featuredDoctors: boolean;
  howItWorks: boolean;
  faqs: boolean;
  ctaBanner: boolean;
}

export interface PublishedSiteContent {
  config: typeof clinicConfig;
  faqs: typeof faqsData;
  testimonials: SiteTestimonial[];
  images: SiteImagesConfig;
  sectionVisibility: SectionVisibilityConfig;
  footerNote: string;
  navigation: typeof DEFAULT_NAVIGATION;
  footer: typeof DEFAULT_FOOTER;
  pages: typeof DEFAULT_PAGES;
  seo: typeof DEFAULT_SEO;
}

const DEFAULT_TESTIMONIALS: SiteTestimonial[] = [
  {
    id: 'test-1',
    patientName: 'Mehreen Qazi',
    patientContext: 'Annual Preventive Care (Demo)',
    department: 'General Medicine',
    doctorName: 'Dr. Aamir Rather',
    rating: 5,
    quote:
      'Booking online took less than two minutes, and Dr. Rather walked through every lab marker with remarkable clarity.',
  },
  {
    id: 'test-2',
    patientName: 'Rajesh Kulkarni',
    patientContext: 'Preventive Cardiology (Demo)',
    department: 'Cardiology',
    doctorName: 'Dr. Rafiya Jan',
    rating: 5,
    quote:
      'Calm clinic atmosphere, zero waiting room chaos, and a clear preventive heart health plan.',
  },
  {
    id: 'test-3',
    patientName: 'Sana Mir',
    patientContext: 'Skin Screening (Demo)',
    department: 'Dermatology',
    doctorName: 'Dr. Insha Wani',
    rating: 5,
    quote:
      'Transparent consultation fees upfront and unhurried answers to every question.',
  },
];

const DEFAULT_SITE_CONTENT: PublishedSiteContent = {
  config: clinicConfig,
  faqs: faqsData,
  testimonials: DEFAULT_TESTIMONIALS,
  images: DEFAULT_SITE_IMAGES,
  sectionVisibility: DEFAULT_SECTION_VISIBILITY,
  footerNote: 'Phase 2 Integrated Clinic Website & Management Portal (Demo Data).',
  navigation: DEFAULT_NAVIGATION,
  footer: DEFAULT_FOOTER,
  pages: DEFAULT_PAGES,
  seo: DEFAULT_SEO,
};

/**
 * Marker key recorded once the localisation sync has run, so subsequent
 * administrator edits to the catalogue are never overwritten on restart.
 */
const LOCALISATION_MARKER_KEY = 'localisation_srinagar_v1';

/**
 * One-time, non-destructive data migration that aligns legacy (US-localised)
 * catalogue data with the current Srinagar localisation. It only UPDATEs the
 * doctors/services catalogue and the published clinic details; patient,
 * appointment, payment and staff records are never touched, and the marker row
 * makes the sync idempotent.
 */
async function reconcileLocalisation(): Promise<void> {
  const marker = await db.queryOne<{ key: string }>(
    'SELECT key FROM website_content WHERE key = $1',
    [LOCALISATION_MARKER_KEY],
  );
  if (marker) return;

  // 1. Sync each seeded doctor to the current Srinagar profile (keeps the row id,
  //    so all linked appointments and payments stay intact).
  for (const doc of doctorsData) {
    const exists = await db.queryOne<{ id: string }>('SELECT id FROM doctors WHERE id = $1', [doc.id]);
    if (!exists) continue;
    const specId = `spec-${doc.specialty.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
    await db.execute(
      `UPDATE doctors SET
         slug = $1, name = $2, title = $3, speciality_id = $4, specialty = $5,
         qualifications = $6, experience_years = $7, rating = $8, review_count = $9,
         consultation_fee = $10, languages_json = $11, education_json = $12,
         certifications_json = $13, short_bio = $14, full_bio = $15, avatar_url = $16,
         avatar_bg = $17, avatar_initials = $18, avatar_gender = $19, featured = $20,
         accepting_new_patients = $21
       WHERE id = $22`,
      [
        doc.slug,
        doc.name,
        doc.title,
        specId,
        doc.specialty,
        doc.qualifications,
        doc.experienceYears,
        doc.rating,
        doc.reviewCount,
        doc.consultationFee,
        JSON.stringify(doc.languages),
        JSON.stringify(doc.education),
        JSON.stringify(doc.certifications),
        doc.shortBio,
        doc.fullBio,
        doc.avatarUrl ?? null,
        doc.avatarTheme.bg,
        doc.avatarTheme.initials,
        doc.avatarTheme.gender,
        doc.featured,
        doc.acceptingNewPatients,
        doc.id,
      ],
    );
  }

  // 2. Sync the service catalogue (INR pricing, details) to the localisation.
  for (const srv of servicesData) {
    const exists = await db.queryOne<{ id: string }>('SELECT id FROM services WHERE id = $1', [srv.id]);
    if (!exists) continue;
    const specId = `spec-${srv.category.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
    await db.execute(
      `UPDATE services SET
         name = $1, speciality_id = $2, category = $3, short_description = $4,
         full_description = $5, duration_minutes = $6, price = $7, featured = $8,
         highlights_json = $9, icon_name = $10
       WHERE id = $11`,
      [
        srv.name,
        specId,
        srv.category,
        srv.shortDescription,
        srv.fullDescription,
        srv.durationMinutes,
        srv.price,
        srv.featured,
        JSON.stringify(srv.highlights),
        srv.iconName,
        srv.id,
      ],
    );
  }

  // 3. Refresh the published site content so the clinic details (address, phone,
  //    emergency line) and testimonials match the Srinagar localisation.
  const contentRow = await db.queryOne<{ content_json: string }>(
    "SELECT content_json FROM website_content WHERE key = 'site_content'",
  );
  if (contentRow) {
    const existing = JSON.parse(contentRow.content_json) as Record<string, unknown>;
    const merged = {
      ...existing,
      config: clinicConfig,
      faqs: faqsData,
      testimonials: DEFAULT_TESTIMONIALS,
      images: existing.images ?? DEFAULT_SITE_IMAGES,
      sectionVisibility: existing.sectionVisibility ?? DEFAULT_SECTION_VISIBILITY,
      navigation: existing.navigation ?? DEFAULT_NAVIGATION,
      footer: existing.footer ?? DEFAULT_FOOTER,
      pages: existing.pages ?? DEFAULT_PAGES,
      seo: existing.seo ?? DEFAULT_SEO,
    };
    await db.execute(
      "UPDATE website_content SET content_json = $1, published_at = $2, updated_by = $3 WHERE key = 'site_content'",
      [JSON.stringify(merged), new Date().toISOString(), 'system-localisation'],
    );
  } else {
    await db.execute(
      'INSERT INTO website_content (key, content_json, updated_by) VALUES ($1, $2, $3)',
      ['site_content', JSON.stringify(DEFAULT_SITE_CONTENT), 'system-localisation'],
    );
  }

  // 4. Record the marker so this one-time sync never runs (or reverts edits) again.
  await db.execute(
    'INSERT INTO website_content (key, content_json, updated_by) VALUES ($1, $2, $3)',
    [
      LOCALISATION_MARKER_KEY,
      JSON.stringify({ appliedAt: new Date().toISOString() }),
      'system-localisation',
    ],
  );
}

/**
 * Backfills normalised email/phone columns for patients created before the
 * returning-patient feature existed, so identity matching stays consistent.
 */
async function backfillPatientNormalization(): Promise<void> {
  const rows = await db.queryAll<{ id: string; email: string; phone: string }>(
    'SELECT id, email, phone FROM patients',
  );
  for (const row of rows) {
    try {
      await db.execute(
        'UPDATE patients SET email_normalized = $1, phone_normalized = $2 WHERE id = $3',
        [normalizeEmail(row.email), normalizePhone(row.phone), row.id],
      );
    } catch {
      // Ignore legacy rows that would collide with the unique identity indexes
    }
  }
}

export async function seedDatabase(): Promise<void> {
  // 0. Backfill normalised patient identities for records created before this feature
  await backfillPatientNormalization();

  // 1. Admin user (uses ADMIN_EMAIL / ADMIN_PASSWORD if set, otherwise seeds demo admin)
  const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase() || 'admin@carenest.demo';
  const adminPassword = process.env.ADMIN_PASSWORD?.trim() || 'CareNestAdmin!2026';

  const existingAdmin = await db.queryOne<{ id: string }>(
    'SELECT id FROM admin_users WHERE email = $1',
    [adminEmail],
  );
  if (!existingAdmin) {
    if (isProduction && !process.env.ADMIN_PASSWORD?.trim()) {
      throw new Error(
        'ADMIN_PASSWORD must be set in production; the demo administrator credentials are disabled.',
      );
    }
    const hash = await bcrypt.hash(adminPassword, 10);
    await db.execute(
      'INSERT INTO admin_users (id, name, email, password_hash, role) VALUES ($1, $2, $3, $4, $5)',
      ['adm-1', 'CareNest Administrator', adminEmail, hash, 'admin'],
    );
  }

  // 1b. Demo receptionist account (front-desk staff with restricted access)
  const receptionistEmail =
    process.env.RECEPTIONIST_EMAIL?.trim().toLowerCase() || 'reception@carenest.demo';
  const receptionistPassword = process.env.RECEPTIONIST_PASSWORD?.trim() || 'CareNestFront!2026';

  const existingReceptionist = await db.queryOne<{ id: string }>(
    'SELECT id FROM admin_users WHERE email = $1',
    [receptionistEmail],
  );
  if (!existingReceptionist) {
    if (isProduction && !process.env.RECEPTIONIST_PASSWORD?.trim()) {
      throw new Error(
        'RECEPTIONIST_PASSWORD must be set in production; the demo receptionist credentials are disabled.',
      );
    }
    const hash = await bcrypt.hash(receptionistPassword, 10);
    await db.execute(
      'INSERT INTO admin_users (id, name, email, password_hash, role, active) VALUES ($1, $2, $3, $4, $5, $6)',
      ['rec-1', 'CareNest Reception', receptionistEmail, hash, 'receptionist', true],
    );
  }

  // 2. Specialities & Services
  const specialityNames = Array.from(new Set(servicesData.map((s) => s.category)));
  for (const name of specialityNames) {
    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const id = `spec-${slug}`;
    const exists = await db.queryOne<{ id: string }>(
      'SELECT id FROM specialities WHERE id = $1',
      [id],
    );
    if (!exists) {
      await db.execute(
        'INSERT INTO specialities (id, name, slug, description) VALUES ($1, $2, $3, $4)',
        [id, name, slug, `${name} outpatient department`],
      );
    }
  }

  for (const srv of servicesData) {
    const specSlug = srv.category.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const specId = `spec-${specSlug}`;
    const exists = await db.queryOne<{ id: string }>(
      'SELECT id FROM services WHERE id = $1',
      [srv.id],
    );
    if (!exists) {
      await db.execute(
        `INSERT INTO services
          (id, slug, name, speciality_id, category, short_description, full_description, duration_minutes, price, featured, highlights_json, icon_name, active)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)`,
        [
          srv.id,
          srv.slug,
          srv.name,
          specId,
          srv.category,
          srv.shortDescription,
          srv.fullDescription,
          srv.durationMinutes,
          srv.price,
          srv.featured,
          JSON.stringify(srv.highlights),
          srv.iconName,
          true,
        ],
      );
    }
  }

  // 3. Doctors, doctor_services, and doctor_schedules
  for (const doc of doctorsData) {
    const specSlug = doc.specialty.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const specId = `spec-${specSlug}`;
    const exists = await db.queryOne<{ id: string; avatar_url: string | null }>(
      'SELECT id, avatar_url FROM doctors WHERE id = $1',
      [doc.id],
    );
    if (exists && !exists.avatar_url && doc.avatarUrl) {
      await db.execute('UPDATE doctors SET avatar_url = $1 WHERE id = $2', [
        doc.avatarUrl,
        doc.id,
      ]);
    }
    if (!exists) {
      await db.execute(
        `INSERT INTO doctors
          (id, slug, name, title, speciality_id, specialty, qualifications, experience_years, rating, review_count, consultation_fee, languages_json, education_json, certifications_json, short_bio, full_bio, avatar_url, avatar_bg, avatar_initials, avatar_gender, featured, accepting_new_patients, active)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, $22, $23)`,
        [
          doc.id,
          doc.slug,
          doc.name,
          doc.title,
          specId,
          doc.specialty,
          doc.qualifications,
          doc.experienceYears,
          doc.rating,
          doc.reviewCount,
          doc.consultationFee,
          JSON.stringify(doc.languages),
          JSON.stringify(doc.education),
          JSON.stringify(doc.certifications),
          doc.shortBio,
          doc.fullBio,
          doc.avatarUrl ?? null,
          doc.avatarTheme.bg,
          doc.avatarTheme.initials,
          doc.avatarTheme.gender,
          doc.featured,
          doc.acceptingNewPatients,
          true,
        ],
      );

      for (const serviceId of doc.serviceIds) {
        await db.execute(
          'INSERT INTO doctor_services (doctor_id, service_id) VALUES ($1, $2)',
          [doc.id, serviceId],
        );
      }

      for (const dayEntry of doc.availability) {
        for (const slot of dayEntry.slots) {
          const schedId = `sch-${doc.id}-${dayEntry.day}-${slot.time.replace(/[^a-zA-Z0-9]/g, '')}`;
          await db.execute(
            'INSERT INTO doctor_schedules (id, doctor_id, day_of_week, time_slot, available) VALUES ($1, $2, $3, $4, $5)',
            [schedId, doc.id, dayEntry.day, slot.time, slot.available],
          );
        }
      }
    }
  }

  // 4. Website content
  const existingContent = await db.queryOne<{ key: string }>(
    'SELECT key FROM website_content WHERE key = $1',
    ['site_content'],
  );
  if (!existingContent) {
    await db.execute(
      'INSERT INTO website_content (key, content_json, updated_by) VALUES ($1, $2, $3)',
      ['site_content', JSON.stringify(DEFAULT_SITE_CONTENT), 'system-seed'],
    );
  }

  // 5. Demo Patients & Demo Appointments (if empty)
  const existingAppt = await db.queryOne<{ id: string }>(
    'SELECT id FROM appointments LIMIT 1',
  );
  if (!existingAppt) {
    const today = new Date();
    const formatDate = (offsetDays: number) => {
      const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() + offsetDays);
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    };

    const demoPatients = [
      {
        id: 'pat-demo-1',
        fullName: 'Aariz Khan (Demo)',
        email: 'aariz.khan@demo.example',
        phone: '+91 90000 00001',
        dob: '1992-04-18',
        isNew: true,
      },
      {
        id: 'pat-demo-2',
        fullName: 'Zoya Bhat (Demo)',
        email: 'zoya.bhat@demo.example',
        phone: '+91 90000 00002',
        dob: '1987-11-03',
        isNew: false,
      },
      {
        id: 'pat-demo-3',
        fullName: 'Imran Shah (Demo)',
        email: 'imran.shah@demo.example',
        phone: '+91 90000 00003',
        dob: '1995-07-22',
        isNew: true,
      },
    ];

    for (const p of demoPatients) {
      await db.execute(
        'INSERT INTO patients (id, full_name, email, phone, date_of_birth, is_new_patient, email_normalized, phone_normalized) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)',
        [
          p.id,
          p.fullName,
          p.email,
          p.phone,
          p.dob,
          p.isNew,
          normalizeEmail(p.email),
          normalizePhone(p.phone),
        ],
      );
    }

    const demoAppointments = [
      {
        id: 'apt-demo-1',
        ref: 'CN-104201',
        doctorId: 'doc-marcus-chen',
        serviceId: 'srv-general-medicine',
        patientId: 'pat-demo-1',
        date: formatDate(1),
        slot: '09:00 AM',
        reason: 'Annual preventive checkup',
        status: 'Confirmed',
        fee: 600,
      },
      {
        id: 'apt-demo-2',
        ref: 'CN-104202',
        doctorId: 'doc-elena-rostova',
        serviceId: 'srv-cardiology',
        patientId: 'pat-demo-2',
        date: formatDate(2),
        slot: '11:00 AM',
        reason: 'Blood pressure follow-up',
        status: 'Confirmed',
        fee: 1200,
      },
      {
        id: 'apt-demo-3',
        ref: 'CN-104203',
        doctorId: 'doc-sophia-alvarez',
        serviceId: 'srv-dermatology',
        patientId: 'pat-demo-3',
        date: formatDate(-1),
        slot: '10:30 AM',
        reason: 'Routine skin screening',
        status: 'Completed',
        fee: 800,
      },
    ];

    for (const a of demoAppointments) {
      await db.execute(
        `INSERT INTO appointments
          (id, reference_id, doctor_id, service_id, patient_id, appointment_date, time_slot, visit_reason, status, consultation_fee)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
        [a.id, a.ref, a.doctorId, a.serviceId, a.patientId, a.date, a.slot, a.reason, a.status, a.fee],
      );
    }

    // Demo payment records (Razorpay-style ids) so the admin panel shows the
    // full Pending / Paid / Failed / Refunded lifecycle out of the box.
    const demoTxnDate = new Date().toISOString();
    const demoPayments = [
      {
        id: 'pay-demo-1',
        patientId: 'pat-demo-1',
        apptId: 'apt-demo-1',
        orderId: 'order_demo_cn104201',
        paymentId: 'pay_demo_cn104201',
        amount: 600,
        status: 'Paid',
        method: 'upi',
      },
      {
        id: 'pay-demo-2',
        patientId: 'pat-demo-2',
        apptId: 'apt-demo-2',
        orderId: 'order_demo_cn104202',
        paymentId: 'pay_demo_cn104202',
        amount: 1200,
        status: 'Paid',
        method: 'card',
      },
      {
        id: 'pay-demo-3',
        patientId: 'pat-demo-3',
        apptId: 'apt-demo-3',
        orderId: 'order_demo_cn104203',
        paymentId: 'pay_demo_cn104203',
        amount: 800,
        status: 'Refunded',
        method: 'netbanking',
      },
    ];

    for (const p of demoPayments) {
      await db.execute(
        "INSERT INTO payments (id, patient_id, appointment_id, razorpay_order_id, razorpay_payment_id, amount, currency, status, method, transaction_date, booking_json) VALUES ($1, $2, $3, $4, $5, $6, 'INR', $7, $8, $9, $10)",
        [
          p.id,
          p.patientId,
          p.apptId,
          p.orderId,
          p.paymentId,
          p.amount,
          p.status,
          p.method,
          demoTxnDate,
          JSON.stringify({ demo: true }),
        ],
      );
    }
  }

  // 6. One-time, non-destructive sync of legacy catalogue + clinic details to
  //    the current Srinagar localisation (never touches patient/appointment/
  //    payment/staff records).
  await reconcileLocalisation();
}

