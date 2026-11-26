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
  name: string;
  qualifications: string;
  isLead: boolean;
  nameML: string;
}

export interface Condition {
  name: string;
  nameML: string;
  icon: string;
}

export type Language = 'en' | 'ml';
