# 🌿 Multi Speciality Homeopathic Clinic Website

A modern, premium, fully responsive website for Multi Speciality Homeopathic Clinic, Kanhangad, Kerala. Built with **The Healing Garden** botanical design concept.

## ✨ Features

- **Hero** with animated botanical line-art SVGs (Framer Motion)
- **Live Open/Closed badge** auto-calculated from IST clinic hours
- **Doctors section** with glassmorphism cards (Dr. Vivek Sudhakaran highlighted)
- **Conditions grid** — 12 categories with hover effects
- **4-step animated timeline** — How Homeopathy Works
- **Symptom Checker form** — validated, saves to in-memory store (Supabase-ready), tappable chips
- **Real-time Chat widget** — floating button, WhatsApp fallback, offline mode
- **Timings & Location** — weekly schedule table, embedded Google Map
- **Admin Dashboard** at `/admin` — view submissions, reply to chats
- **English ↔ Malayalam** language toggle
- **Dark mode** toggle
- **Mobile bottom bar** — Call for Token + Chat
- **SEO** — meta tags, Open Graph, JSON-LD schema (LocalBusiness + MedicalClinic)
- **WCAG AA** accessible (contrast, keyboard nav, aria-labels)

## 🚀 Tech Stack

| Tool | Purpose |
|------|---------|
| Next.js 16 (App Router) | Framework |
| Tailwind CSS v4 | Styling |
| Framer Motion | Animations |
| Supabase (optional) | Database |
| Lucide React | Icons |
| Fraunces + DM Sans | Typography |

## 🏃 Quick Start

```bash
cd kps-clinic
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

## 🔑 Environment Variables

Create `.env.local`:

```env
# Supabase (optional — app works with in-memory store without these)
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key

# Admin password (change this!)
ADMIN_PASSWORD=kps-admin-2024
```

## 🗄️ Supabase Setup (Optional)

Run this SQL in your Supabase SQL editor:

```sql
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

CREATE TABLE chat_sessions (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  visitor_name TEXT,
  visitor_phone TEXT,
  status TEXT DEFAULT 'active',
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE chat_messages (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  session_id UUID REFERENCES chat_sessions(id),
  sender TEXT NOT NULL,
  message TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);
```

## 🔒 Admin Dashboard

Navigate to `/admin` and enter the password (default: `kps-admin-2024`).

Change the password via the `ADMIN_PASSWORD` environment variable.

**Pages:**
- `/admin/submissions` — View all symptom checker submissions, call/WhatsApp patients
- `/admin/chat` — View and reply to chat messages in real-time

## 🌐 Deployment (Vercel)

1. Push to GitHub
2. Import into Vercel at vercel.com
3. Add environment variables in Vercel dashboard
4. Click Deploy

## 📋 Clinic Details

| Field | Value |
|-------|-------|
| Name | Multi Speciality Homeopathic Clinic |
| Address | Ground Floor, Fort Vihar Tourist Home, Puthiyatta, PO Kanhangad, Kerala |
| Phone | 0467 2201129 |
| WhatsApp | +91 9447855492 |
| Email | drviveknambiar@gmail.com |
| Hours | 9:30 AM–1:30 PM & 3:30 PM–7:30 PM (Mon–Sat) |
| Sunday | Holiday |

## ⚠️ Medical Disclaimer

This website is for general informational purposes only. Homeopathic consultation does not replace emergency medical care. For emergencies, please visit the nearest hospital immediately.
