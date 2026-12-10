import type { PublishedSiteContent } from '../data/siteContent';
import type { Doctor, Service } from '../types/clinic';

export type { PublishedSiteContent, SectionVisibilityConfig, SiteTestimonial } from '../data/siteContent';

const TOKEN_KEY = 'carenest_admin_token';

export type StaffRole = 'admin' | 'receptionist';

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: StaffRole;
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
  payment_status: PaymentStatus | null;
  payment_order_id: string | null;
  payment_id: string | null;
  payment_method: string | null;
  payment_currency: string | null;
  payment_amount: number | null;
  payment_transaction_date: string | null;
}

export type PaymentStatus = 'Pending' | 'Paid' | 'Failed' | 'Refunded';

export interface AdminPaymentDetail {
  id: string;
  orderId: string;
  paymentId: string | null;
  amount: number;
  currency: string;
  status: PaymentStatus;
  method: string | null;
  errorReason: string | null;
  transactionDate: string | null;
  createdAt: string | null;
  patientId: string;
  appointmentId: string | null;
}

export interface AdminAppointmentPayment {
  appointment: {
    id: string;
    reference_id: string;
    appointment_date: string;
    time_slot: string;
    status: string;
    consultation_fee: number;
    visit_reason: string;
    doctor_name: string;
    specialty: string;
    service_name: string | null;
    patient_name: string;
    patient_email: string;
    patient_phone: string;
  };
  payment: AdminPaymentDetail | null;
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

export interface ReceptionAppointment {
  id: string;
  reference_id: string;
  appointment_date: string;
  time_slot: string;
  status: string;
  booking_source: 'Online' | 'Walk-in';
  queue_status: string;
  consultation_fee: number;
  doctor_name: string;
  specialty: string;
  patient_name: string;
  patient_phone: string;
}

export interface ReceptionDashboardData {
  date: string;
  stats: {
    todayTotal: number;
    onlineToday: number;
    walkInToday: number;
    waiting: number;
    inConsultation: number;
    completedToday: number;
    cancelledToday: number;
    newPatientsToday: number;
    unreadNotifications: number;
  };
  todayAppointments: ReceptionAppointment[];
  upcoming: ReceptionAppointment[];
  followUps: ReceptionFollowUpGroups;
}

export interface ReceptionDoctor {
  id: string;
  name: string;
  specialty: string;
  consultationFee: number;
}

export interface ReceptionService {
  id: string;
  name: string;
  category: string;
  price: number;
  durationMinutes: number;
}

export interface ReceptionSlot {
  time: string;
  available: boolean;
}

export interface ReceptionPatientSummary {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  dateOfBirth: string;
  isNewPatient: boolean;
  appointmentCount: number;
  lastVisitDate: string | null;
}

export type PatientLookupResult =
  | { status: 'new' }
  | { status: 'conflict' }
  | {
      status: 'found';
      matchedVia: 'phone' | 'email' | 'both';
      patient: ReceptionPatientSummary;
    };

export interface ReceptionPatientAppointment {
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
}

export interface ReceptionPatientPayment {
  id: string;
  source: string;
  amount: number;
  currency: string;
  status: string;
  method: string | null;
  date: string;
}

export interface ReceptionContactChange {
  id: string;
  newEmail: string;
  newPhone: string;
  otpVerified: boolean;
  status: string;
  createdAt: string;
}

export interface ReceptionPatientDetail {
  patient: {
    id: string;
    fullName: string;
    email: string;
    phone: string;
    dateOfBirth: string;
    isNewPatient: boolean;
    createdAt: string | null;
  };
  summary: {
    totalVisits: number;
    completedVisits: number;
    lastVisitDate: string | null;
    totalPaid: number;
  };
  appointments: ReceptionPatientAppointment[];
  payments: ReceptionPatientPayment[];
  followUps: ReceptionFollowUp[];
  pendingContactChanges: ReceptionContactChange[];
}

export interface ReceptionNotification {
  id: string;
  type: string;
  appointmentId: string | null;
  followupId: string | null;
  patientName: string;
  doctorName: string;
  appointmentDate: string;
  timeSlot: string;
  referenceId: string;
  message: string;
  isRead: boolean;
  createdAt: string;
}

export interface ReceptionAppointmentRow {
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
  payment_status: string | null;
}

export interface WalkInResult {
  referenceId: string;
  appointmentId: string;
  patientId: string;
  isNewPatient: boolean;
  consultationFee: number;
  payment: { id: string; amount: number; method: string; status: string };
  followUp: ReceptionFollowUp | null;
}

export type FollowUpStatus = 'Pending' | 'Contacted' | 'Visit Scheduled' | 'Completed' | 'Cancelled';

export interface ReceptionFollowUp {
  id: string;
  patientId: string;
  patientName: string;
  patientPhone: string;
  previousVisitDate: string;
  nextVisitDate: string;
  notes: string;
  status: FollowUpStatus;
  appointmentId: string | null;
  createdByName: string;
  createdAt: string;
  updatedAt: string;
}

export interface ReceptionFollowUpGroups {
  date: string;
  counts: { today: number; upcoming: number; overdue: number };
  today: ReceptionFollowUp[];
  upcoming: ReceptionFollowUp[];
  overdue: ReceptionFollowUp[];
}

export interface ReceptionReceipt {
  appointment: {
    id: string;
    reference_id: string;
    appointment_date: string;
    time_slot: string;
    visit_reason: string;
    status: string;
    booking_source: string;
    consultation_fee: number;
    doctor_name: string;
    specialty: string;
    service_name: string | null;
    patient_name: string;
    patient_email: string;
    patient_phone: string;
  };
  payment: {
    source: string;
    id: string;
    amount: number;
    currency: string;
    status: string;
    method: string | null;
    orderId: string | null;
    paymentId: string | null;
    transactionDate: string | null;
    recordedBy: string;
  } | null;
}

export interface AdminStaff {
  id: string;
  name: string;
  email: string;
  role: StaffRole;
  active: boolean;
  createdAt: string;
  activityCount: number;
  lastActive: string | null;
}

export interface AdminStaffActivity {
  id: string;
  staffId: string | null;
  staffName: string;
  staffRole: string;
  action: string;
  entityType: string;
  entityId: string | null;
  detail: string;
  createdAt: string;
}

export interface AdminContactChange {
  id: string;
  patientId: string;
  patientName: string;
  currentEmail: string;
  currentPhone: string;
  newEmail: string;
  newPhone: string;
  otpVerified: boolean;
  status: string;
  requestedBy: string;
  createdAt: string;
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

  getReceptionDashboard(): Promise<ReceptionDashboardData> {
    return apiRequest('/api/reception/dashboard');
  },

  getAppointments(status = 'All', search = ''): Promise<{ appointments: AdminAppointmentRow[] }> {
    const params = new URLSearchParams();
    if (status && status !== 'All') params.set('status', status);
    if (search.trim()) params.set('search', search.trim());
    return apiRequest(`/api/admin/appointments?${params.toString()}`);
  },

  getAppointmentPayment(id: string): Promise<AdminAppointmentPayment> {
    return apiRequest(`/api/admin/appointments/${id}/payment`);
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

  // ----- Front desk (receptionist) -----
  getReceptionDoctors(): Promise<{ doctors: ReceptionDoctor[] }> {
    return apiRequest('/api/reception/doctors');
  },

  getReceptionServices(): Promise<{ services: ReceptionService[] }> {
    return apiRequest('/api/reception/services');
  },

  getReceptionSlots(
    doctorId: string,
    date: string,
    durationMinutes: number,
  ): Promise<{ doctorId: string; date: string; day: string; slots: ReceptionSlot[] }> {
    const params = new URLSearchParams({ doctorId, date, durationMinutes: String(durationMinutes) });
    return apiRequest(`/api/reception/slots?${params.toString()}`);
  },

  createWalkIn(payload: {
    doctorId: string;
    serviceId?: string;
    date: string;
    timeSlot: string;
    visitReason?: string;
    paymentMethod: string;
    paymentStatus: string;
    nextVisitDate?: string;
    followUpNotes?: string;
    followupId?: string;
    patient: {
      patientId?: string;
      fullName?: string;
      email?: string;
      phone?: string;
      dateOfBirth?: string;
    };
  }): Promise<WalkInResult> {
    return apiRequest('/api/reception/walk-ins', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  getReceptionFollowUps(): Promise<ReceptionFollowUpGroups> {
    return apiRequest('/api/reception/follow-ups');
  },

  createReceptionFollowUp(payload: {
    patientId: string;
    nextVisitDate: string;
    notes?: string;
  }): Promise<{ followUp: ReceptionFollowUp | null }> {
    return apiRequest('/api/reception/follow-ups', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  updateReceptionFollowUp(
    id: string,
    payload: { nextVisitDate?: string; notes?: string; status?: FollowUpStatus },
  ): Promise<{ followUp: ReceptionFollowUp | null }> {
    return apiRequest(`/api/reception/follow-ups/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  cancelReceptionFollowUp(id: string): Promise<{ id: string; status: string }> {
    return apiRequest(`/api/reception/follow-ups/${id}/cancel`, { method: 'POST' });
  },

  listReceptionPatients(search = ''): Promise<{ patients: ReceptionPatientSummary[] }> {
    const params = new URLSearchParams();
    if (search.trim()) params.set('search', search.trim());
    return apiRequest(`/api/reception/patients?${params.toString()}`);
  },

  lookupReceptionPatient(phone: string, email = ''): Promise<PatientLookupResult> {
    const params = new URLSearchParams();
    if (phone.trim()) params.set('phone', phone.trim());
    if (email.trim()) params.set('email', email.trim());
    return apiRequest(`/api/reception/patients/lookup?${params.toString()}`);
  },

  getReceptionPatient(id: string): Promise<ReceptionPatientDetail> {
    return apiRequest(`/api/reception/patients/${id}`);
  },

  requestContactChange(
    id: string,
    newEmail: string,
    newPhone: string,
  ): Promise<{ requestId: string; demoCode: string; expiresInSeconds: number }> {
    return apiRequest(`/api/reception/patients/${id}/contact-change`, {
      method: 'POST',
      body: JSON.stringify({ newEmail, newPhone }),
    });
  },

  verifyContactChange(
    id: string,
    requestId: string,
    code: string,
  ): Promise<{ verified: boolean; status: string; message: string }> {
    return apiRequest(`/api/reception/patients/${id}/contact-change/${requestId}/verify`, {
      method: 'POST',
      body: JSON.stringify({ code }),
    });
  },

  getReceptionNotifications(): Promise<{ unread: number; notifications: ReceptionNotification[] }> {
    return apiRequest('/api/reception/notifications');
  },

  markReceptionNotificationRead(id: string): Promise<{ id: string; isRead: boolean }> {
    return apiRequest(`/api/reception/notifications/${id}/read`, { method: 'POST' });
  },

  markAllReceptionNotificationsRead(): Promise<{ readAll: boolean }> {
    return apiRequest('/api/reception/notifications/read-all', { method: 'POST' });
  },

  getReceptionAppointments(filters: {
    status?: string;
    source?: string;
    queue?: string;
    date?: string;
    search?: string;
  }): Promise<{ appointments: ReceptionAppointmentRow[] }> {
    const params = new URLSearchParams();
    if (filters.status && filters.status !== 'All') params.set('status', filters.status);
    if (filters.source && filters.source !== 'All') params.set('source', filters.source);
    if (filters.queue && filters.queue !== 'All') params.set('queue', filters.queue);
    if (filters.date) params.set('date', filters.date);
    if (filters.search?.trim()) params.set('search', filters.search.trim());
    return apiRequest(`/api/reception/appointments?${params.toString()}`);
  },

  updateReceptionAppointmentStatus(
    id: string,
    status: 'Confirmed' | 'Completed' | 'Cancelled',
  ): Promise<{ id: string; status: string; queueStatus: string }> {
    return apiRequest(`/api/reception/appointments/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
  },

  updateReceptionAppointmentQueue(
    id: string,
    queueStatus: string,
  ): Promise<{ id: string; queueStatus: string }> {
    return apiRequest(`/api/reception/appointments/${id}/queue`, {
      method: 'PATCH',
      body: JSON.stringify({ queueStatus }),
    });
  },

  checkInReceptionAppointment(id: string): Promise<{ id: string; queueStatus: string }> {
    return apiRequest(`/api/reception/appointments/${id}/check-in`, { method: 'PATCH' });
  },

  rescheduleReceptionAppointment(
    id: string,
    date: string,
    timeSlot: string,
  ): Promise<{ id: string; date: string; timeSlot: string; status: string }> {
    return apiRequest(`/api/reception/appointments/${id}/reschedule`, {
      method: 'PATCH',
      body: JSON.stringify({ date, timeSlot }),
    });
  },

  getReceptionAppointmentPayment(id: string): Promise<ReceptionReceipt> {
    return apiRequest(`/api/reception/appointments/${id}/payment`);
  },

  // ----- Admin: staff management -----
  getStaff(): Promise<{ staff: AdminStaff[] }> {
    return apiRequest('/api/admin/staff');
  },

  createStaff(payload: {
    name: string;
    email: string;
    password: string;
    role: StaffRole;
  }): Promise<{ id: string; name: string; email: string; role: StaffRole; active: boolean }> {
    return apiRequest('/api/admin/staff', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  updateStaff(
    id: string,
    payload: { name?: string; active?: boolean; password?: string },
  ): Promise<{ id: string; updated: boolean }> {
    return apiRequest(`/api/admin/staff/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  getStaffActivity(): Promise<{ activity: AdminStaffActivity[] }> {
    return apiRequest('/api/admin/staff/activity');
  },

  getContactChanges(): Promise<{ requests: AdminContactChange[] }> {
    return apiRequest('/api/admin/contact-changes');
  },

  approveContactChange(id: string): Promise<{ approved: boolean }> {
    return apiRequest(`/api/admin/contact-changes/${id}/approve`, { method: 'POST' });
  },

  rejectContactChange(id: string): Promise<{ rejected: boolean }> {
    return apiRequest(`/api/admin/contact-changes/${id}/reject`, { method: 'POST' });
  },
};

