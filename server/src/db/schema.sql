-- CareNest Clinic Management System — PostgreSQL Schema

CREATE TABLE IF NOT EXISTS specialities (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  slug TEXT NOT NULL UNIQUE,
  description TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS services (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  speciality_id TEXT NOT NULL REFERENCES specialities(id) ON DELETE RESTRICT,
  category TEXT NOT NULL,
  short_description TEXT NOT NULL,
  full_description TEXT NOT NULL,
  duration_minutes INTEGER NOT NULL CHECK (duration_minutes > 0),
  price NUMERIC(10, 2) NOT NULL CHECK (price >= 0),
  featured BOOLEAN NOT NULL DEFAULT TRUE,
  highlights_json TEXT NOT NULL DEFAULT '[]',
  icon_name TEXT NOT NULL DEFAULT 'Stethoscope',
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS doctors (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  title TEXT NOT NULL,
  speciality_id TEXT NOT NULL REFERENCES specialities(id) ON DELETE RESTRICT,
  specialty TEXT NOT NULL,
  qualifications TEXT NOT NULL,
  experience_years INTEGER NOT NULL CHECK (experience_years >= 0),
  rating NUMERIC(3, 2) NOT NULL DEFAULT 4.9,
  review_count INTEGER NOT NULL DEFAULT 0,
  consultation_fee NUMERIC(10, 2) NOT NULL CHECK (consultation_fee >= 0),
  languages_json TEXT NOT NULL DEFAULT '["English"]',
  education_json TEXT NOT NULL DEFAULT '[]',
  certifications_json TEXT NOT NULL DEFAULT '[]',
  short_bio TEXT NOT NULL,
  full_bio TEXT NOT NULL,
  avatar_url TEXT,
  avatar_bg TEXT NOT NULL DEFAULT 'from-[#0f2942] to-[#134e4a]',
  avatar_initials TEXT NOT NULL,
  avatar_gender TEXT NOT NULL DEFAULT 'female',
  featured BOOLEAN NOT NULL DEFAULT FALSE,
  accepting_new_patients BOOLEAN NOT NULL DEFAULT TRUE,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS doctor_services (
  doctor_id TEXT NOT NULL REFERENCES doctors(id) ON DELETE CASCADE,
  service_id TEXT NOT NULL REFERENCES services(id) ON DELETE CASCADE,
  PRIMARY KEY (doctor_id, service_id)
);

CREATE TABLE IF NOT EXISTS doctor_schedules (
  id TEXT PRIMARY KEY,
  doctor_id TEXT NOT NULL REFERENCES doctors(id) ON DELETE CASCADE,
  day_of_week TEXT NOT NULL, -- Mon, Tue, Wed, Thu, Fri, Sat, Sun
  time_slot TEXT NOT NULL,
  available BOOLEAN NOT NULL DEFAULT TRUE,
  UNIQUE (doctor_id, day_of_week, time_slot)
);

CREATE TABLE IF NOT EXISTS patients (
  id TEXT PRIMARY KEY,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT NOT NULL,
  date_of_birth TEXT NOT NULL,
  is_new_patient BOOLEAN NOT NULL DEFAULT TRUE,
  email_normalized TEXT NOT NULL DEFAULT '',
  phone_normalized TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Normalised identity columns are unique so duplicate patient records cannot be created
CREATE UNIQUE INDEX IF NOT EXISTS idx_patients_email_norm
  ON patients (email_normalized) WHERE email_normalized <> '';
CREATE UNIQUE INDEX IF NOT EXISTS idx_patients_phone_norm
  ON patients (phone_normalized) WHERE phone_normalized <> '';

-- Single-use OTP challenges for returning-patient identity verification
CREATE TABLE IF NOT EXISTS patient_verifications (
  id TEXT PRIMARY KEY,
  patient_id TEXT NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  code_hash TEXT NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0,
  consumed BOOLEAN NOT NULL DEFAULT FALSE,
  expires_at TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Receptionist-recorded follow-ups / visit reminders stored against the
-- existing patient id. A follow-up is a reminder only: it never reserves an
-- appointment slot and never charges the patient.
CREATE TABLE IF NOT EXISTS patient_followups (
  id TEXT PRIMARY KEY,
  patient_id TEXT NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  previous_visit_date TEXT NOT NULL DEFAULT '', -- YYYY-MM-DD of the visit being followed up
  next_visit_date TEXT NOT NULL,                -- YYYY-MM-DD
  notes TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'Pending' CHECK (status IN ('Pending', 'Contacted', 'Visit Scheduled', 'Completed', 'Cancelled')),
  appointment_id TEXT,
  created_by TEXT,
  created_by_name TEXT NOT NULL DEFAULT '',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_patient_followups_next ON patient_followups (next_visit_date, status);
CREATE INDEX IF NOT EXISTS idx_patient_followups_patient ON patient_followups (patient_id, created_at);

CREATE TABLE IF NOT EXISTS appointments (
  id TEXT PRIMARY KEY,
  reference_id TEXT NOT NULL UNIQUE,
  doctor_id TEXT NOT NULL REFERENCES doctors(id) ON DELETE RESTRICT,
  service_id TEXT REFERENCES services(id) ON DELETE SET NULL,
  patient_id TEXT NOT NULL REFERENCES patients(id) ON DELETE RESTRICT,
  appointment_date TEXT NOT NULL, -- YYYY-MM-DD
  time_slot TEXT NOT NULL,
  visit_reason TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'Confirmed' CHECK (status IN ('Confirmed', 'Completed', 'Cancelled')),
  duration_minutes INTEGER NOT NULL DEFAULT 30,
  consultation_fee NUMERIC(10, 2) NOT NULL DEFAULT 0,
  booking_source TEXT NOT NULL DEFAULT 'Online' CHECK (booking_source IN ('Online', 'Walk-in')),
  queue_status TEXT NOT NULL DEFAULT 'Not-arrived' CHECK (queue_status IN ('Not-arrived', 'Waiting', 'In-consultation', 'Done')),
  created_by_staff TEXT,
  checked_in_at TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Prevent duplicate / overlapping active bookings for the same doctor, date, and slot
CREATE UNIQUE INDEX IF NOT EXISTS idx_appointments_unique_active_slot
  ON appointments (doctor_id, appointment_date, time_slot)
  WHERE status <> 'Cancelled';

CREATE TABLE IF NOT EXISTS admin_users (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'admin', -- 'admin' | 'receptionist'
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS website_content (
  key TEXT PRIMARY KEY,
  content_json TEXT NOT NULL,
  published_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_by TEXT
);

CREATE TABLE IF NOT EXISTS contact_messages (
  id TEXT PRIMARY KEY,
  ticket_id TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT,
  subject TEXT NOT NULL,
  message TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'New' CHECK (status IN ('New', 'Reviewed', 'Resolved')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Temporary holds on a doctor's slot while a Razorpay payment is in progress
CREATE TABLE IF NOT EXISTS slot_reservations (
  id TEXT PRIMARY KEY,
  doctor_id TEXT NOT NULL,
  appointment_date TEXT NOT NULL, -- YYYY-MM-DD
  time_slot TEXT NOT NULL,
  patient_id TEXT,
  order_id TEXT,
  status TEXT NOT NULL DEFAULT 'Active' CHECK (status IN ('Active', 'Consumed', 'Expired', 'Released')),
  expires_at TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Only one active reservation per doctor/date/slot at any time
CREATE UNIQUE INDEX IF NOT EXISTS idx_slot_reservations_active
  ON slot_reservations (doctor_id, appointment_date, time_slot)
  WHERE status = 'Active';

-- Payment records (Razorpay). No card data is ever stored here.
CREATE TABLE IF NOT EXISTS payments (
  id TEXT PRIMARY KEY,
  patient_id TEXT NOT NULL REFERENCES patients(id) ON DELETE RESTRICT,
  appointment_id TEXT REFERENCES appointments(id) ON DELETE SET NULL,
  razorpay_order_id TEXT NOT NULL UNIQUE,
  razorpay_payment_id TEXT,
  amount NUMERIC(10, 2) NOT NULL CHECK (amount >= 0),
  currency TEXT NOT NULL DEFAULT 'INR',
  status TEXT NOT NULL DEFAULT 'Pending' CHECK (status IN ('Pending', 'Paid', 'Failed', 'Refunded')),
  method TEXT,
  error_reason TEXT,
  transaction_date TEXT,
  booking_json TEXT NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Prevent the same Razorpay payment from being recorded against two orders
CREATE UNIQUE INDEX IF NOT EXISTS idx_payments_razorpay_payment_id
  ON payments (razorpay_payment_id)
  WHERE razorpay_payment_id IS NOT NULL AND razorpay_payment_id <> '';

-- Online-booking notifications surfaced to the receptionist portal.
-- dedupe_key makes notification creation idempotent per booking event.
CREATE TABLE IF NOT EXISTS notifications (
  id TEXT PRIMARY KEY,
  type TEXT NOT NULL DEFAULT 'online_booking',
  appointment_id TEXT,
  followup_id TEXT,
  patient_name TEXT NOT NULL DEFAULT '',
  doctor_name TEXT NOT NULL DEFAULT '',
  appointment_date TEXT NOT NULL DEFAULT '',
  time_slot TEXT NOT NULL DEFAULT '',
  reference_id TEXT NOT NULL DEFAULT '',
  message TEXT NOT NULL DEFAULT '',
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  dedupe_key TEXT NOT NULL UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_notifications_unread ON notifications (is_read, created_at);

-- Offline (cash / UPI / other) payments recorded by receptionists.
-- Kept separate from the Razorpay `payments` table whose order id is NOT NULL.
CREATE TABLE IF NOT EXISTS offline_payments (
  id TEXT PRIMARY KEY,
  patient_id TEXT NOT NULL REFERENCES patients(id) ON DELETE RESTRICT,
  appointment_id TEXT REFERENCES appointments(id) ON DELETE SET NULL,
  amount NUMERIC(10, 2) NOT NULL CHECK (amount >= 0),
  currency TEXT NOT NULL DEFAULT 'INR',
  method TEXT NOT NULL DEFAULT 'Cash',
  status TEXT NOT NULL DEFAULT 'Paid' CHECK (status IN ('Paid', 'Pending', 'Failed', 'Refunded')),
  reference_note TEXT,
  recorded_by TEXT,
  recorded_by_name TEXT NOT NULL DEFAULT '',
  received_at TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_offline_payments_appointment ON offline_payments (appointment_id);

-- Audit trail of receptionist / staff actions.
CREATE TABLE IF NOT EXISTS staff_activity (
  id TEXT PRIMARY KEY,
  staff_id TEXT,
  staff_name TEXT NOT NULL DEFAULT '',
  staff_role TEXT NOT NULL DEFAULT '',
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL DEFAULT '',
  entity_id TEXT,
  detail TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_staff_activity_staff ON staff_activity (staff_id, created_at);

-- Idempotent column upgrades for databases created before the receptionist portal
ALTER TABLE admin_users ADD COLUMN IF NOT EXISTS active BOOLEAN NOT NULL DEFAULT TRUE;
ALTER TABLE appointments ADD COLUMN IF NOT EXISTS booking_source TEXT NOT NULL DEFAULT 'Online';
ALTER TABLE appointments ADD COLUMN IF NOT EXISTS queue_status TEXT NOT NULL DEFAULT 'Not-arrived';
ALTER TABLE appointments ADD COLUMN IF NOT EXISTS created_by_staff TEXT;
ALTER TABLE appointments ADD COLUMN IF NOT EXISTS checked_in_at TEXT;
ALTER TABLE notifications ADD COLUMN IF NOT EXISTS followup_id TEXT;
ALTER TABLE notifications ADD COLUMN IF NOT EXISTS dedupe_key TEXT;
UPDATE notifications SET dedupe_key = 'legacy-notification-' || id WHERE dedupe_key IS NULL;
ALTER TABLE notifications ALTER COLUMN dedupe_key SET NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS idx_notifications_dedupe_key ON notifications (dedupe_key);

