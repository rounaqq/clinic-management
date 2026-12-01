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
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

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
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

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

ALTER TABLE appointments ADD COLUMN IF NOT EXISTS duration_minutes INTEGER NOT NULL DEFAULT 30;
ALTER TABLE doctors ADD COLUMN IF NOT EXISTS avatar_url TEXT;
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

