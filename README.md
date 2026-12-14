# 🌿 Multi Speciality Homeopathic Clinic — Digital Platform

A modern, responsive, full-featured web application for **Multi Speciality Homeopathic Clinic**, Puthiyatta, Kanhangad, Kerala.

Built with **Next.js 16 (App Router)**, **Tailwind CSS v4**, **Framer Motion**, and **The Healing Garden / Modern Calm Care** design system.

---

## ✨ Features

- **Digital Token Booking (`/book-token` or interactive modal)**
  - Choose doctor: Dr. Vivek Sudhakaran, Dr. Sandiptha Rag P, Dr. Goutham P, or &ldquo;Any available doctor&rdquo; (automatically assigns doctor with lowest bookings).
  - Select date: today + next 7 days in Asia/Kolkata (IST); Sundays are disabled and labelled &ldquo;Holiday&rdquo;.
  - Select session: Morning (9:30 AM – 1:30 PM) or Evening (3:30 PM – 7:30 PM) with live remaining tokens counter. Booking automatically closes 1 hour before the session ends.
  - Patient details with Indian 10-digit mobile number validation and maximum 2 active bookings per phone number.
  - Instant confirmation card with Token #, Doctor, Session, Estimated Consultation Time, Stylized QR code, &ldquo;Add to Calendar&rdquo; (`.ics`), &ldquo;Share on WhatsApp&rdquo;, and clinic directions.
  - Direct telephone fallback: `0467 2201129`.
- **Live Queue Tracker (`/token/[id]` & `/token`)**
  - Real-time &ldquo;Now Serving&rdquo;, patient's token number, and number of patients ahead.
  - Prominent &ldquo;Your turn is near&rdquo; alert when 3 or fewer patients are ahead.
  - Reschedule and cancel controls to release the slot.
  - Token lookup by mobile number or token ID at `/token`.
- **Admin & Reception Console (`/admin/tokens`)**
  - Doctor tabs, date & session selector.
  - Real-time queue counters (Now Serving, Waiting, Completed, Total).
  - Reception buttons: **Call Next**, **Mark Done**, **Skip / No-Show** (15-min hold rule), **Pause Queue**.
  - **+ Add Walk-In Patient** dialog to admit offline or phone patients into the atomic token queue.
  - Doctor leave management (toggle on leave per date).
  - Configurable session limits (default 30 tokens, 30% reserved for walk-ins/phone).
- **Online Symptom Checker** with suggestion chips and admin submission management.
- **Live Doctor Chat Widget** with real-time status and WhatsApp fallback (`+91 9447855492`).
- **Live Clinic Open/Closed Badge** based on IST clinic hours.
- **English ↔ Malayalam language toggle**.
- **Dark mode** toggle.

---

## 🗄️ Database Setup (Supabase)

The project includes an in-memory server engine that works out of the box in local development. To connect your hosted Supabase instance, execute the following SQL in the Supabase SQL editor:

```sql
-- 1. Symptom submissions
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
  status TEXT DEFAULT 'new',
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 2. Chat sessions & messages
CREATE TABLE chat_sessions (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  visitor_name TEXT,
  visitor_phone TEXT,
  status TEXT DEFAULT 'active',
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE chat_messages (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  session_id UUID REFERENCES chat_sessions(id) ON DELETE CASCADE,
  sender TEXT NOT NULL,
  message TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 3. Digital Token Bookings
CREATE TABLE tokens (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  token_number INTEGER NOT NULL,
  doctor_id TEXT NOT NULL,
  doctor_name TEXT NOT NULL,
  date DATE NOT NULL,
  session TEXT NOT NULL CHECK (session IN ('morning', 'evening')),
  patient_name TEXT NOT NULL,
  phone VARCHAR(10) NOT NULL,
  age INTEGER NOT NULL,
  patient_type TEXT NOT NULL CHECK (patient_type IN ('new', 'followup')),
  reason TEXT,
  is_walkin BOOLEAN DEFAULT false,
  status TEXT NOT NULL DEFAULT 'booked' CHECK (status IN ('booked', 'serving', 'done', 'skipped', 'cancelled')),
  estimated_time TEXT NOT NULL,
  skipped_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  CONSTRAINT uq_doctor_date_session_token UNIQUE (doctor_id, date, session, token_number)
);

CREATE INDEX idx_tokens_phone ON tokens (phone);
CREATE INDEX idx_tokens_date_session ON tokens (date, session);
```

Then add these variables to `.env.local`:
```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
ADMIN_PASSWORD=kps-admin-2024
```

---

## 🚀 Running the Project

```bash
cd kps-clinic
npm install
npm run dev
```

Visit [http://localhost:3000](http://localhost:3000)

* **Patient Booking**: Click any &ldquo;Book a Token&rdquo; button or visit `/book-token`
* **Live Queue Tracker**: `/token/[id]` or lookup at `/token`
* **Admin Dashboard**: `/admin` (Default password: `kps-admin-2024`)
  * Tokens Console: `/admin/tokens`
  * Symptom Submissions: `/admin/submissions`
  * Live Chat Replies: `/admin/chat`

---

## 📋 Clinic Information

* **Clinic Name**: Multi Speciality Homeopathic Clinic
* **Address**: Ground Floor, Fort Vihar Tourist Home, Puthiyatta, PO Kanhangad, Kerala
* **Doctors**:
  1. Dr. Vivek Sudhakaran – BHMS, MD, MF (London), FNR (Lead Consultant)
  2. Dr. Sandiptha Rag P – BHMS
  3. Dr. Goutham P – BHMS
* **Consultation Hours**:
  * Morning: 9:30 AM – 1:30 PM
  * Evening: 3:30 PM – 7:30 PM
  * Sunday: Holiday
* **Helpline & Token Desk**: `0467 2201129`
* **WhatsApp**: `+91 9447855492`
* **Email**: `drviveknambiar@gmail.com`
