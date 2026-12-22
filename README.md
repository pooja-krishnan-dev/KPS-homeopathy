# Multi Speciality Homeopathic Clinic — Digital Platform & Staff Admin Panel

A modern, responsive web application and secure role-based staff console for **Multi Speciality Homeopathic Clinic**, Puthiyatta, Kanhangad, Kerala.

Built with **Next.js 16 (App Router)**, **React 19**, **Tailwind CSS v4**, **Framer Motion**, and the **Modern Calm Care** design system.

---

## Features Overview

### Public Clinic Website
- **Digital Token Booking (`/book-token` & interactive modal)**
  - Doctor selection: Dr. Vivek Sudhakaran, Dr. Sandiptha Rag P, Dr. Goutham P, or "Any available doctor".
  - 8-day rolling date picker in IST (`Asia/Kolkata`); Sundays and clinic holidays disabled.
  - Morning (9:30 AM – 1:30 PM) and Evening (3:30 PM – 7:30 PM) sessions with live remaining counters & automatic cut-off.
  - 10-digit Indian phone validation, max 2 active tokens per phone, confirmation card with QR code, `.ics` calendar export, and WhatsApp share.
  - Direct helpline fallback: `0467 2201129`.
- **Live Queue Tracker (`/token/[id]` & `/token`)**
  - Real-time "Now Serving", patients ahead, delay/pause notices, "Your turn is near" banner, cancel & reschedule.
- **Symptom Checker, Floating Doctor Chat (with WhatsApp fallback), Live Open/Closed IST Badge, English ↔ Malayalam toggle, and Dark Mode**.

### Secure Staff Admin Panel (`/admin`)
- **Authentication & Role-Based Security**:
  - Server-side `httpOnly` HMAC-SHA256 signed sessions + CSRF protection (`x-csrf-token`) + Edge Middleware route enforcement.
  - **Auto-logout after 30 minutes of inactivity**.
  - **Failed-login rate limiting & 15-minute lockout** after 5 consecutive incorrect attempts.
  - **3 Roles**:
    1. **Owner (`owner`)**: Full access — Dashboard, Token Queue, Settings, Patients, Symptoms, Chat, Doctors, Reports/CSV, Staff & Audit Log.
    2. **Receptionist (`receptionist`)**: Dashboard, Token Queue, Walk-in/Phone Bookings, Patients (without doctor clinical notes), Symptom Entries, Chat Inbox. Blocked from Settings, Doctors, Reports, Staff & Audit Log.
    3. **Doctor (`doctor`)**: Own queue only, clinical notes & follow-ups for their own patients, Dashboard, and Chat Inbox.
- **9 Admin Screens**:
  1. **Dashboard (`/admin/dashboard`)**: Today's 9 KPI cards, per-doctor live summary, and 7-day visit bar chart.
  2. **Token Queue (`/admin/tokens`)**: Date/Doctor/Session tabs, Mark Arrived, Call Next, Mark Done, Skip, Re-add Skipped, Undo (Skip/Done), Move Up, Cancel, Pause/Resume with optional delay banner, 2-tap Walk-in/Phone booking, and Printable Token Slip.
  3. **Appointment Settings (`/admin/settings`)**: Tokens/session, walk-in reserve %, booking cut-off, average consultation minutes, skip wait minutes, doctor leave date ranges, and custom holidays (Owner only).
  4. **Patients (`/admin/patients`)**: Searchable directory (name/phone), follow-ups due this week, visit history, confidential doctor notes, data retention notice, and patient data erasure (Owner only).
  5. **Symptom Entries (`/admin/submissions`)**: Filter/search, status (`New` / `Contacted` / `Booked` / `Closed`), doctor assignment, internal notes, 1-tap Call & WhatsApp.
  6. **Chat Inbox (`/admin/chat`)**: Unread badges, inside/outside clinic hours flag, quick-reply templates, medical non-emergency notice, mark resolved.
  7. **Doctors (`/admin/doctors`)**: Live-edit doctor names, Malayalam names, qualifications, photo URLs, and active status (reflected immediately on the public site).
  8. **Reports (`/admin/reports`)**: Daily/Weekly/Monthly metrics (booked, done, skipped, cancelled, no-show rate, busiest day & session, avg wait) + CSV export (Owner only).
  9. **Staff & Audit Log (`/admin/staff`)**: Provision staff accounts, toggle active/disabled, change roles, reset passwords, and inspect the activity audit trail (Owner only).

---

## Environment Variables (`.env.local`)

Create or update `.env.local` inside `kps-clinic/`:

```env
# Supabase (optional — local server memory store runs automatically without these)
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key

# First Owner Account Bootstrap (used when no staff users exist yet)
OWNER_EMAIL=owner@kpsclinic.com
OWNER_PASSWORD=change-this-strong-owner-password

# Strong random HMAC secret (>= 32 chars) for signing admin session cookies
ADMIN_SESSION_SECRET=replace-with-a-long-random-32-plus-char-secret
```

---

## First Owner Account Setup

1. Set `OWNER_EMAIL`, `OWNER_PASSWORD`, and `ADMIN_SESSION_SECRET` in `.env.local`.
2. Start the server and open **`http://localhost:3000/admin`**.
3. Sign in with your `OWNER_EMAIL` and `OWNER_PASSWORD` (default dev fallback if unset: `owner@kpsclinic.com` / `kps-admin-2024`).
4. Navigate to **Staff & Audit Log (`/admin/staff`)** to create separate **Receptionist** and **Doctor** accounts. Public sign-up is disabled by design.

---

## Database Setup & Migration SQL (Supabase + RLS)

Run the following SQL in the Supabase SQL Editor when deploying with hosted Supabase:

```sql
-- 1. Doctors
CREATE TABLE doctors (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  name_ml TEXT NOT NULL,
  qualifications TEXT NOT NULL,
  experience TEXT,
  photo_url TEXT,
  is_lead BOOLEAN DEFAULT false,
  active BOOLEAN DEFAULT true,
  on_leave_dates DATE[] DEFAULT '{}',
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- 2. Clinic Staff Users (mapped to auth.users or managed auth)
CREATE TABLE staff_users (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  auth_user_id UUID UNIQUE,
  email TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('owner', 'receptionist', 'doctor')),
  doctor_id TEXT REFERENCES doctors(id),
  active BOOLEAN DEFAULT true,
  last_login_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 3. Appointment Settings
CREATE TABLE clinic_settings (
  id INTEGER PRIMARY KEY DEFAULT 1,
  max_tokens_per_doctor INTEGER DEFAULT 30,
  walkin_reserve_percent INTEGER DEFAULT 30,
  cutoff_minutes_before_end INTEGER DEFAULT 60,
  new_patient_consult_min INTEGER DEFAULT 12,
  followup_consult_min INTEGER DEFAULT 7,
  skip_wait_minutes INTEGER DEFAULT 15,
  holiday_dates DATE[] DEFAULT '{}',
  is_paused BOOLEAN DEFAULT false,
  delay_message TEXT DEFAULT ''
);

-- 4. Digital Token Bookings
CREATE TABLE tokens (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  token_number INTEGER NOT NULL,
  doctor_id TEXT NOT NULL REFERENCES doctors(id),
  doctor_name TEXT NOT NULL,
  date DATE NOT NULL,
  session TEXT NOT NULL CHECK (session IN ('morning', 'evening')),
  patient_name TEXT NOT NULL,
  phone VARCHAR(10) NOT NULL,
  age INTEGER NOT NULL,
  patient_type TEXT NOT NULL CHECK (patient_type IN ('new', 'followup')),
  reason TEXT,
  is_walkin BOOLEAN DEFAULT false,
  booking_source TEXT NOT NULL DEFAULT 'website' CHECK (booking_source IN ('website', 'phone', 'walkin')),
  status TEXT NOT NULL DEFAULT 'booked' CHECK (status IN ('booked', 'arrived', 'serving', 'done', 'skipped', 'cancelled')),
  priority_order INTEGER,
  estimated_time TEXT NOT NULL,
  arrived_at TIMESTAMPTZ,
  serving_started_at TIMESTAMPTZ,
  done_at TIMESTAMPTZ,
  skipped_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  CONSTRAINT uq_doctor_date_session_token UNIQUE (doctor_id, date, session, token_number)
);
CREATE INDEX idx_tokens_phone ON tokens (phone);
CREATE INDEX idx_tokens_date_session ON tokens (date, session);

-- 5. Patient Clinical Notes (Doctor & Owner only)
CREATE TABLE patient_notes (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  patient_phone VARCHAR(10) NOT NULL,
  patient_name TEXT NOT NULL,
  doctor_id TEXT NOT NULL REFERENCES doctors(id),
  token_id UUID REFERENCES tokens(id),
  note TEXT NOT NULL,
  followup_date DATE,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- 6. Symptom Submissions
CREATE TABLE symptom_submissions (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  age INTEGER NOT NULL,
  phone TEXT NOT NULL,
  condition TEXT NOT NULL,
  symptoms TEXT NOT NULL,
  duration TEXT NOT NULL,
  preferred_doctor TEXT,
  preferred_time TEXT,
  consent BOOLEAN DEFAULT true,
  status TEXT DEFAULT 'new' CHECK (status IN ('new', 'contacted', 'booked', 'closed', 'reviewed')),
  assigned_doctor_id TEXT REFERENCES doctors(id),
  internal_notes TEXT DEFAULT '',
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- 7. Chat Sessions & Messages
CREATE TABLE chat_sessions (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  visitor_name TEXT,
  visitor_phone TEXT,
  status TEXT DEFAULT 'active' CHECK (status IN ('active', 'resolved', 'closed')),
  unread_count INTEGER DEFAULT 0,
  arrived_in_hours BOOLEAN DEFAULT true,
  last_message_at TIMESTAMPTZ DEFAULT now(),
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE chat_messages (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  session_id UUID REFERENCES chat_sessions(id) ON DELETE CASCADE,
  sender TEXT NOT NULL CHECK (sender IN ('visitor', 'doctor')),
  sender_name TEXT,
  message TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 8. Staff Audit Logs
CREATE TABLE audit_logs (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  actor_id TEXT NOT NULL,
  actor_email TEXT NOT NULL,
  actor_name TEXT NOT NULL,
  actor_role TEXT NOT NULL,
  action TEXT NOT NULL,
  target_type TEXT NOT NULL,
  target_id TEXT,
  details TEXT NOT NULL,
  ip_address TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 9. Row-Level Security (RLS)
ALTER TABLE tokens ENABLE ROW LEVEL SECURITY;
ALTER TABLE patient_notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE symptom_submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE staff_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;

-- Restrict clinical notes exclusively to Owners and the authoring Doctor
CREATE POLICY "Clinical notes restricted to owner or assigned doctor"
  ON patient_notes FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM staff_users su
      WHERE su.auth_user_id = auth.uid() AND su.active = true
      AND (su.role = 'owner' OR (su.role = 'doctor' AND su.doctor_id = patient_notes.doctor_id))
    )
  );

-- Restrict staff_users and audit_logs to Owners only
CREATE POLICY "Staff & audit visible to owners only"
  ON staff_users FOR ALL
  USING (EXISTS (SELECT 1 FROM staff_users su WHERE su.auth_user_id = auth.uid() AND su.role = 'owner'));

CREATE POLICY "Audit logs visible to owners only"
  ON audit_logs FOR SELECT
  USING (EXISTS (SELECT 1 FROM staff_users su WHERE su.auth_user_id = auth.uid() AND su.role = 'owner'));
```

---

## One-Page Receptionist Quick Guide

1. **Sign In**: Open `/admin` and sign in with your Receptionist email & password. (Sessions lock automatically after **30 minutes** of inactivity.)
2. **Morning / Evening Queue (`/admin/tokens`)**:
   - Select **Today's Date**, the **Doctor tab**, and **Morning** or **Evening** session.
   - When a patient reaches the desk, tap **Mark Arrived**.
   - Tap **Call Next** to bring the next patient inside (automatically marks the previous patient Done and updates the patient's `/token/[id]` phone screen live).
   - Need priority for an elderly patient or emergency? Tap **Move Up**.
   - Missed turn? Tap **Skip** (held for 15 mins; tap **Re-add to Queue** if they arrive shortly). Made a mistake? Tap **Undo** on the top banner.
   - Tap **Printer icon** anytime to print a paper token slip.
3. **Walk-In or Phone Bookings (`0467 2201129`)**:
   - Tap **+ Walk-In** or **+ Phone Booking**, fill Name, Age, 10-digit Mobile, Visit Type (`New` / `Follow-up`), and tap **Assign Token & Print Slip**.
4. **Doctor Break / Delay**:
   - Tap **Pause Queue**, enter an optional notice (e.g. *"Doctor running 15 mins late"*), and tap **Pause Queue**. Tap **Resume Queue** when consultations restart.
5. **Website Symptom Inquiries (`/admin/submissions`) & Chat (`/admin/chat`)**:
   - Filter by `New`, call or WhatsApp in 1 tap, assign to a doctor, and change status to `Contacted` or `Booked`.
   - In **Chat Inbox**, use the one-click Quick-Reply templates and mark chats **Resolved** once handled.

---

## Running Locally

```powershell
cd kps-clinic
npm install
npm run dev
```
For production mode:
```powershell
npm run build
npm run start
```
