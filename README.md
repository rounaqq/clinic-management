# CareNest Clinic Management System

CareNest is a full-stack multi-speciality outpatient clinic web application and management portal. It combines a patient-facing clinic website with an authenticated `/admin` management dashboard and a shared TypeScript/Express backend supporting both local SQLite and production PostgreSQL databases.

> **Demo Prototype Notice:** Seeded doctors, schedules, testimonials, and sample patient records are fictional demo data for development and evaluation.

---

## Key Features

### Public Patient Website
- **Multi-Speciality Showcase:** Six outpatient departments (*General Medicine*, *Dermatology*, *Cardiology*, *Orthopaedics*, *Physiotherapy*, and *Dentistry*) with transparent consultation fees and visit durations.
- **Doctors Directory & Profiles:** Filterable physician listing and individual profile pages (`/doctors/:slug`) displaying qualifications, languages, bio, and weekly slot availability.
- **6-Step Appointment Booking Flow (`/book`):**
  1. Select speciality or doctor (supports `?doctor=` and `?service=` query parameters and multi-service doctors).
  2. Pick an upcoming local calendar date with live open-slot counts.
  3. Select an available time slot (unavailable and duration-overlapping slots are automatically disabled).
  4. Enter patient details with client/server validation and a **New / Returning Patient** toggle.
  5. Review full appointment summary.
  6. Confirm booking in the database and receive a unique `CN-XXXXXX` reference ID.
- **Dynamic CMS Synchronization:** Branding, hero content, images, homepage section visibility, About Us, Why Choose CareNest, FAQs, contact details, and footer copy update automatically when published from the Admin Panel.

### Admin Portal (`/admin`)
- **JWT-Protected Authentication (`/admin/login`):** Role-verified admin access with `bcryptjs` password hashing and 12-hour session tokens.
- **8 Integrated Modules:**
  - **Dashboard:** KPI summary cards, Appointments by Status chart, Bookings by Speciality chart, and recent appointments table.
  - **Appointments Management:** Searchable/filterable table with **Confirm**, **Complete**, **Cancel**, **Restore**, and **Reschedule** (with schedule and overlap validation).
  - **Doctors Management:** Create, edit, feature, activate/deactivate, and remove/archive physicians.
  - **Patients Directory:** Searchable patient records with visit counts and latest appointment dates.
  - **Services & Specialities:** Create, edit, and delete outpatient services, durations, and fees.
  - **Schedules & Availability:** Per-doctor weekly slot editor (`Mon`–`Sat`) to toggle, add, or remove time slots.
  - **Website Content Management (CMS):** Tabbed editor for branding, hero, images, **Section Visibility Controls**, About Us, Why Choose CareNest, booking steps, FAQs, testimonials, contact info, and footer—with **Draft Preview** and **Publish Changes**.
  - **Settings:** Admin password update (`PUT /api/auth/password`) and database/security status.

---

## Technology Stack

- **Frontend:** React 19, TypeScript, Vite 8, Tailwind CSS v4 (`@tailwindcss/vite`), React Router v7, Lucide React
- **Backend:** Node.js, Express, TypeScript (`tsx`), `cors`, `dotenv`, `bcryptjs`, `jsonwebtoken`
- **Database:** PostgreSQL (`pg`) for production; built-in Node.js SQLite (`node:sqlite`) for zero-config local development
- **Tooling:** `tsc`, `oxlint`, `concurrently`

---

## Project Folder Structure

```text
├── public/images/              # Static 3D & clinic photography assets
├── server/
│   ├── src/
│   │   ├── db/
│   │   │   ├── database.ts     # Unified PostgreSQL / node:sqlite adapter
│   │   │   ├── schema.sql      # PostgreSQL relational schema
│   │   │   └── seed.ts         # Idempotent seed data & default CMS content
│   │   ├── middleware/
│   │   │   └── auth.ts         # JWT signing & requireAdmin middleware
│   │   ├── routes/
│   │   │   ├── auth.ts         # /api/auth/* routes
│   │   │   ├── public.ts       # /api/public/* routes
│   │   │   └── admin.ts        # /api/admin/* protected routes
│   │   ├── utils/
│   │   │   ├── time.ts         # Time parsing & duration overlap helpers
│   │   │   └── validation.ts   # Email, phone, date, and slug validators
│   │   └── index.ts            # Express app & server entry point
│   └── tsconfig.json
├── src/
│   ├── components/
│   │   ├── admin/              # AdminLayout (collapsible sidebar & topbar)
│   │   ├── layout/             # Public Navbar, Footer, Layout
│   │   ├── sections/           # CTABanner
│   │   └── ui/                 # Button, Badge, DoctorAvatar, SectionHeading, ServiceIcon
│   ├── context/                # SiteDataContext & useSiteData hook
│   ├── data/                   # Fallback/seed config, doctors, services, FAQs
│   ├── pages/
│   │   ├── admin/              # 8 Admin modules + AdminLoginPage
│   │   └── *.tsx               # Public pages (Home, About, Services, Doctors, Booking, Contact)
│   ├── services/               # clinicService.ts & adminApi.ts
│   ├── types/                  # Shared TypeScript domain interfaces
│   ├── App.tsx                 # Public & /admin routing
│   ├── index.css               # Tailwind v4 theme & animations
│   └── main.tsx
├── .env.example                # Environment variable template
├── package.json
└── vite.config.ts              # Vite config + /api proxy to Express
```

---

## Prerequisites & Installation

- **Node.js:** v24+ (required for built-in `node:sqlite` local database support)
- **npm:** v10+
- **PostgreSQL:** v14+ (optional for local development; required for production)

```bash
npm install
```

---

## Environment Variable Configuration

Copy `.env.example` to `.env` and adjust values for your environment:

```bash
cp .env.example .env
```

| Variable | Description | Default |
| :--- | :--- | :--- |
| `PORT` | Express API server port | `4000` |
| `JWT_SECRET` | Secret key used to sign admin JWT tokens (set a strong random string in production) | Development fallback |
| `CORS_ORIGIN` | Comma-separated allowed frontend origins | `http://localhost:5173,http://127.0.0.1:5173` |
| `DATABASE_URL` | PostgreSQL connection string (leave unset to use local SQLite) | Unset |

---

## Database Setup

### Local Development (SQLite — Zero Config)
When `DATABASE_URL` is not set, `server/src/db/database.ts` automatically creates `server/data/carenest.db` using Node's built-in `node:sqlite`, applies the relational schema, and runs `seedDatabase()` on startup.

> **Admin Access:** A demo admin account is seeded automatically on first run (defined in `server/src/db/seed.ts`). Change its password immediately via `/admin/settings` before deploying to any shared environment.

### Production (PostgreSQL)
1. Provision a PostgreSQL database (e.g., `carenest`).
2. Set `DATABASE_URL` in `.env`:
   ```env
   DATABASE_URL=postgresql://<user>:<password>@<host>:5432/carenest
   ```
3. Start the server (`npm run dev:server`). `db.init()` executes `server/src/db/schema.sql` and seeds initial data if tables are empty.

---

## Running the Application

Run both the Express backend (`http://localhost:4000`) and Vite frontend (`http://localhost:5173`) concurrently:

```bash
npm run dev:all
```

Or run them separately:

```bash
npm run dev:server   # Express API on http://localhost:4000 (with tsx watch)
npm run dev          # Vite React app on http://localhost:5173 (proxies /api to :4000)
```

---

## Application Routes

### Public Website
| Route | Page |
| :--- | :--- |
| `/` | Home Page |
| `/about` | About Us |
| `/services` | Services & Specialities |
| `/doctors` | Our Doctors |
| `/doctors/:slug` | Individual Doctor Profile |
| `/book` | Multi-Step Appointment Booking |
| `/contact` | Contact Us |

### Admin Portal
| Route | Module |
| :--- | :--- |
| `/admin/login` | Admin Sign In |
| `/admin` | Dashboard Overview |
| `/admin/appointments` | Appointments Management |
| `/admin/doctors` | Doctors Management |
| `/admin/patients` | Patients Directory |
| `/admin/services` | Services & Specialities |
| `/admin/schedules` | Schedules & Availability |
| `/admin/content` | Website Content Management (CMS) |
| `/admin/settings` | Admin Settings |

---

## API Overview

| Group | Endpoints | Auth |
| :--- | :--- | :--- |
| **Health** | `GET /api/health` | Public |
| **Auth** | `POST /api/auth/login`, `GET /api/auth/me`, `PUT /api/auth/password` | Public (`login`) / Admin JWT (`me`, `password`) |
| **Public** | `GET /api/public/site`, `GET /api/public/doctors`, `GET /api/public/doctors/:slug`, `GET /api/public/services`, `GET /api/public/slots`, `POST /api/public/appointments`, `POST /api/public/contact` | Public |
| **Admin** | `GET /api/admin/dashboard`, `GET /api/admin/appointments`, `PATCH /api/admin/appointments/:id/status`, `PATCH /api/admin/appointments/:id/reschedule`, `GET/POST/PUT/DELETE /api/admin/doctors`, `GET /api/admin/patients`, `GET/POST/PUT/DELETE /api/admin/services`, `GET/PUT /api/admin/schedules/:doctorId`, `GET/PUT /api/admin/content`, `GET /api/admin/messages`, `PATCH /api/admin/messages/:id/status` | Admin JWT (`Bearer`) |

---

## Build, Lint & Testing Commands

```bash
npm run build         # TypeScript check (tsc -b) + Vite production bundle (dist/)
npm run build:server  # TypeScript check for backend (tsc -p server/tsconfig.json)
npm run lint          # Run oxlint across frontend and backend source files
npm run preview       # Preview production frontend build locally
```

---

## Deployment Instructions (Vercel)

The frontend (`dist/`) builds out of the box on Vercel, while full-stack deployment requires configuring backend hosting and a managed PostgreSQL database.

### 1. Frontend on Vercel
- **Framework Preset:** Vite
- **Build Command:** `npm run build`
- **Output Directory:** `dist`

### 2. Pending Configuration for Full-Stack Production
- **Persistent Database:** Vercel's serverless filesystem is ephemeral, so local SQLite (`server/data/carenest.db`) will not persist across deployments. Provision a managed PostgreSQL database (e.g., Neon, Supabase, or Vercel Postgres) and set `DATABASE_URL`.
- **Backend Hosting / API Routing:** Currently, `vite.config.ts` proxies `/api` to `http://localhost:4000` for local development only, and no `vercel.json` or `api/` serverless adapter is present in the repository yet. Before deploying to Vercel, either:
  1. Deploy `server/` to a Node host (e.g., Render, Railway, or Fly.io) and add a `vercel.json` rewrite forwarding `/api/(.*)` to your deployed API URL, **or**
  2. Wrap `createApp()` from `server/src/index.ts` in a Vercel Serverless Function (`api/index.ts`).
- **Environment Variables:** Set `DATABASE_URL`, `JWT_SECRET`, and `CORS_ORIGIN` in your production environment, and update the seeded admin password after first boot.
