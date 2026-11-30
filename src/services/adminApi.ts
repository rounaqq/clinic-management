import type { ClinicConfig, Doctor, FAQItem, Service } from '../types/clinic';

const TOKEN_KEY = 'carenest_admin_token';

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: string;
}

export interface AdminDashboardData {
  stats: {
    totalAppointments: number;
    confirmedAppointments: number;
    activeDoctors: number;
    activeServices: number;
    totalPatients: number;
    newMessages: number;
    estimatedRevenue: number;
  };
  charts: {
    statusCounts: {
      Confirmed: number;
      Completed: number;
      Cancelled: number;
    };
    bySpeciality: Array<{ specialty: string; count: number }>;
  };
  recentAppointments: Array<{
    id: string;
    reference_id: string;
    appointment_date: string;
    time_slot: string;
    status: string;
    consultation_fee: number;
    doctor_name: string;
    specialty: string;
    patient_name: string;
  }>;
}

export interface AdminAppointmentRow {
  id: string;
  reference_id: string;
  doctor_id: string;
  service_id: string | null;
  patient_id: string;
  appointment_date: string;
  time_slot: string;
  visit_reason: string;
  status: 'Confirmed' | 'Completed' | 'Cancelled';
  consultation_fee: number;
  doctor_name: string;
  specialty: string;
  service_name: string | null;
  patient_name: string;
  patient_email: string;
  patient_phone: string;
  is_new_patient: boolean;
}

export interface AdminPatientRow {
  id: string;
  full_name: string;
  email: string;
  phone: string;
  date_of_birth: string;
  is_new_patient: boolean;
  appointment_count: number;
  last_visit_date: string | null;
}

export interface SiteTestimonial {
  id: string;
  patientName: string;
  patientContext: string;
  department: string;
  doctorName: string;
  rating: number;
  quote: string;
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
  config: ClinicConfig;
  faqs: FAQItem[];
  testimonials: SiteTestimonial[];
  images: {
    heroBackground: string;
    whyChoose3d: string;
    about3d: string;
    clinicInterior: string;
  };
  sectionVisibility?: SectionVisibilityConfig;
  footerNote: string;
}

export function getStoredAdminToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setStoredAdminToken(token: string | null): void {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

async function apiRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getStoredAdminToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> | undefined),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(path, { ...options, headers });
  const data = (await res.json().catch(() => ({}))) as { error?: string } & T;
  if (!res.ok) {
    if (res.status === 401) {
      setStoredAdminToken(null);
    }
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

export const adminApi = {
  async login(email: string, password: string): Promise<{ token: string; admin: AdminUser }> {
    const res = await apiRequest<{ token: string; admin: AdminUser }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    setStoredAdminToken(res.token);
    return res;
  },

  logout(): void {
    setStoredAdminToken(null);
  },

  getMe(): Promise<{ admin: AdminUser }> {
    return apiRequest('/api/auth/me');
  },

  changePassword(currentPassword: string, newPassword: string): Promise<{ message: string }> {
    return apiRequest('/api/auth/password', {
      method: 'PUT',
      body: JSON.stringify({ currentPassword, newPassword }),
    });
  },

  getDashboard(): Promise<AdminDashboardData> {
    return apiRequest('/api/admin/dashboard');
  },

  getAppointments(status = 'All', search = ''): Promise<{ appointments: AdminAppointmentRow[] }> {
    const params = new URLSearchParams();
    if (status && status !== 'All') params.set('status', status);
    if (search.trim()) params.set('search', search.trim());
    return apiRequest(`/api/admin/appointments?${params.toString()}`);
  },

  updateAppointmentStatus(
    id: string,
    status: 'Confirmed' | 'Completed' | 'Cancelled',
  ): Promise<{ id: string; status: string }> {
    return apiRequest(`/api/admin/appointments/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
  },

  rescheduleAppointment(
    id: string,
    date: string,
    timeSlot: string,
  ): Promise<{ id: string; date: string; timeSlot: string; status: string }> {
    return apiRequest(`/api/admin/appointments/${id}/reschedule`, {
      method: 'PATCH',
      body: JSON.stringify({ date, timeSlot }),
    });
  },

  getDoctors(): Promise<{ doctors: Array<Doctor & { active: boolean }> }> {
    return apiRequest('/api/admin/doctors');
  },

  createDoctor(payload: {
    name: string;
    title: string;
    specialty: string;
    qualifications: string;
    experienceYears: number;
    consultationFee: number;
    shortBio: string;
    serviceIds: string[];
    featured: boolean;
  }): Promise<{ id: string; slug: string }> {
    return apiRequest('/api/admin/doctors', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  updateDoctor(
    id: string,
    payload: {
      name: string;
      title: string;
      qualifications: string;
      experienceYears: number;
      consultationFee: number;
      shortBio: string;
      fullBio: string;
      featured: boolean;
      acceptingNewPatients: boolean;
      active: boolean;
      serviceIds: string[];
    },
  ): Promise<{ updated: boolean }> {
    return apiRequest(`/api/admin/doctors/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  deleteDoctor(id: string): Promise<{ deleted?: boolean; archived?: boolean; message?: string }> {
    return apiRequest(`/api/admin/doctors/${id}`, { method: 'DELETE' });
  },

  getPatients(search = ''): Promise<{ patients: AdminPatientRow[] }> {
    const params = new URLSearchParams();
    if (search.trim()) params.set('search', search.trim());
    return apiRequest(`/api/admin/patients?${params.toString()}`);
  },

  getServices(): Promise<{
    services: Service[];
    specialities: Array<{ id: string; name: string; slug: string }>;
  }> {
    return apiRequest('/api/admin/services');
  },

  createService(payload: {
    name: string;
    category: string;
    shortDescription: string;
    fullDescription: string;
    durationMinutes: number;
    price: number;
    iconName: string;
  }): Promise<{ id: string; slug: string }> {
    return apiRequest('/api/admin/services', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  updateService(
    id: string,
    payload: {
      name: string;
      shortDescription: string;
      fullDescription: string;
      durationMinutes: number;
      price: number;
      iconName: string;
      highlights: string[];
    },
  ): Promise<{ updated: boolean }> {
    return apiRequest(`/api/admin/services/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  deleteService(id: string): Promise<{ deleted: boolean }> {
    return apiRequest(`/api/admin/services/${id}`, { method: 'DELETE' });
  },

  getDoctorSchedule(
    doctorId: string,
  ): Promise<{ slots: Array<{ id: string; day: string; time: string; available: boolean }> }> {
    return apiRequest(`/api/admin/schedules/${doctorId}`);
  },

  updateDoctorSchedule(
    doctorId: string,
    slots: Array<{ day: string; time: string; available: boolean }>,
  ): Promise<{ updated: boolean; count: number }> {
    return apiRequest(`/api/admin/schedules/${doctorId}`, {
      method: 'PUT',
      body: JSON.stringify({ slots }),
    });
  },

  getContent(): Promise<{
    content: PublishedSiteContent;
    publishedAt: string;
    updatedBy: string | null;
  }> {
    return apiRequest('/api/admin/content');
  },

  publishContent(content: PublishedSiteContent): Promise<{ published: boolean; publishedAt: string }> {
    return apiRequest('/api/admin/content', {
      method: 'PUT',
      body: JSON.stringify({ content }),
    });
  },
};

