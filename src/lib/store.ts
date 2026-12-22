import { SymptomSubmission, ChatSession, ChatMessage, SymptomStatus } from './types';
import { getClinicDb } from './clinic-db';
import { getClinicStatus } from './clinicHours';
import { normalizeIndianPhone, sanitizeText } from './sanitize';

// ─── Symptom Submissions ────────────────────────────────────────────────────

export function addSubmission(
  data: Omit<SymptomSubmission, 'id' | 'status' | 'created_at'>
): SymptomSubmission {
  const db = getClinicDb();
  const nowIso = new Date().toISOString();
  const submission: SymptomSubmission = {
    name: sanitizeText(data.name, 80),
    age: Math.max(0, Math.min(120, Number(data.age) || 0)),
    phone: normalizeIndianPhone(data.phone) || sanitizeText(data.phone, 20),
    condition: sanitizeText(data.condition, 120),
    symptoms: sanitizeText(data.symptoms, 1200),
    duration: sanitizeText(data.duration, 80),
    preferred_doctor: sanitizeText(data.preferred_doctor || '', 80),
    preferred_time: sanitizeText(data.preferred_time || '', 80),
    consent: Boolean(data.consent),
    id: crypto.randomUUID(),
    status: 'new',
    assigned_doctor_id: '',
    internal_notes: '',
    created_at: nowIso,
    updated_at: nowIso,
  };
  db.symptomSubmissions.unshift(submission);
  return submission;
}

export function getSubmissions(): SymptomSubmission[] {
  return [...getClinicDb().symptomSubmissions];
}

export function getSubmissionById(id: string): SymptomSubmission | undefined {
  return getClinicDb().symptomSubmissions.find(s => s.id === id);
}

export function updateSubmissionStatus(id: string, status: SymptomStatus): boolean {
  const sub = getSubmissionById(id);
  if (sub) {
    sub.status = status;
    sub.updated_at = new Date().toISOString();
    return true;
  }
  return false;
}

export function updateSubmissionAdmin(
  id: string,
  updates: {
    status?: SymptomStatus;
    assigned_doctor_id?: string;
    internal_notes?: string;
  }
): SymptomSubmission | null {
  const sub = getSubmissionById(id);
  if (!sub) return null;
  if (updates.status) sub.status = updates.status;
  if (updates.assigned_doctor_id !== undefined) {
    sub.assigned_doctor_id = sanitizeText(updates.assigned_doctor_id, 60);
  }
  if (updates.internal_notes !== undefined) {
    sub.internal_notes = sanitizeText(updates.internal_notes, 1000);
  }
  sub.updated_at = new Date().toISOString();
  return sub;
}

// ─── Chat Sessions ──────────────────────────────────────────────────────────

export function createChatSession(name: string, phone: string): ChatSession {
  const db = getClinicDb();
  const nowIso = new Date().toISOString();
  const clinicStatus = getClinicStatus();
  const session: ChatSession = {
    id: crypto.randomUUID(),
    visitor_name: sanitizeText(name, 80) || 'Visitor',
    visitor_phone: normalizeIndianPhone(phone) || sanitizeText(phone, 20),
    status: 'active',
    unread_count: 0,
    arrived_in_hours: clinicStatus.isOpen,
    last_message_at: nowIso,
    created_at: nowIso,
  };
  db.chatSessions.unshift(session);
  return session;
}

export function getChatSessions(): ChatSession[] {
  return [...getClinicDb().chatSessions].sort(
    (a, b) => new Date(b.last_message_at || b.created_at).getTime() - new Date(a.last_message_at || a.created_at).getTime()
  );
}

export function getChatSessionById(id: string): ChatSession | undefined {
  return getClinicDb().chatSessions.find(s => s.id === id);
}

export function updateChatSessionStatus(id: string, status: ChatSession['status']): ChatSession | null {
  const session = getChatSessionById(id);
  if (!session) return null;
  session.status = status;
  if (status === 'resolved' || status === 'closed') {
    session.unread_count = 0;
  }
  return session;
}

export function markChatSessionRead(id: string): void {
  const session = getChatSessionById(id);
  if (session) {
    session.unread_count = 0;
  }
}

// ─── Chat Messages ──────────────────────────────────────────────────────────

export function addChatMessage(
  sessionId: string,
  sender: 'visitor' | 'doctor',
  message: string,
  senderName?: string
): ChatMessage {
  const db = getClinicDb();
  const cleanMessage = sanitizeText(message, 1500);
  const nowIso = new Date().toISOString();
  const msg: ChatMessage = {
    id: crypto.randomUUID(),
    session_id: sessionId,
    sender,
    sender_name: senderName ? sanitizeText(senderName, 80) : undefined,
    message: cleanMessage,
    created_at: nowIso,
  };
  db.chatMessages.push(msg);

  const session = getChatSessionById(sessionId);
  if (session) {
    session.last_message_at = nowIso;
    if (sender === 'visitor') {
      session.unread_count = (session.unread_count || 0) + 1;
      if (session.status === 'resolved') session.status = 'active';
    } else {
      session.unread_count = 0;
    }
  }
  return msg;
}

export function getMessagesBySession(sessionId: string): ChatMessage[] {
  return getClinicDb().chatMessages.filter(m => m.session_id === sessionId);
}

export function getAllMessages(): ChatMessage[] {
  return [...getClinicDb().chatMessages];
}
