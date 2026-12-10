import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { Pool } from 'pg';

export type DbParam = string | number | boolean | null;

export interface DbAdapter {
  driver: 'postgres' | 'sqlite';
  queryAll<T = Record<string, unknown>>(sql: string, params?: DbParam[]): Promise<T[]>;
  queryOne<T = Record<string, unknown>>(sql: string, params?: DbParam[]): Promise<T | undefined>;
  execute(sql: string, params?: DbParam[]): Promise<{ changes: number }>;
  init(): Promise<void>;
}

const SQLITE_SCHEMA_SQL = `
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS specialities (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  slug TEXT NOT NULL UNIQUE,
  description TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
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
  price REAL NOT NULL CHECK (price >= 0),
  featured INTEGER NOT NULL DEFAULT 1,
  highlights_json TEXT NOT NULL DEFAULT '[]',
  icon_name TEXT NOT NULL DEFAULT 'Stethoscope',
  active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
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
  rating REAL NOT NULL DEFAULT 4.9,
  review_count INTEGER NOT NULL DEFAULT 0,
  consultation_fee REAL NOT NULL CHECK (consultation_fee >= 0),
  languages_json TEXT NOT NULL DEFAULT '["English"]',
  education_json TEXT NOT NULL DEFAULT '[]',
  certifications_json TEXT NOT NULL DEFAULT '[]',
  short_bio TEXT NOT NULL,
  full_bio TEXT NOT NULL,
  avatar_url TEXT,
  avatar_bg TEXT NOT NULL DEFAULT 'from-[#0f2942] to-[#134e4a]',
  avatar_initials TEXT NOT NULL,
  avatar_gender TEXT NOT NULL DEFAULT 'female',
  featured INTEGER NOT NULL DEFAULT 0,
  accepting_new_patients INTEGER NOT NULL DEFAULT 1,
  active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS doctor_services (
  doctor_id TEXT NOT NULL REFERENCES doctors(id) ON DELETE CASCADE,
  service_id TEXT NOT NULL REFERENCES services(id) ON DELETE CASCADE,
  PRIMARY KEY (doctor_id, service_id)
);

CREATE TABLE IF NOT EXISTS doctor_schedules (
  id TEXT PRIMARY KEY,
  doctor_id TEXT NOT NULL REFERENCES doctors(id) ON DELETE CASCADE,
  day_of_week TEXT NOT NULL,
  time_slot TEXT NOT NULL,
  available INTEGER NOT NULL DEFAULT 1,
  UNIQUE (doctor_id, day_of_week, time_slot)
);

CREATE TABLE IF NOT EXISTS patients (
  id TEXT PRIMARY KEY,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT NOT NULL,
  date_of_birth TEXT NOT NULL,
  is_new_patient INTEGER NOT NULL DEFAULT 1,
  email_normalized TEXT NOT NULL DEFAULT '',
  phone_normalized TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS patient_verifications (
  id TEXT PRIMARY KEY,
  patient_id TEXT NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  code_hash TEXT NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0,
  consumed INTEGER NOT NULL DEFAULT 0,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Receptionist-recorded follow-ups / visit reminders stored against the
-- existing patient id. A follow-up is a reminder only: it never reserves an
-- appointment slot and never charges the patient.
CREATE TABLE IF NOT EXISTS patient_followups (
  id TEXT PRIMARY KEY,
  patient_id TEXT NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  previous_visit_date TEXT NOT NULL DEFAULT '',
  next_visit_date TEXT NOT NULL,
  notes TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'Pending' CHECK (status IN ('Pending', 'Contacted', 'Visit Scheduled', 'Completed', 'Cancelled')),
  appointment_id TEXT,
  created_by TEXT,
  created_by_name TEXT NOT NULL DEFAULT '',
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_patient_followups_next ON patient_followups (next_visit_date, status);
CREATE INDEX IF NOT EXISTS idx_patient_followups_patient ON patient_followups (patient_id, created_at);

CREATE TABLE IF NOT EXISTS appointments (
  id TEXT PRIMARY KEY,
  reference_id TEXT NOT NULL UNIQUE,
  doctor_id TEXT NOT NULL REFERENCES doctors(id) ON DELETE RESTRICT,
  service_id TEXT REFERENCES services(id) ON DELETE SET NULL,
  patient_id TEXT NOT NULL REFERENCES patients(id) ON DELETE RESTRICT,
  appointment_date TEXT NOT NULL,
  time_slot TEXT NOT NULL,
  visit_reason TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'Confirmed' CHECK (status IN ('Confirmed', 'Completed', 'Cancelled')),
  duration_minutes INTEGER NOT NULL DEFAULT 30,
  consultation_fee REAL NOT NULL DEFAULT 0,
  booking_source TEXT NOT NULL DEFAULT 'Online' CHECK (booking_source IN ('Online', 'Walk-in')),
  queue_status TEXT NOT NULL DEFAULT 'Not-arrived' CHECK (queue_status IN ('Not-arrived', 'Waiting', 'In-consultation', 'Done')),
  created_by_staff TEXT,
  checked_in_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_appointments_unique_active_slot
  ON appointments (doctor_id, appointment_date, time_slot)
  WHERE status <> 'Cancelled';

CREATE TABLE IF NOT EXISTS admin_users (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'admin',
  active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS website_content (
  key TEXT PRIMARY KEY,
  content_json TEXT NOT NULL,
  published_at TEXT NOT NULL DEFAULT (datetime('now')),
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
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS slot_reservations (
  id TEXT PRIMARY KEY,
  doctor_id TEXT NOT NULL,
  appointment_date TEXT NOT NULL,
  time_slot TEXT NOT NULL,
  patient_id TEXT,
  order_id TEXT,
  status TEXT NOT NULL DEFAULT 'Active' CHECK (status IN ('Active', 'Consumed', 'Expired', 'Released')),
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_slot_reservations_active
  ON slot_reservations (doctor_id, appointment_date, time_slot)
  WHERE status = 'Active';

CREATE TABLE IF NOT EXISTS payments (
  id TEXT PRIMARY KEY,
  patient_id TEXT NOT NULL REFERENCES patients(id) ON DELETE RESTRICT,
  appointment_id TEXT REFERENCES appointments(id) ON DELETE SET NULL,
  razorpay_order_id TEXT NOT NULL UNIQUE,
  razorpay_payment_id TEXT,
  amount REAL NOT NULL CHECK (amount >= 0),
  currency TEXT NOT NULL DEFAULT 'INR',
  status TEXT NOT NULL DEFAULT 'Pending' CHECK (status IN ('Pending', 'Paid', 'Failed', 'Refunded')),
  method TEXT,
  error_reason TEXT,
  transaction_date TEXT,
  booking_json TEXT NOT NULL DEFAULT '{}',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_payments_razorpay_payment_id
  ON payments (razorpay_payment_id)
  WHERE razorpay_payment_id IS NOT NULL AND razorpay_payment_id <> '';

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
  is_read INTEGER NOT NULL DEFAULT 0,
  dedupe_key TEXT NOT NULL UNIQUE,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_notifications_unread ON notifications (is_read, created_at);

CREATE TABLE IF NOT EXISTS offline_payments (
  id TEXT PRIMARY KEY,
  patient_id TEXT NOT NULL REFERENCES patients(id) ON DELETE RESTRICT,
  appointment_id TEXT REFERENCES appointments(id) ON DELETE SET NULL,
  amount REAL NOT NULL CHECK (amount >= 0),
  currency TEXT NOT NULL DEFAULT 'INR',
  method TEXT NOT NULL DEFAULT 'Cash',
  status TEXT NOT NULL DEFAULT 'Paid' CHECK (status IN ('Paid', 'Pending', 'Failed', 'Refunded')),
  reference_note TEXT,
  recorded_by TEXT,
  recorded_by_name TEXT NOT NULL DEFAULT '',
  received_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_offline_payments_appointment ON offline_payments (appointment_id);

CREATE TABLE IF NOT EXISTS staff_activity (
  id TEXT PRIMARY KEY,
  staff_id TEXT,
  staff_name TEXT NOT NULL DEFAULT '',
  staff_role TEXT NOT NULL DEFAULT '',
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL DEFAULT '',
  entity_id TEXT,
  detail TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_staff_activity_staff ON staff_activity (staff_id, created_at);

-- Registered contact changes require OTP verification of the new contact and
-- an administrator's approval before the patient record is updated.
CREATE TABLE IF NOT EXISTS contact_change_requests (
  id TEXT PRIMARY KEY,
  patient_id TEXT NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  new_email TEXT NOT NULL DEFAULT '',
  new_phone TEXT NOT NULL DEFAULT '',
  otp_hash TEXT NOT NULL,
  otp_attempts INTEGER NOT NULL DEFAULT 0,
  otp_verified INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'Pending' CHECK (status IN ('Pending', 'Approved', 'Rejected')),
  requested_by TEXT,
  requested_by_name TEXT NOT NULL DEFAULT '',
  reviewed_by TEXT,
  reviewed_by_name TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  reviewed_at TEXT
);

CREATE INDEX IF NOT EXISTS idx_contact_changes_status ON contact_change_requests (status, created_at);
`;

function toSqliteParams(sql: string, params: DbParam[] = []): { sql: string; values: Array<string | number | null> } {
  const orderedValues: Array<string | number | null> = [];
  const convertedSql = sql.replace(/\$(\d+)/g, (_match, indexStr: string) => {
    const idx = Number(indexStr) - 1;
    const val = params[idx];
    if (typeof val === 'boolean') {
      orderedValues.push(val ? 1 : 0);
    } else if (val === undefined) {
      orderedValues.push(null);
    } else {
      orderedValues.push(val);
    }
    return '?';
  });
  return { sql: convertedSql, values: orderedValues };
}

function createSqliteAdapter(): DbAdapter {
  const dataDir = path.resolve(process.cwd(), 'server', 'data');
  fs.mkdirSync(dataDir, { recursive: true });
  const dbPath = path.join(dataDir, 'carenest.db');
  const sqlite = new DatabaseSync(dbPath);
  // Wait for the write lock instead of failing instantly if another process
  // (e.g. a stale dev server or a tsx watch restart) briefly holds it.
  sqlite.exec('PRAGMA busy_timeout = 5000;');

  return {
    driver: 'sqlite',
    async init() {
      sqlite.exec(SQLITE_SCHEMA_SQL);
      const cols = sqlite.prepare('PRAGMA table_info(appointments)').all() as Array<{ name: string }>;
      if (!cols.some((c) => c.name === 'duration_minutes')) {
        sqlite.exec('ALTER TABLE appointments ADD COLUMN duration_minutes INTEGER NOT NULL DEFAULT 30;');
      }
      const docCols = sqlite.prepare('PRAGMA table_info(doctors)').all() as Array<{ name: string }>;
      if (!docCols.some((c) => c.name === 'avatar_url')) {
        sqlite.exec('ALTER TABLE doctors ADD COLUMN avatar_url TEXT;');
      }
      const patientCols = sqlite.prepare('PRAGMA table_info(patients)').all() as Array<{ name: string }>;
      if (!patientCols.some((c) => c.name === 'email_normalized')) {
        sqlite.exec("ALTER TABLE patients ADD COLUMN email_normalized TEXT NOT NULL DEFAULT '';");
      }
      if (!patientCols.some((c) => c.name === 'phone_normalized')) {
        sqlite.exec("ALTER TABLE patients ADD COLUMN phone_normalized TEXT NOT NULL DEFAULT '';");
      }
      // Receptionist portal columns (added after the original schema shipped)
      const apptCols = sqlite.prepare('PRAGMA table_info(appointments)').all() as Array<{ name: string }>;
      if (!apptCols.some((c) => c.name === 'booking_source')) {
        sqlite.exec("ALTER TABLE appointments ADD COLUMN booking_source TEXT NOT NULL DEFAULT 'Online';");
      }
      if (!apptCols.some((c) => c.name === 'queue_status')) {
        sqlite.exec("ALTER TABLE appointments ADD COLUMN queue_status TEXT NOT NULL DEFAULT 'Not-arrived';");
      }
      if (!apptCols.some((c) => c.name === 'created_by_staff')) {
        sqlite.exec('ALTER TABLE appointments ADD COLUMN created_by_staff TEXT;');
      }
      if (!apptCols.some((c) => c.name === 'checked_in_at')) {
        sqlite.exec('ALTER TABLE appointments ADD COLUMN checked_in_at TEXT;');
      }
      const adminCols = sqlite.prepare('PRAGMA table_info(admin_users)').all() as Array<{ name: string }>;
      if (!adminCols.some((c) => c.name === 'active')) {
        sqlite.exec('ALTER TABLE admin_users ADD COLUMN active INTEGER NOT NULL DEFAULT 1;');
      }
      // Follow-up reminders reuse the notifications table; older databases
      // predate the followup_id and dedupe_key columns.
      const notifCols = sqlite.prepare('PRAGMA table_info(notifications)').all() as Array<{ name: string }>;
      if (!notifCols.some((c) => c.name === 'followup_id')) {
        sqlite.exec('ALTER TABLE notifications ADD COLUMN followup_id TEXT;');
      }
      if (!notifCols.some((c) => c.name === 'dedupe_key')) {
        sqlite.exec('ALTER TABLE notifications ADD COLUMN dedupe_key TEXT;');
        sqlite.exec(
          "UPDATE notifications SET dedupe_key = 'legacy-notification-' || id WHERE dedupe_key IS NULL;",
        );
        sqlite.exec(
          'CREATE UNIQUE INDEX IF NOT EXISTS idx_notifications_dedupe_key ON notifications (dedupe_key);',
        );
      }
      // Partial unique indexes guarantee no duplicate patient identities once
      // normalised values are backfilled (blank values are excluded).
      sqlite.exec(
        "CREATE UNIQUE INDEX IF NOT EXISTS idx_patients_email_norm ON patients (email_normalized) WHERE email_normalized <> '';",
      );
      sqlite.exec(
        "CREATE UNIQUE INDEX IF NOT EXISTS idx_patients_phone_norm ON patients (phone_normalized) WHERE phone_normalized <> '';",
      );
    },
    async queryAll<T>(sql: string, params: DbParam[] = []) {
      const { sql: q, values } = toSqliteParams(sql, params);
      const stmt = sqlite.prepare(q);
      return stmt.all(...values) as T[];
    },
    async queryOne<T>(sql: string, params: DbParam[] = []) {
      const { sql: q, values } = toSqliteParams(sql, params);
      const stmt = sqlite.prepare(q);
      return stmt.get(...values) as T | undefined;
    },
    async execute(sql: string, params: DbParam[] = []) {
      const { sql: q, values } = toSqliteParams(sql, params);
      const stmt = sqlite.prepare(q);
      const result = stmt.run(...values);
      return { changes: Number(result.changes) };
    },
  };
}

const POSTGRES_SCHEMA_SQL = `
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
  day_of_week TEXT NOT NULL,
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
  previous_visit_date TEXT NOT NULL DEFAULT '',
  next_visit_date TEXT NOT NULL,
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
  appointment_date TEXT NOT NULL,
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

CREATE UNIQUE INDEX IF NOT EXISTS idx_appointments_unique_active_slot
  ON appointments (doctor_id, appointment_date, time_slot)
  WHERE status <> 'Cancelled';

CREATE TABLE IF NOT EXISTS admin_users (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'admin',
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

CREATE TABLE IF NOT EXISTS slot_reservations (
  id TEXT PRIMARY KEY,
  doctor_id TEXT NOT NULL,
  appointment_date TEXT NOT NULL,
  time_slot TEXT NOT NULL,
  patient_id TEXT,
  order_id TEXT,
  status TEXT NOT NULL DEFAULT 'Active' CHECK (status IN ('Active', 'Consumed', 'Expired', 'Released')),
  expires_at TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_slot_reservations_active
  ON slot_reservations (doctor_id, appointment_date, time_slot)
  WHERE status = 'Active';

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

CREATE UNIQUE INDEX IF NOT EXISTS idx_payments_razorpay_payment_id
  ON payments (razorpay_payment_id)
  WHERE razorpay_payment_id IS NOT NULL AND razorpay_payment_id <> '';

ALTER TABLE appointments ADD COLUMN IF NOT EXISTS duration_minutes INTEGER NOT NULL DEFAULT 30;
ALTER TABLE doctors ADD COLUMN IF NOT EXISTS avatar_url TEXT;
ALTER TABLE patients ADD COLUMN IF NOT EXISTS email_normalized TEXT NOT NULL DEFAULT '';
ALTER TABLE patients ADD COLUMN IF NOT EXISTS phone_normalized TEXT NOT NULL DEFAULT '';

CREATE UNIQUE INDEX IF NOT EXISTS idx_patients_email_norm ON patients (email_normalized) WHERE email_normalized <> '';
CREATE UNIQUE INDEX IF NOT EXISTS idx_patients_phone_norm ON patients (phone_normalized) WHERE phone_normalized <> '';

-- Receptionist portal tables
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

-- Registered contact changes require OTP verification of the new contact and
-- an administrator's approval before the patient record is updated.
CREATE TABLE IF NOT EXISTS contact_change_requests (
  id TEXT PRIMARY KEY,
  patient_id TEXT NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  new_email TEXT NOT NULL DEFAULT '',
  new_phone TEXT NOT NULL DEFAULT '',
  otp_hash TEXT NOT NULL,
  otp_attempts INTEGER NOT NULL DEFAULT 0,
  otp_verified BOOLEAN NOT NULL DEFAULT FALSE,
  status TEXT NOT NULL DEFAULT 'Pending' CHECK (status IN ('Pending', 'Approved', 'Rejected')),
  requested_by TEXT,
  requested_by_name TEXT NOT NULL DEFAULT '',
  reviewed_by TEXT,
  reviewed_by_name TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  reviewed_at TEXT
);

CREATE INDEX IF NOT EXISTS idx_contact_changes_status ON contact_change_requests (status, created_at);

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
`;

function createPostgresAdapter(connectionString: string): DbAdapter {
  const isLocal =
    connectionString.includes('localhost') || connectionString.includes('127.0.0.1');
  const pool = new Pool({
    connectionString,
    ssl: isLocal ? false : { rejectUnauthorized: false },
  });

  return {
    driver: 'postgres',
    async init() {
      await pool.query(POSTGRES_SCHEMA_SQL);
    },
    async queryAll<T>(sql: string, params: DbParam[] = []) {
      const res = await pool.query(sql, params);
      return res.rows as T[];
    },
    async queryOne<T>(sql: string, params: DbParam[] = []) {
      const res = await pool.query(sql, params);
      return (res.rows[0] as T | undefined) ?? undefined;
    },
    async execute(sql: string, params: DbParam[] = []) {
      const res = await pool.query(sql, params);
      return { changes: res.rowCount ?? 0 };
    },
  };
}

const isProduction = process.env.NODE_ENV === 'production' || process.env.VERCEL === '1';
const databaseUrl = process.env.DATABASE_URL?.trim();

function resolveAdapter(): DbAdapter {
  if (databaseUrl) {
    return createPostgresAdapter(databaseUrl);
  }
  if (isProduction) {
    throw new Error(
      'DATABASE_URL environment variable is required in production. Local SQLite cannot be used as persistent storage in production.',
    );
  }
  return createSqliteAdapter();
}

export const db: DbAdapter = resolveAdapter();

