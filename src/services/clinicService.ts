import { clinicConfig } from '../data/clinicConfig';
import { doctorsData } from '../data/doctors';
import { faqsData } from '../data/faqs';
import { servicesData } from '../data/services';
import type {
  AppointmentConfirmation,
  AppointmentRequest,
  ClinicConfig,
  ContactMessage,
  Doctor,
  FAQItem,
  PatientAccount,
  PatientLookupResult,
  PaymentOrder,
  PaymentSummary,
  Service,
  TimeSlot,
} from '../types/clinic';

const PATIENT_TOKEN_KEY = 'carenest_patient_token';

const RAZORPAY_CHECKOUT_URL = 'https://checkout.razorpay.com/v1/checkout.js';

/** Razorpay Checkout global injected by the checkout.js script. */
export interface RazorpayCheckoutInstance {
  open(): void;
  on(event: string, handler: (response: unknown) => void): void;
}

export interface RazorpayCheckoutOptions {
  key: string;
  amount: number;
  currency: string;
  name: string;
  description?: string;
  order_id: string;
  prefill?: { name?: string; email?: string; contact?: string };
  notes?: Record<string, string>;
  theme?: { color?: string };
  handler: (response: {
    razorpay_payment_id: string;
    razorpay_order_id: string;
    razorpay_signature: string;
  }) => void;
  modal?: { ondismiss?: () => void };
}

interface RazorpayCheckoutConstructor {
  new (options: RazorpayCheckoutOptions): RazorpayCheckoutInstance;
}

declare global {
  interface Window {
    Razorpay?: RazorpayCheckoutConstructor;
  }
}

/**
 * Loads the Razorpay Checkout script on demand. Returns the global constructor
 * once available, or null if the script could not be loaded (e.g. offline).
 */
export function loadRazorpayCheckout(): Promise<RazorpayCheckoutConstructor | null> {
  return new Promise((resolve) => {
    if (typeof window === 'undefined') {
      resolve(null);
      return;
    }
    if (window.Razorpay) {
      resolve(window.Razorpay);
      return;
    }
    const existing = document.querySelector<HTMLScriptElement>(
      `script[src="${RAZORPAY_CHECKOUT_URL}"]`,
    );
    const onReady = () => resolve(window.Razorpay ?? null);
    if (existing) {
      existing.addEventListener('load', onReady, { once: true });
      existing.addEventListener('error', () => resolve(null), { once: true });
      return;
    }
    const script = document.createElement('script');
    script.src = RAZORPAY_CHECKOUT_URL;
    script.async = true;
    script.onload = onReady;
    script.onerror = () => resolve(null);
    document.body.appendChild(script);
  });
}

export interface PaymentVerifyResult {
  verified: boolean;
  appointmentCreated: boolean;
  confirmation: AppointmentConfirmation | null;
  payment: PaymentSummary;
  message?: string;
}

/**
 * Persistent patient session token store. The token itself is only a
 * key — patient data always comes from the database, so recognition works
 * across devices once the patient verifies on that device.
 */
export function getStoredPatientToken(): string | null {
  try {
    return localStorage.getItem(PATIENT_TOKEN_KEY);
  } catch {
    return null;
  }
}

function setStoredPatientToken(token: string | null): void {
  try {
    if (token) localStorage.setItem(PATIENT_TOKEN_KEY, token);
    else localStorage.removeItem(PATIENT_TOKEN_KEY);
  } catch {
    // Ignore storage failures (e.g. private browsing)
  }
}

/**
 * CareNest public API service layer.
 * Connects public pages & booking flow to the Express + SQL/PostgreSQL backend.
 */
export const clinicService = {
  getClinicConfig(): ClinicConfig {
    return clinicConfig;
  },

  getDoctors(): Doctor[] {
    return doctorsData;
  },

  getFeaturedDoctors(): Doctor[] {
    return doctorsData.filter((doc) => doc.featured);
  },

  getDoctorBySlug(slug: string): Doctor | undefined {
    return doctorsData.find((doc) => doc.slug === slug);
  },

  getDoctorById(id: string): Doctor | undefined {
    return doctorsData.find((doc) => doc.id === id);
  },

  getServices(): Service[] {
    return servicesData;
  },

  getServicesForDoctor(doctor: Doctor, allServices: Service[] = servicesData): Service[] {
    return allServices.filter((service) => doctor.serviceIds.includes(service.id));
  },

  getServiceForDoctor(doctor: Doctor, allServices: Service[] = servicesData): Service | undefined {
    return this.getServicesForDoctor(doctor, allServices)[0];
  },

  getFAQs(): FAQItem[] {
    return faqsData;
  },

  /**
   * Local fallback slot helper if API is offline.
   */
  getAvailableSlotsForDate(doctorId: string, dateStr: string, allDoctors: Doctor[] = doctorsData): TimeSlot[] {
    const doctor = allDoctors.find((d) => d.id === doctorId);
    if (!doctor || !dateStr) return [];

    const parsed = new Date(`${dateStr}T12:00:00`);
    const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const dayKey = dayNames[parsed.getDay()];

    const daySchedule = doctor.availability.find((entry) => entry.day === dayKey);
    if (!daySchedule) return [];

    return daySchedule.slots.map((slot) => ({
      time: slot.time,
      available: slot.available,
    }));
  },

  /**
   * Fetches live available slots from the backend (reflects admin schedule edits & existing bookings).
   */
  async fetchAvailableSlotsForDate(
    doctorId: string,
    dateStr: string,
    durationMinutes = 30,
  ): Promise<TimeSlot[]> {
    if (!doctorId || !dateStr) return [];
    const params = new URLSearchParams({
      doctorId,
      date: dateStr,
      durationMinutes: String(durationMinutes),
    });
    const res = await fetch(`/api/public/slots?${params.toString()}`);
    if (!res.ok) {
      const errData = (await res.json().catch(() => ({}))) as { error?: string };
      throw new Error(errData.error || 'Failed to load available slots.');
    }
    const data = (await res.json()) as { slots: TimeSlot[] };
    return data.slots;
  },

  /**
   * Submits an appointment booking to the backend API and persists it to the database.
   */
  async createSimulatedBooking(
    request: AppointmentRequest,
  ): Promise<AppointmentConfirmation> {
    const res = await fetch('/api/public/appointments', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(request),
    });
    const data = (await res.json().catch(() => ({}))) as {
      error?: string;
      confirmation?: AppointmentConfirmation;
    };
    if (!res.ok || !data.confirmation) {
      throw new Error(data.error || 'Unable to confirm appointment.');
    }
    return data.confirmation;
  },

  /**
   * Creates a Razorpay order on the backend and temporarily reserves the slot.
   * The consultation fee is always calculated server-side from the doctor record.
   */
  async createPaymentOrder(request: AppointmentRequest): Promise<PaymentOrder> {
    const res = await fetch('/api/public/payments/order', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(request),
    });
    const data = (await res.json().catch(() => ({}))) as PaymentOrder & { error?: string; code?: string };
    if (!res.ok || !data.orderId) {
      const error = new Error(data.error || 'Unable to start the payment.') as Error & { code?: string };
      if (data.code) error.code = data.code;
      throw error;
    }
    return data;
  },

  /**
   * Verifies the payment on the backend and confirms the appointment.
   * In simulated mode the `simulated` flag is required by the server.
   */
  async verifyPayment(payload: {
    orderId: string;
    razorpayPaymentId?: string;
    razorpaySignature?: string;
    simulated?: boolean;
  }): Promise<PaymentVerifyResult> {
    const res = await fetch('/api/public/payments/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = (await res.json().catch(() => ({}))) as PaymentVerifyResult & { error?: string };
    if (!res.ok) {
      throw new Error(data.error || 'Payment verification failed.');
    }
    return data;
  },

  /**
   * Cancels / abandons an unpaid order so the slot hold is released, allowing retries.
   */
  async cancelPaymentOrder(orderId: string, reason?: string): Promise<void> {
    await fetch('/api/public/payments/cancel', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ orderId, reason }),
    }).catch(() => undefined);
  },

  /**
   * Reports whether an email/phone maps to an existing patient (no PII returned).
   */
  async lookupPatient(contact: { email?: string; phone?: string }): Promise<PatientLookupResult> {
    const res = await fetch('/api/public/patients/lookup', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(contact),
    });
    const data = (await res.json().catch(() => ({}))) as PatientLookupResult & { error?: string };
    if (!res.ok) {
      throw new Error(data.error || 'Unable to check patient records.');
    }
    return { status: data.status, matchedVia: data.matchedVia };
  },

  /**
   * Requests an OTP challenge for a recognised patient. The demo code is
   * returned so it can be displayed on screen (no email/SMS provider configured).
   */
  async requestPatientOtp(contact: {
    email?: string;
    phone?: string;
  }): Promise<{ demoCode: string; expiresInSeconds: number }> {
    const res = await fetch('/api/public/patients/otp/request', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(contact),
    });
    const data = (await res.json().catch(() => ({}))) as {
      demoCode?: string;
      expiresInSeconds?: number;
      error?: string;
    };
    if (!res.ok || !data.demoCode) {
      throw new Error(data.error || 'Unable to send a verification code.');
    }
    return { demoCode: data.demoCode, expiresInSeconds: data.expiresInSeconds ?? 600 };
  },

  /**
   * Verifies an OTP, persists the session token, and returns the saved details.
   */
  async verifyPatientOtp(payload: {
    email?: string;
    phone?: string;
    code: string;
  }): Promise<{ token: string; patient: PatientAccount }> {
    const res = await fetch('/api/public/patients/otp/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = (await res.json().catch(() => ({}))) as {
      token?: string;
      patient?: PatientAccount;
      error?: string;
    };
    if (!res.ok || !data.token || !data.patient) {
      throw new Error(data.error || 'Verification failed.');
    }
    setStoredPatientToken(data.token);
    return { token: data.token, patient: data.patient };
  },

  /**
   * Restores a persistent patient session from the database.
   */
  async getPatientAccount(token: string): Promise<PatientAccount> {
    const res = await fetch('/api/public/patients/me', {
      headers: { Authorization: `Bearer ${token}` },
    });
    const data = (await res.json().catch(() => ({}))) as {
      patient?: PatientAccount;
      error?: string;
    };
    if (!res.ok || !data.patient) {
      throw new Error(data.error || 'Unable to restore patient session.');
    }
    return data.patient;
  },

  /**
   * Updates a verified returning patient's saved details.
   */
  async updatePatientAccount(
    token: string,
    details: { fullName: string; email: string; phone: string; dateOfBirth: string },
  ): Promise<PatientAccount> {
    const res = await fetch('/api/public/patients/me', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify(details),
    });
    const data = (await res.json().catch(() => ({}))) as {
      patient?: PatientAccount;
      error?: string;
    };
    if (!res.ok || !data.patient) {
      throw new Error(data.error || 'Unable to update patient details.');
    }
    return data.patient;
  },

  getStoredPatientToken,

  clearPatientSession(): void {
    setStoredPatientToken(null);
  },

  async submitContactMessage(message: ContactMessage): Promise<{ ticketId: string }> {
    const res = await fetch('/api/public/contact', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(message),
    });
    const data = (await res.json().catch(() => ({}))) as {
      error?: string;
      ticketId?: string;
    };
    if (!res.ok || !data.ticketId) {
      throw new Error(data.error || 'Unable to submit contact message.');
    }
    return { ticketId: data.ticketId };
  },
};
