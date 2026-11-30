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
  Service,
  TimeSlot,
} from '../types/clinic';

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
