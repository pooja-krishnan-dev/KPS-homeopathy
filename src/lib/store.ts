// ─── In-Memory Store (Supabase-ready) ───────────────────────────────────────
// This local store is used for development. Replace with Supabase client calls
// when connecting to a real Supabase project.

import { SymptomSubmission, ChatSession, ChatMessage } from './types';

// In-memory arrays (server-side only, persist across API calls during dev)
const symptomSubmissions: SymptomSubmission[] = [];
const chatSessions: ChatSession[] = [];
const chatMessages: ChatMessage[] = [];

// ─── Symptom Submissions ────────────────────────────────────────────────────

export function addSubmission(data: Omit<SymptomSubmission, 'id' | 'status' | 'created_at'>): SymptomSubmission {
  const submission: SymptomSubmission = {
    ...data,
    id: crypto.randomUUID(),
    status: 'new',
    created_at: new Date().toISOString(),
  };
  symptomSubmissions.unshift(submission);
  return submission;
}

export function getSubmissions(): SymptomSubmission[] {
  return [...symptomSubmissions];
}

export function getSubmissionById(id: string): SymptomSubmission | undefined {
  return symptomSubmissions.find(s => s.id === id);
}

export function updateSubmissionStatus(id: string, status: SymptomSubmission['status']): boolean {
  const sub = symptomSubmissions.find(s => s.id === id);
  if (sub) { sub.status = status; return true; }
  return false;
}

// ─── Chat Sessions ──────────────────────────────────────────────────────────

export function createChatSession(name: string, phone: string): ChatSession {
  const session: ChatSession = {
    id: crypto.randomUUID(),
    visitor_name: name,
    visitor_phone: phone,
    status: 'active',
    created_at: new Date().toISOString(),
  };
  chatSessions.unshift(session);
  return session;
}

export function getChatSessions(): ChatSession[] {
  return [...chatSessions];
}

export function getChatSessionById(id: string): ChatSession | undefined {
  return chatSessions.find(s => s.id === id);
}

// ─── Chat Messages ──────────────────────────────────────────────────────────

export function addChatMessage(sessionId: string, sender: 'visitor' | 'doctor', message: string): ChatMessage {
  const msg: ChatMessage = {
    id: crypto.randomUUID(),
    session_id: sessionId,
    sender,
    message,
    created_at: new Date().toISOString(),
  };
  chatMessages.push(msg);
  return msg;
}

export function getMessagesBySession(sessionId: string): ChatMessage[] {
  return chatMessages.filter(m => m.session_id === sessionId);
}

export function getAllMessages(): ChatMessage[] {
  return [...chatMessages];
}
