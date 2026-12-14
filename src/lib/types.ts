// ─── Core Types ─────────────────────────────────────────────────────────────

export interface SymptomSubmission {
  id: string;
  name: string;
  age: number;
  phone: string;
  condition: string;
  symptoms: string;
  duration: string;
  preferred_doctor: string;
  preferred_time: string;
  consent: boolean;
  status: 'new' | 'reviewed' | 'contacted';
  created_at: string;
}

export interface ChatSession {
  id: string;
  visitor_name: string;
  visitor_phone: string;
  status: 'active' | 'closed';
  created_at: string;
}

export interface ChatMessage {
  id: string;
  session_id: string;
  sender: 'visitor' | 'doctor';
  message: string;
  created_at: string;
}

export interface Doctor {
  id: string;
  name: string;
  qualifications: string;
  isLead: boolean;
  nameML: string;
  active: boolean;
  on_leave_dates: string[]; // YYYY-MM-DD
}

export interface Condition {
  name: string;
  nameML: string;
  icon: string;
}

export type Language = 'en' | 'ml';

// ─── Digital Token Booking Types ────────────────────────────────────────────

export type SessionType = 'morning' | 'evening';

export type TokenStatus = 'booked' | 'serving' | 'done' | 'skipped' | 'cancelled';

export type PatientType = 'new' | 'followup';

export interface TokenBooking {
  id: string;
  token_number: number;
  doctor_id: string;
  doctor_name: string;
  date: string; // YYYY-MM-DD (IST)
  session: SessionType;
  patient_name: string;
  phone: string; // 10-digit
  age: number;
  patient_type: PatientType;
  reason?: string;
  is_walkin: boolean;
  status: TokenStatus;
  estimated_time: string; // e.g. "10:15 AM"
  skipped_at?: string;
  created_at: string;
  updated_at: string;
}

export interface SessionSettings {
  max_tokens_per_doctor: number; // default: 30
  walkin_reserve_percent: number; // default: 30% (so 21 online max)
  new_patient_consult_min: number; // default: 12 min
  followup_consult_min: number; // default: 7 min
  is_paused: boolean;
}

export interface QueueStatus {
  doctor_id: string;
  doctor_name: string;
  date: string;
  session: SessionType;
  now_serving: number | null;
  total_tokens: number;
  completed_tokens: number;
  waiting_tokens: number;
  is_paused: boolean;
}
