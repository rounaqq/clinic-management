/**
 * Core domain types for CareNest Clinic Management System.
 * Structured to map directly to future backend APIs and admin CMS configuration.
 */

export interface ClinicHours {
  days: string;
  hours: string;
}

export interface ClinicStat {
  label: string;
  value: string;
  detail: string;
}

export interface FAQItem {
  id: string;
  question: string;
  answer: string;
}

export interface ClinicConfig {
  name: string;
  shortName: string;
  tagline: string;
  demoNotice: string;
  description: string;
  phone: string;
  emergencyPhone: string;
  email: string;
  address: {
    street: string;
    city: string;
    state: string;
    zip: string;
  };
  hours: ClinicHours[];
  stats: ClinicStat[];
  accreditations: string[];
  hero: {
    eyebrow: string;
    headline: string;
    headlineLead: string;
    headlineHighlight: string;
    headlineTail: string;
    subheadline: string;
    primaryCta: string;
    secondaryCta: string;
    trustIndicators: Array<{
      title: string;
      subtitle: string;
      icon: 'CalendarCheck' | 'HeartHandshake' | 'ShieldCheck' | 'Clock' | 'Microscope';
    }>;
  };
  bookingChecklist: {
    title: string;
    items: string[];
  };
  whyChooseUs: Array<{
    title: string;
    description: string;
    icon: 'HeartHandshake' | 'Microscope' | 'ShieldCheck' | 'Clock';
  }>;
  bookingSteps: Array<{
    step: string;
    title: string;
    description: string;
  }>;
  about: {
    mission: string;
    vision: string;
    story: string[];
    values: Array<{
      title: string;
      description: string;
      icon: 'HeartHandshake' | 'Microscope' | 'ShieldCheck' | 'Clock';
    }>;
  };
}

export type ServiceCategory =
  | 'General Medicine'
  | 'Dermatology'
  | 'Cardiology'
  | 'Orthopaedics'
  | 'Physiotherapy'
  | 'Dentistry';

export interface Service {
  id: string;
  slug: string;
  name: string;
  category: ServiceCategory;
  shortDescription: string;
  fullDescription: string;
  durationMinutes: number;
  price: number;
  featured: boolean;
  highlights: string[];
  iconName:
    | 'Stethoscope'
    | 'Sparkles'
    | 'HeartPulse'
    | 'Bone'
    | 'Activity'
    | 'Smile';
}

export interface WeeklyAvailability {
  day: string; // Mon, Tue, Wed, Thu, Fri, Sat
  slots: Array<{
    time: string;
    available: boolean;
  }>;
}

export interface Doctor {
  id: string;
  slug: string;
  name: string;
  title: string;
  specialty: ServiceCategory;
  qualifications: string;
  experienceYears: number;
  rating: number;
  reviewCount: number;
  consultationFee: number;
  languages: string[];
  education: string[];
  certifications: string[];
  shortBio: string;
  fullBio: string;
  serviceIds: string[];
  availability: WeeklyAvailability[];
  avatarUrl?: string;
  avatarTheme: {
    bg: string;
    initials: string;
    gender: 'female' | 'male';
  };
  featured: boolean;
  acceptingNewPatients: boolean;
}

export interface Testimonial {
  id: string;
  patientName: string;
  patientContext: string;
  department: ServiceCategory;
  doctorName: string;
  rating: number;
  date: string;
  quote: string;
  verified: boolean;
}

export interface TimeSlot {
  time: string;
  available: boolean;
}

export interface PatientDetails {
  fullName: string;
  email: string;
  phone: string;
  dateOfBirth: string;
  visitReason: string;
  isNewPatient: boolean;
}

export interface AppointmentRequest {
  doctorId: string;
  serviceId?: string;
  date: string; // YYYY-MM-DD
  timeSlot: string;
  patient: PatientDetails;
  /** Persistent patient session token (present for verified returning patients). */
  patientToken?: string;
}

export interface PatientAccount {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  dateOfBirth: string;
  isNewPatient: boolean;
}

export type PatientLookupStatus = 'new' | 'found' | 'conflict';

export interface PatientLookupResult {
  status: PatientLookupStatus;
  matchedVia?: 'email' | 'phone' | 'both';
}

export type PaymentStatus = 'Pending' | 'Paid' | 'Failed' | 'Refunded';

export interface PaymentSummary {
  orderId: string;
  paymentId: string | null;
  amount: number;
  currency: string;
  status: PaymentStatus;
  method: string | null;
  transactionDate: string | null;
  errorReason: string | null;
}

export interface PaymentOrder {
  orderId: string;
  amount: number;
  amountPaise: number;
  currency: string;
  keyId: string | null;
  simulated: boolean;
  reservationExpiresAt: string;
  doctorName: string;
  patientName: string;
}

export interface AppointmentConfirmation {
  referenceId: string;
  status: string;
  createdAt: string;
  doctor: Doctor;
  service?: Service;
  date: string;
  timeSlot: string;
  patient: PatientDetails;
  payment?: PaymentSummary;
}

export interface ContactMessage {
  name: string;
  email: string;
  phone?: string;
  subject: string;
  message: string;
}
