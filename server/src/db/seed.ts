import bcrypt from 'bcryptjs';
import { clinicConfig } from '../../../src/data/clinicConfig.js';
import { doctorsData } from '../../../src/data/doctors.js';
import { faqsData } from '../../../src/data/faqs.js';
import { servicesData } from '../../../src/data/services.js';
import { db } from './database.js';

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
}

const DEFAULT_TESTIMONIALS: SiteTestimonial[] = [
  {
    id: 'test-1',
    patientName: 'Claire Henderson',
    patientContext: 'Annual Preventive Care (Demo)',
    department: 'General Medicine',
    doctorName: 'Dr. Marcus Chen',
    rating: 5,
    quote:
      'Booking online took less than two minutes, and Dr. Chen walked through every lab marker with remarkable clarity.',
  },
  {
    id: 'test-2',
    patientName: 'Rajesh Kulkarni',
    patientContext: 'Preventive Cardiology (Demo)',
    department: 'Cardiology',
    doctorName: 'Dr. Elena Rostova',
    rating: 5,
    quote:
      'Calm clinic atmosphere, zero waiting room chaos, and a clear preventive heart health plan.',
  },
  {
    id: 'test-3',
    patientName: 'Daniela Morales',
    patientContext: 'Skin Screening (Demo)',
    department: 'Dermatology',
    doctorName: 'Dr. Sophia Alvarez',
    rating: 5,
    quote:
      'Transparent consultation fees upfront and unhurried answers to every question.',
  },
];

const DEFAULT_SITE_CONTENT: PublishedSiteContent = {
  config: clinicConfig,
  faqs: faqsData,
  testimonials: DEFAULT_TESTIMONIALS,
  images: {
    heroBackground: '/images/hero-carenest-bg.jpg',
    whyChoose3d: '/images/why-choose-dark-3d.jpg',
    about3d: '/images/hero-clinic-suite.jpg',
    clinicInterior: '/images/contact-clinic-navy.jpg',
  },
  sectionVisibility: {
    specialities: true,
    statsStrip: true,
    whyChooseUs: true,
    featuredDoctors: true,
    howItWorks: true,
    faqs: true,
    ctaBanner: true,
  },
  footerNote: 'Phase 2 Integrated Clinic Website & Management Portal (Demo Data).',
};

export async function seedDatabase(): Promise<void> {
  // 1. Admin user (uses ADMIN_EMAIL / ADMIN_PASSWORD if set, otherwise seeds demo admin)
  const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase() || 'admin@carenest.demo';
  const adminPassword = process.env.ADMIN_PASSWORD?.trim() || 'CareNestAdmin!2026';

  const existingAdmin = await db.queryOne<{ id: string }>(
    'SELECT id FROM admin_users WHERE email = $1',
    [adminEmail],
  );
  if (!existingAdmin) {
    const hash = await bcrypt.hash(adminPassword, 10);
    await db.execute(
      'INSERT INTO admin_users (id, name, email, password_hash, role) VALUES ($1, $2, $3, $4, $5)',
      ['adm-1', 'CareNest Administrator', adminEmail, hash, 'admin'],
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
        fullName: 'Jordan Taylor (Demo)',
        email: 'jordan.taylor@demo.example',
        phone: '(555) 201-4410',
        dob: '1992-04-18',
        isNew: true,
      },
      {
        id: 'pat-demo-2',
        fullName: 'Maya Lin (Demo)',
        email: 'maya.lin@demo.example',
        phone: '(555) 201-4422',
        dob: '1987-11-03',
        isNew: false,
      },
      {
        id: 'pat-demo-3',
        fullName: 'Ethan Brooks (Demo)',
        email: 'ethan.brooks@demo.example',
        phone: '(555) 201-4499',
        dob: '1995-07-22',
        isNew: true,
      },
    ];

    for (const p of demoPatients) {
      await db.execute(
        'INSERT INTO patients (id, full_name, email, phone, date_of_birth, is_new_patient) VALUES ($1, $2, $3, $4, $5, $6)',
        [p.id, p.fullName, p.email, p.phone, p.dob, p.isNew],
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
        fee: 120,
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
        fee: 200,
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
        fee: 150,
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
  }
}

