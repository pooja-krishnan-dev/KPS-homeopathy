// ─── Core Types ─────────────────────────────────────────────────────────────

export type SymptomStatus = 'new' | 'contacted' | 'booked' | 'closed' | 'reviewed';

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
  status: SymptomStatus;
  assigned_doctor_id?: string;
  internal_notes?: string;
  created_at: string;
  updated_at?: string;
}

export interface ChatSession {
  id: string;
  visitor_name: string;
  visitor_phone: string;
  status: 'active' | 'resolved' | 'closed';
  unread_count: number;
  arrived_in_hours: boolean;
  last_message_at: string;
  created_at: string;
}

export interface ChatMessage {
  id: string;
  session_id: string;
  sender: 'visitor' | 'doctor';
  sender_name?: string;
  message: string;
  created_at: string;
}

export interface LeaveRange {
  id: string;
  start: string; // YYYY-MM-DD
  end: string;   // YYYY-MM-DD
  reason?: string;
}

export interface Doctor {
  id: string;
  name: string;
  qualifications: string;
  experience?: string;
  photo_url?: string;
  isLead: boolean;
  nameML: string;
  active: boolean;
  on_leave_dates: string[]; // YYYY-MM-DD
  leave_ranges?: LeaveRange[];
}

export interface Condition {
  name: string;
  nameML: string;
  icon: string;
}

export type Language = 'en' | 'ml';

// ─── Digital Token Booking Types ────────────────────────────────────────────

export type SessionType = 'morning' | 'evening';

export type TokenStatus = 'booked' | 'arrived' | 'serving' | 'done' | 'skipped' | 'cancelled';

export type PatientType = 'new' | 'followup';

export type BookingSource = 'website' | 'phone' | 'walkin';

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
  booking_source: BookingSource;
  status: TokenStatus;
  priority_order?: number; // Lower comes earlier when moved up
  arrived_at?: string;
  serving_started_at?: string;
  done_at?: string;
  estimated_time: string; // e.g. "10:15 AM"
  skipped_at?: string;
  previous_status?: TokenStatus; // For undo on skip/done
  created_at: string;
  updated_at: string;
}

export interface SessionSettings {
  max_tokens_per_doctor: number; // default: 30
  walkin_reserve_percent: number; // default: 30%
  cutoff_minutes_before_end: number; // default: 60 min (1 hour before session ends)
  new_patient_consult_min: number; // default: 12 min
  followup_consult_min: number; // default: 7 min
  skip_wait_minutes: number; // default: 15 min
  holiday_dates: string[]; // Custom clinic holidays YYYY-MM-DD
  is_paused: boolean;
  delay_message?: string;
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
  arrived_tokens: number;
  is_paused: boolean;
  delay_message?: string;
}

// ─── Staff, Patients, Notes & Audit Types ───────────────────────────────────

export type StaffRole = 'owner' | 'receptionist' | 'doctor';

export interface StaffUser {
  id: string;
  email: string;
  name: string;
  role: StaffRole;
  doctor_id?: string; // Required when role === 'doctor'
  password_hash: string; // scrypt salt:hash (never sent to client)
  active: boolean;
  last_login_at?: string;
  created_at: string;
}

export interface PublicStaffUser {
  id: string;
  email: string;
  name: string;
  role: StaffRole;
  doctor_id?: string;
  active: boolean;
  last_login_at?: string;
  created_at: string;
}

export interface SessionPayload {
  userId: string;
  email: string;
  name: string;
  role: StaffRole;
  doctorId?: string;
  issuedAt: number;
  lastActivity: number;
}

export interface PatientNote {
  id: string;
  patient_phone: string;
  patient_name: string;
  doctor_id: string;
  doctor_name: string;
  token_id?: string;
  note: string;
  followup_date?: string; // YYYY-MM-DD
  created_at: string;
  updated_at: string;
}

export interface AuditLog {
  id: string;
  actor_id: string;
  actor_email: string;
  actor_name: string;
  actor_role: StaffRole;
  action: string;
  target_type: string;
  target_id?: string;
  details: string;
  ip_address?: string;
  created_at: string;
}
