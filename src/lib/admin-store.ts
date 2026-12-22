import crypto from 'crypto';
import { getClinicDb } from './clinic-db';
import { hashPassword, toPublicStaffUser } from './auth';
import {
  PatientNote,
  PublicStaffUser,
  SessionPayload,
  StaffRole,
  SymptomSubmission,
  TokenBooking,
} from './types';
import { isValidDateString, isValidEmail, normalizeIndianPhone, sanitizeText } from './sanitize';
import { formatISTDate, getISTDate, getTodayISTString } from './tokens';

// ─── Dashboard Metrics & 7-Day Visits Chart ─────────────────────────────────

export function getDashboardSummary(session: SessionPayload) {
  const db = getClinicDb();
  const today = getTodayISTString();

  // Scope tokens for doctor role
  const scopedTokens =
    session.role === 'doctor' && session.doctorId
      ? db.tokens.filter(t => t.doctor_id === session.doctorId)
      : db.tokens;

  const todayTokens = scopedTokens.filter(t => t.date === today);

  const stats = {
    booked: todayTokens.filter(t => t.status !== 'cancelled').length,
    serving: todayTokens.filter(t => t.status === 'serving').length,
    waiting: todayTokens.filter(t => t.status === 'booked' || t.status === 'arrived').length,
    done: todayTokens.filter(t => t.status === 'done').length,
    skipped: todayTokens.filter(t => t.status === 'skipped').length,
    cancelled: todayTokens.filter(t => t.status === 'cancelled').length,
    walkins: todayTokens.filter(t => t.is_walkin && t.status !== 'cancelled').length,
    newSymptoms:
      session.role === 'doctor'
        ? 0
        : db.symptomSubmissions.filter(s => s.status === 'new').length,
    unreadChats: db.chatSessions.reduce((sum, s) => sum + (s.unread_count || 0), 0),
  };

  const doctorsToShow =
    session.role === 'doctor' && session.doctorId
      ? db.doctors.filter(d => d.id === session.doctorId)
      : db.doctors.filter(d => d.active);

  const doctorQueues = doctorsToShow.map(doc => {
    const docTokens = todayTokens.filter(t => t.doctor_id === doc.id && t.status !== 'cancelled');
    const servingToken = docTokens.find(t => t.status === 'serving');
    return {
      doctorId: doc.id,
      doctorName: doc.name,
      qualifications: doc.qualifications,
      nowServing: servingToken ? servingToken.token_number : null,
      nowServingPatient: servingToken ? servingToken.patient_name : null,
      waiting: docTokens.filter(t => t.status === 'booked' || t.status === 'arrived').length,
      done: docTokens.filter(t => t.status === 'done').length,
      total: docTokens.length,
    };
  });

  // Last 7 days visits chart
  const istNow = getISTDate();
  const last7Days: Array<{ date: string; label: string; total: number; done: number }> = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(istNow.getTime() - i * 24 * 3600000);
    const dateStr = formatISTDate(d);
    const label = d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric' });
    const dayList = scopedTokens.filter(t => t.date === dateStr && t.status !== 'cancelled');
    last7Days.push({
      date: dateStr,
      label,
      total: dayList.length,
      done: dayList.filter(t => t.status === 'done').length,
    });
  }

  return { today, stats, doctorQueues, last7Days };
}

// ─── Patients Directory, History, Notes & Follow-ups ────────────────────────

export interface PatientRecord {
  phone: string;
  name: string;
  age: number;
  lastVisitDate: string;
  totalVisits: number;
  nextFollowupDate?: string;
  tokens: TokenBooking[];
  symptoms: SymptomSubmission[];
  notes: PatientNote[];
}

export function getPatientsDirectory(params: {
  session: SessionPayload;
  query?: string;
  followupsDueThisWeek?: boolean;
}): PatientRecord[] {
  const { session, query = '', followupsDueThisWeek = false } = params;
  const db = getClinicDb();
  const q = query.trim().toLowerCase();

  // For doctor role: only patients who have a token or note with this doctor
  const allowedPhonesForDoctor = new Set<string>();
  if (session.role === 'doctor' && session.doctorId) {
    db.tokens
      .filter(t => t.doctor_id === session.doctorId)
      .forEach(t => allowedPhonesForDoctor.add(t.phone));
    db.patientNotes
      .filter(n => n.doctor_id === session.doctorId)
      .forEach(n => allowedPhonesForDoctor.add(n.patient_phone));
  }

  const map = new Map<string, PatientRecord>();

  const ensurePatient = (phone: string, name: string, age: number, dateStr: string): PatientRecord => {
    const clean = normalizeIndianPhone(phone) || phone;
    let rec = map.get(clean);
    if (!rec) {
      rec = {
        phone: clean,
        name,
        age,
        lastVisitDate: dateStr,
        totalVisits: 0,
        tokens: [],
        symptoms: [],
        notes: [],
      };
      map.set(clean, rec);
    } else if (dateStr > rec.lastVisitDate) {
      rec.lastVisitDate = dateStr;
      if (name) rec.name = name;
      if (age) rec.age = age;
    }
    return rec;
  };

  for (const t of db.tokens) {
    if (session.role === 'doctor' && session.doctorId && !allowedPhonesForDoctor.has(t.phone)) continue;
    const rec = ensurePatient(t.phone, t.patient_name, t.age, t.date);
    rec.tokens.push(t);
    if (t.status !== 'cancelled') rec.totalVisits += 1;
  }

  // Only include symptom submissions for Owner & Receptionist (or matched doctor patients)
  for (const s of db.symptomSubmissions) {
    const phone = normalizeIndianPhone(s.phone) || s.phone;
    if (session.role === 'doctor' && !allowedPhonesForDoctor.has(phone)) continue;
    const rec = ensurePatient(phone, s.name, s.age, s.created_at.slice(0, 10));
    rec.symptoms.push(s);
  }

  // Doctor notes: strictly hidden from receptionist!
  if (session.role === 'owner' || session.role === 'doctor') {
    for (const n of db.patientNotes) {
      if (session.role === 'doctor' && session.doctorId && n.doctor_id !== session.doctorId) continue;
      const rec = map.get(n.patient_phone);
      if (rec) {
        rec.notes.push(n);
        if (n.followup_date && (!rec.nextFollowupDate || n.followup_date > rec.nextFollowupDate)) {
          rec.nextFollowupDate = n.followup_date;
        }
      }
    }
  } else {
    // Receptionist can still see upcoming follow-up dates without clinical note text
    for (const n of db.patientNotes) {
      const rec = map.get(n.patient_phone);
      if (rec && n.followup_date && (!rec.nextFollowupDate || n.followup_date > rec.nextFollowupDate)) {
        rec.nextFollowupDate = n.followup_date;
      }
    }
  }

  let list = Array.from(map.values());

  if (q) {
    list = list.filter(
      p => p.name.toLowerCase().includes(q) || p.phone.includes(q)
    );
  }

  if (followupsDueThisWeek) {
    const today = getTodayISTString();
    const ist = getISTDate();
    const weekEnd = formatISTDate(new Date(ist.getTime() + 7 * 24 * 3600000));
    list = list.filter(
      p => p.nextFollowupDate && p.nextFollowupDate >= today && p.nextFollowupDate <= weekEnd
    );
  }

  return list.sort((a, b) => b.lastVisitDate.localeCompare(a.lastVisitDate));
}

export function addPatientClinicalNote(params: {
  session: SessionPayload;
  patientPhone: string;
  patientName: string;
  tokenId?: string;
  note: string;
  followupDate?: string;
}): PatientNote {
  const { session, patientPhone, patientName, tokenId, note, followupDate } = params;
  const cleanPhone = normalizeIndianPhone(patientPhone) || sanitizeText(patientPhone, 20);
  const cleanNote = sanitizeText(note, 2000);
  if (!cleanPhone || !cleanNote) {
    throw new Error('Patient phone and clinical note are required.');
  }
  if (followupDate && !isValidDateString(followupDate)) {
    throw new Error('Invalid follow-up date format.');
  }

  const db = getClinicDb();
  const doctorId = session.doctorId || 'dr-vivek';
  const doc = db.doctors.find(d => d.id === doctorId);
  const nowIso = new Date().toISOString();

  const entry: PatientNote = {
    id: crypto.randomUUID(),
    patient_phone: cleanPhone,
    patient_name: sanitizeText(patientName, 80) || 'Patient',
    doctor_id: doctorId,
    doctor_name: doc?.name || session.name,
    token_id: tokenId ? sanitizeText(tokenId, 80) : undefined,
    note: cleanNote,
    followup_date: followupDate || undefined,
    created_at: nowIso,
    updated_at: nowIso,
  };
  db.patientNotes.unshift(entry);
  return entry;
}

export function deletePatientDataByPhone(phone: string): {
  deletedTokens: number;
  deletedSymptoms: number;
  deletedNotes: number;
  deletedChats: number;
} {
  const clean = normalizeIndianPhone(phone) || phone;
  const db = getClinicDb();

  const prevTokens = db.tokens.length;
  db.tokens = db.tokens.filter(t => t.phone !== clean);

  const prevSymptoms = db.symptomSubmissions.length;
  db.symptomSubmissions = db.symptomSubmissions.filter(s => (normalizeIndianPhone(s.phone) || s.phone) !== clean);

  const prevNotes = db.patientNotes.length;
  db.patientNotes = db.patientNotes.filter(n => n.patient_phone !== clean);

  const matchingSessionIds = new Set(
    db.chatSessions.filter(c => (normalizeIndianPhone(c.visitor_phone) || c.visitor_phone) === clean).map(c => c.id)
  );
  const prevChats = db.chatSessions.length;
  db.chatSessions = db.chatSessions.filter(c => !matchingSessionIds.has(c.id));
  db.chatMessages = db.chatMessages.filter(m => !matchingSessionIds.has(m.session_id));

  return {
    deletedTokens: prevTokens - db.tokens.length,
    deletedSymptoms: prevSymptoms - db.symptomSubmissions.length,
    deletedNotes: prevNotes - db.patientNotes.length,
    deletedChats: prevChats - db.chatSessions.length,
  };
}

// ─── Staff Account Management (Owner Only) ──────────────────────────────────

export function listStaffAccounts(): PublicStaffUser[] {
  return getClinicDb().staffUsers.map(toPublicStaffUser);
}

export function createStaffAccount(params: {
  email: string;
  name: string;
  role: StaffRole;
  doctorId?: string;
  password: string;
}): PublicStaffUser {
  const db = getClinicDb();
  const email = params.email.trim().toLowerCase();
  if (!isValidEmail(email)) throw new Error('Please enter a valid email address.');
  if (db.staffUsers.some(u => u.email === email)) {
    throw new Error('A staff account with this email already exists.');
  }
  const name = sanitizeText(params.name, 80);
  if (!name) throw new Error('Staff name is required.');
  if (params.password.length < 8) {
    throw new Error('Password must be at least 8 characters.');
  }
  if (params.role === 'doctor' && !params.doctorId) {
    throw new Error('Please select a doctor profile for Doctor role accounts.');
  }

  const staff = {
    id: crypto.randomUUID(),
    email,
    name,
    role: params.role,
    doctor_id: params.role === 'doctor' ? params.doctorId : undefined,
    password_hash: hashPassword(params.password),
    active: true,
    created_at: new Date().toISOString(),
  };
  db.staffUsers.push(staff);
  return toPublicStaffUser(staff);
}

export function updateStaffAccount(
  staffId: string,
  updates: { active?: boolean; role?: StaffRole; doctorId?: string; newPassword?: string },
  currentActorId: string
): PublicStaffUser {
  const db = getClinicDb();
  const staff = db.staffUsers.find(u => u.id === staffId);
  if (!staff) throw new Error('Staff account not found.');

  if (staff.id === currentActorId && updates.active === false) {
    throw new Error('You cannot disable your own Owner account.');
  }

  if (updates.active !== undefined) staff.active = Boolean(updates.active);
  if (updates.role) {
    staff.role = updates.role;
    staff.doctor_id = updates.role === 'doctor' ? updates.doctorId || staff.doctor_id : undefined;
  } else if (updates.doctorId !== undefined && staff.role === 'doctor') {
    staff.doctor_id = updates.doctorId;
  }

  if (updates.newPassword) {
    if (updates.newPassword.length < 8) {
      throw new Error('New password must be at least 8 characters.');
    }
    staff.password_hash = hashPassword(updates.newPassword);
  }

  return toPublicStaffUser(staff);
}

// ─── Reports & Analytics (Owner Only) ───────────────────────────────────────

export function generateClinicReports(period: 'daily' | 'weekly' | 'monthly' = 'weekly') {
  const db = getClinicDb();
  const ist = getISTDate();
  const daysBack = period === 'daily' ? 0 : period === 'weekly' ? 6 : 29;
  const startDate = formatISTDate(new Date(ist.getTime() - daysBack * 24 * 3600000));
  const endDate = getTodayISTString();

  const relevant = db.tokens.filter(t => t.date >= startDate && t.date <= endDate);

  const booked = relevant.length;
  const done = relevant.filter(t => t.status === 'done').length;
  const skipped = relevant.filter(t => t.status === 'skipped').length;
  const cancelled = relevant.filter(t => t.status === 'cancelled').length;
  const activeCount = booked - cancelled;
  const noShowRate = activeCount > 0 ? Math.round((skipped / activeCount) * 100) : 0;

  // Busiest day of week & session
  const dayCounts: Record<string, number> = {};
  let morningCount = 0;
  let eveningCount = 0;
  let waitTotalMin = 0;
  let waitSamples = 0;

  for (const t of relevant) {
    if (t.status === 'cancelled') continue;
    const [y, m, d] = t.date.split('-').map(Number);
    const weekday = new Date(y, m - 1, d).toLocaleDateString('en-IN', { weekday: 'long' });
    dayCounts[weekday] = (dayCounts[weekday] || 0) + 1;

    if (t.session === 'morning') morningCount += 1;
    else eveningCount += 1;

    if (t.arrived_at && t.serving_started_at) {
      const diff = (new Date(t.serving_started_at).getTime() - new Date(t.arrived_at).getTime()) / 60000;
      if (diff >= 0 && diff <= 240) {
        waitTotalMin += diff;
        waitSamples += 1;
      }
    }
  }

  const busiestDay =
    Object.entries(dayCounts).sort((a, b) => b[1] - a[1])[0]?.[0] || 'N/A';
  const busiestSession =
    morningCount === 0 && eveningCount === 0
      ? 'N/A'
      : morningCount >= eveningCount
      ? `Morning (${morningCount})`
      : `Evening (${eveningCount})`;
  const averageWaitMin = waitSamples > 0 ? Math.round(waitTotalMin / waitSamples) : 10;

  // Per-doctor breakdown
  const byDoctor = db.doctors.map(doc => {
    const list = relevant.filter(t => t.doctor_id === doc.id);
    return {
      doctorId: doc.id,
      doctorName: doc.name,
      booked: list.length,
      done: list.filter(t => t.status === 'done').length,
      skipped: list.filter(t => t.status === 'skipped').length,
      cancelled: list.filter(t => t.status === 'cancelled').length,
    };
  });

  // Daily breakdown rows
  const dailyMap = new Map<string, { date: string; booked: number; done: number; skipped: number; cancelled: number }>();
  for (let i = daysBack; i >= 0; i--) {
    const dStr = formatISTDate(new Date(ist.getTime() - i * 24 * 3600000));
    dailyMap.set(dStr, { date: dStr, booked: 0, done: 0, skipped: 0, cancelled: 0 });
  }
  for (const t of relevant) {
    const row = dailyMap.get(t.date);
    if (!row) continue;
    row.booked += 1;
    if (t.status === 'done') row.done += 1;
    if (t.status === 'skipped') row.skipped += 1;
    if (t.status === 'cancelled') row.cancelled += 1;
  }

  return {
    period,
    startDate,
    endDate,
    summary: {
      booked,
      done,
      skipped,
      cancelled,
      noShowRate,
      busiestDay,
      busiestSession,
      averageWaitMin,
    },
    byDoctor,
    dailyRows: Array.from(dailyMap.values()),
  };
}
