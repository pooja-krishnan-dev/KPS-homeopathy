import {
  Doctor,
  TokenBooking,
  TokenStatus,
  SessionType,
  SessionSettings,
  QueueStatus,
  PatientType,
  BookingSource,
  LeaveRange,
} from './types';
import { getClinicDb } from './clinic-db';
import { isValidIndianPhone, normalizeIndianPhone, sanitizeText } from './sanitize';

// ─── Time & Date Utilities (Asia/Kolkata) ───────────────────────────────────

export function getISTDate(): Date {
  const now = new Date();
  const utc = now.getTime() + now.getTimezoneOffset() * 60000;
  return new Date(utc + 5.5 * 3600000);
}

export function formatISTDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getTodayISTString(): string {
  return formatISTDate(getISTDate());
}

export function isHolidayDate(dateString: string): boolean {
  const [y, m, d] = dateString.split('-').map(Number);
  if (!y || !m || !d) return false;
  const checkDate = new Date(y, m - 1, d);
  if (checkDate.getDay() === 0) return true; // Sunday
  const db = getClinicDb();
  return db.settings.holiday_dates.includes(dateString);
}

export function isDoctorOnLeave(doctor: Doctor, dateString: string): boolean {
  if (doctor.on_leave_dates.includes(dateString)) return true;
  if (doctor.leave_ranges) {
    return doctor.leave_ranges.some(r => dateString >= r.start && dateString <= r.end);
  }
  return false;
}

/** Returns the next 8 booking dates starting from today. Sundays & custom holidays are marked isSunday/isHoliday. */
export function getBookingDates(): Array<{
  dateString: string;
  displayDate: string;
  dayName: string;
  isSunday: boolean;
  isHoliday: boolean;
  isToday: boolean;
}> {
  const ist = getISTDate();
  const db = getClinicDb();
  const dates = [];

  for (let i = 0; i < 8; i++) {
    const d = new Date(ist.getTime() + i * 24 * 3600000);
    const day = d.getDay();
    const dateString = formatISTDate(d);
    const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const isCustomHoliday = db.settings.holiday_dates.includes(dateString);

    dates.push({
      dateString,
      displayDate: `${d.getDate()} ${months[d.getMonth()]}`,
      dayName: dayNames[day],
      isSunday: day === 0 || isCustomHoliday,
      isHoliday: day === 0 || isCustomHoliday,
      isToday: i === 0,
    });
  }

  return dates;
}

/** Check if booking is closed for a session today (configurable cut-off minutes before session ends) */
export function isSessionClosedForDate(dateString: string, session: SessionType): {
  isClosed: boolean;
  reason?: string;
} {
  const today = getTodayISTString();
  if (dateString < today) {
    return { isClosed: true, reason: 'Past date' };
  }

  if (isHolidayDate(dateString)) {
    return { isClosed: true, reason: 'Clinic holiday' };
  }

  if (dateString > today) {
    return { isClosed: false };
  }

  const db = getClinicDb();
  const cutoffMin = db.settings.cutoff_minutes_before_end ?? 60;
  const ist = getISTDate();
  const minutes = ist.getHours() * 60 + ist.getMinutes();

  if (session === 'morning') {
    const morningEnd = 13 * 60 + 30;
    if (minutes >= morningEnd - cutoffMin) {
      return { isClosed: true, reason: 'Morning booking closed for today' };
    }
  } else {
    const eveningEnd = 19 * 60 + 30;
    if (minutes >= eveningEnd - cutoffMin) {
      return { isClosed: true, reason: 'Evening booking closed for today' };
    }
  }

  return { isClosed: false };
}

// ─── Slot Availability & Capacity ───────────────────────────────────────────

export function getSessionCapacity(isWalkin: boolean = false) {
  const db = getClinicDb();
  const total = db.settings.max_tokens_per_doctor;
  const walkinReserve = Math.round((total * db.settings.walkin_reserve_percent) / 100);
  const onlineMax = Math.max(0, total - walkinReserve);
  return {
    total,
    onlineMax,
    walkinReserve,
    allowedLimit: isWalkin ? total : onlineMax,
  };
}

export function sortQueueBookings(bookings: TokenBooking[]): TokenBooking[] {
  return [...bookings].sort((a, b) => {
    const pa = a.priority_order ?? a.token_number * 100;
    const pb = b.priority_order ?? b.token_number * 100;
    if (pa !== pb) return pa - pb;
    return a.token_number - b.token_number;
  });
}

export function getBookingsFor(
  doctorId: string,
  date: string,
  session: SessionType,
  includeCancelled = false
): TokenBooking[] {
  const db = getClinicDb();
  const filtered = db.tokens.filter(
    t =>
      t.doctor_id === doctorId &&
      t.date === date &&
      t.session === session &&
      (includeCancelled || t.status !== 'cancelled')
  );
  return sortQueueBookings(filtered);
}

export function getAvailableTokensCount(doctorId: string, date: string, session: SessionType): {
  remaining: number;
  total: number;
  isFull: boolean;
} {
  const capacity = getSessionCapacity(false);
  const existing = getBookingsFor(doctorId, date, session, false);
  const remaining = Math.max(0, capacity.onlineMax - existing.length);
  return {
    remaining,
    total: capacity.onlineMax,
    isFull: remaining <= 0,
  };
}

// ─── Consultation Estimation Algorithm ──────────────────────────────────────

export function calculateEstimatedTime(
  session: SessionType,
  queueIndex: number,
  patientType: PatientType
): string {
  const db = getClinicDb();
  const baseMinutes = session === 'morning' ? 9 * 60 + 30 : 15 * 60 + 30;
  const avgPerPatient =
    patientType === 'followup'
      ? Math.max(5, Math.round((db.settings.new_patient_consult_min + db.settings.followup_consult_min) / 2))
      : db.settings.new_patient_consult_min || 10;
  const estimatedMin = baseMinutes + queueIndex * avgPerPatient;

  const h = Math.floor(estimatedMin / 60);
  const m = estimatedMin % 60;
  const ampm = h >= 12 ? 'PM' : 'AM';
  const displayH = h % 12 === 0 ? 12 : h % 12;
  const displayM = String(m).padStart(2, '0');

  return `${displayH}:${displayM} ${ampm}`;
}

// ─── Booking Actions ────────────────────────────────────────────────────────

export function countActiveBookingsByPhone(phone: string): number {
  const cleanPhone = normalizeIndianPhone(phone);
  const today = getTodayISTString();
  const db = getClinicDb();
  return db.tokens.filter(
    t =>
      t.phone === cleanPhone &&
      t.date >= today &&
      (t.status === 'booked' || t.status === 'arrived' || t.status === 'serving')
  ).length;
}

export function assignDoctorIfAny(date: string, session: SessionType, preferredDoctorId: string): Doctor {
  const db = getClinicDb();
  const activeDoctors = db.doctors.filter(
    d => d.active && !isDoctorOnLeave(d, date)
  );

  if (activeDoctors.length === 0) {
    throw new Error('No doctors available on this date.');
  }

  if (preferredDoctorId && preferredDoctorId !== 'any') {
    const doc = activeDoctors.find(d => d.id === preferredDoctorId);
    if (!doc) throw new Error('Selected doctor is on leave or unavailable.');
    return doc;
  }

  let minCount = Infinity;
  let chosenDoc = activeDoctors[0];

  for (const doc of activeDoctors) {
    const bookings = getBookingsFor(doc.id, date, session, false);
    if (bookings.length < minCount) {
      minCount = bookings.length;
      chosenDoc = doc;
    }
  }

  return chosenDoc;
}

export function createTokenBooking(params: {
  doctorId: string;
  date: string;
  session: SessionType;
  patientName: string;
  phone: string;
  age: number;
  patientType: PatientType;
  reason?: string;
  isWalkin?: boolean;
  bookingSource?: BookingSource;
}): TokenBooking {
  const { date, session, age, patientType, isWalkin = false } = params;
  const patientName = sanitizeText(params.patientName, 80);
  const reason = sanitizeText(params.reason || '', 300);

  if (!patientName) {
    throw new Error('Patient name is required.');
  }

  const cleanPhone = normalizeIndianPhone(params.phone);
  if (!isValidIndianPhone(cleanPhone)) {
    throw new Error('Please enter a valid 10-digit Indian mobile number.');
  }

  const [y, m, d] = date.split('-').map(Number);
  const checkDate = new Date(y, m - 1, d);
  if (checkDate.getDay() === 0) {
    throw new Error('Sunday is a clinic holiday. Token booking is not available.');
  }

  const db = getClinicDb();
  if (!isWalkin && db.settings.holiday_dates.includes(date)) {
    throw new Error('Selected date is a clinic holiday. Token booking is not available.');
  }

  if (!isWalkin) {
    const closedStatus = isSessionClosedForDate(date, session);
    if (closedStatus.isClosed) {
      throw new Error(closedStatus.reason || 'Booking is closed for this session.');
    }

    if (countActiveBookingsByPhone(cleanPhone) >= 2) {
      throw new Error('You already have 2 active token bookings. Please complete or cancel an existing booking first.');
    }
  }

  const doctor = assignDoctorIfAny(date, session, params.doctorId);

  // Check ALL non-cancelled + cancelled for atomic token numbering so numbers never collide
  const allForSlot = getBookingsFor(doctor.id, date, session, true);
  const activeBookings = allForSlot.filter(b => b.status !== 'cancelled');
  const capacity = getSessionCapacity(isWalkin);

  if (activeBookings.length >= capacity.allowedLimit) {
    throw new Error(`This session is fully booked for ${doctor.name}.`);
  }

  const highestToken = allForSlot.reduce((max, b) => Math.max(max, b.token_number), 0);
  const tokenNumber = highestToken + 1;
  const maxPriority = activeBookings.reduce((max, b) => Math.max(max, b.priority_order ?? b.token_number * 100), 0);
  const priorityOrder = Math.max(tokenNumber * 100, maxPriority + 100);

  const estimatedTime = calculateEstimatedTime(session, activeBookings.length, patientType);
  const source: BookingSource = params.bookingSource || (isWalkin ? 'walkin' : 'website');
  const nowIso = new Date().toISOString();

  const newBooking: TokenBooking = {
    id: crypto.randomUUID(),
    token_number: tokenNumber,
    doctor_id: doctor.id,
    doctor_name: doctor.name,
    date,
    session,
    patient_name: patientName,
    phone: cleanPhone,
    age: Math.max(0, Math.min(120, Number(age) || 0)),
    patient_type: patientType,
    reason,
    is_walkin: isWalkin,
    booking_source: source,
    status: 'booked',
    priority_order: priorityOrder,
    estimated_time: estimatedTime,
    created_at: nowIso,
    updated_at: nowIso,
  };

  db.tokens.push(newBooking);
  return newBooking;
}

export function getTokenById(id: string): TokenBooking | undefined {
  return getClinicDb().tokens.find(t => t.id === id);
}

export function findTokensByPhoneOrNumber(phoneOrNumber: string): TokenBooking[] {
  const clean = phoneOrNumber.replace(/\D/g, '');
  return getClinicDb().tokens.filter(
    t => (clean.length === 10 && t.phone === clean) || t.id.includes(phoneOrNumber) || String(t.token_number) === phoneOrNumber
  );
}

export function cancelTokenBooking(id: string): TokenBooking {
  const token = getTokenById(id);
  if (!token) throw new Error('Token not found.');
  if (token.status === 'done' || token.status === 'serving') {
    throw new Error('Cannot cancel a token that is currently serving or completed.');
  }

  token.previous_status = token.status;
  token.status = 'cancelled';
  token.updated_at = new Date().toISOString();
  return token;
}

export function rescheduleTokenBooking(id: string, newDate: string, newSession: SessionType): TokenBooking {
  const token = getTokenById(id);
  if (!token) throw new Error('Token not found.');
  if (token.status !== 'booked' && token.status !== 'arrived') {
    throw new Error('Only active unserved tokens can be rescheduled.');
  }

  token.previous_status = token.status;
  token.status = 'cancelled';
  token.updated_at = new Date().toISOString();

  return createTokenBooking({
    doctorId: token.doctor_id,
    date: newDate,
    session: newSession,
    patientName: token.patient_name,
    phone: token.phone,
    age: token.age,
    patientType: token.patient_type,
    reason: token.reason,
    isWalkin: token.is_walkin,
    bookingSource: token.booking_source,
  });
}

// ─── Queue Management & Reception Actions ───────────────────────────────────

export function getQueueStatus(doctorId: string, date: string, session: SessionType): QueueStatus {
  const db = getClinicDb();
  const doc = db.doctors.find(d => d.id === doctorId);
  const bookings = getBookingsFor(doctorId, date, session, false);

  const currentlyServing = bookings.find(b => b.status === 'serving');
  const completed = bookings.filter(b => b.status === 'done' || b.status === 'skipped');
  const waiting = bookings.filter(b => b.status === 'booked' || b.status === 'arrived');
  const arrived = bookings.filter(b => b.status === 'arrived');

  return {
    doctor_id: doctorId,
    doctor_name: doc?.name || doctorId,
    date,
    session,
    now_serving: currentlyServing ? currentlyServing.token_number : null,
    total_tokens: bookings.length,
    completed_tokens: completed.length,
    waiting_tokens: waiting.length,
    arrived_tokens: arrived.length,
    is_paused: db.settings.is_paused,
    delay_message: db.settings.delay_message || '',
  };
}

export function getPatientQueuePosition(token: TokenBooking): {
  position: number;
  patientsAhead: number;
  nowServing: number | null;
  status: TokenStatus;
  isPaused: boolean;
  delayMessage?: string;
} {
  const db = getClinicDb();
  const bookings = getBookingsFor(token.doctor_id, token.date, token.session, false);
  const serving = bookings.find(b => b.status === 'serving');
  const waitingOrdered = bookings.filter(b => b.status === 'booked' || b.status === 'arrived');
  const myIndex = waitingOrdered.findIndex(b => b.id === token.id);
  const aheadCount = myIndex >= 0 ? myIndex : 0;

  return {
    position: token.token_number,
    patientsAhead: token.status === 'serving' ? 0 : aheadCount + (serving ? 1 : 0),
    nowServing: serving ? serving.token_number : null,
    status: token.status,
    isPaused: db.settings.is_paused,
    delayMessage: db.settings.delay_message,
  };
}

export function receptionCallNext(doctorId: string, date: string, session: SessionType): TokenBooking | null {
  const bookings = getBookingsFor(doctorId, date, session, false);
  const nowIso = new Date().toISOString();

  const currentServing = bookings.find(b => b.status === 'serving');
  if (currentServing) {
    currentServing.previous_status = 'serving';
    currentServing.status = 'done';
    currentServing.done_at = nowIso;
    currentServing.updated_at = nowIso;
  }

  const next = bookings.find(b => b.status === 'arrived' || b.status === 'booked');
  if (next) {
    next.previous_status = next.status;
    next.status = 'serving';
    next.serving_started_at = nowIso;
    next.updated_at = nowIso;
    return next;
  }

  return null;
}

export function receptionMarkArrived(tokenId: string): TokenBooking {
  const token = getTokenById(tokenId);
  if (!token) throw new Error('Token not found');
  if (token.status !== 'booked') {
    throw new Error('Only booked waiting tokens can be marked arrived.');
  }
  const nowIso = new Date().toISOString();
  token.previous_status = token.status;
  token.status = 'arrived';
  token.arrived_at = nowIso;
  token.updated_at = nowIso;
  return token;
}

export function receptionMarkDone(tokenId: string): TokenBooking {
  const token = getTokenById(tokenId);
  if (!token) throw new Error('Token not found');
  const nowIso = new Date().toISOString();
  token.previous_status = token.status;
  token.status = 'done';
  token.done_at = nowIso;
  token.updated_at = nowIso;
  return token;
}

export function receptionSkipPatient(tokenId: string): TokenBooking {
  const token = getTokenById(tokenId);
  if (!token) throw new Error('Token not found');
  const nowIso = new Date().toISOString();
  token.previous_status = token.status;
  token.status = 'skipped';
  token.skipped_at = nowIso;
  token.updated_at = nowIso;
  return token;
}

export function receptionReaddSkipped(tokenId: string): TokenBooking {
  const token = getTokenById(tokenId);
  if (!token) throw new Error('Token not found');
  if (token.status !== 'skipped') {
    throw new Error('Only skipped tokens can be re-added.');
  }
  token.previous_status = 'skipped';
  token.status = 'booked';
  token.skipped_at = undefined;
  token.updated_at = new Date().toISOString();
  return token;
}

export function receptionUndoTokenAction(tokenId: string): TokenBooking {
  const token = getTokenById(tokenId);
  if (!token) throw new Error('Token not found');
  if (token.status !== 'done' && token.status !== 'skipped') {
    throw new Error('Only Done or Skipped tokens can be undone.');
  }
  const restoreTo = token.previous_status && token.previous_status !== token.status ? token.previous_status : 'booked';
  token.status = restoreTo;
  if (restoreTo !== 'skipped') token.skipped_at = undefined;
  if (restoreTo !== 'done') token.done_at = undefined;
  token.updated_at = new Date().toISOString();
  return token;
}

export function receptionMoveUp(tokenId: string): TokenBooking {
  const token = getTokenById(tokenId);
  if (!token) throw new Error('Token not found');
  if (token.status !== 'booked' && token.status !== 'arrived') {
    throw new Error('Only waiting tokens can be moved up.');
  }

  const waiting = getBookingsFor(token.doctor_id, token.date, token.session, false)
    .filter(b => b.status === 'booked' || b.status === 'arrived');

  const idx = waiting.findIndex(b => b.id === tokenId);
  if (idx <= 0) return token; // Already first in waiting queue

  const prev = waiting[idx - 1];
  const myOrder = token.priority_order ?? token.token_number * 100;
  const prevOrder = prev.priority_order ?? prev.token_number * 100;

  token.priority_order = prevOrder;
  prev.priority_order = myOrder === prevOrder ? myOrder + 1 : myOrder;
  token.updated_at = new Date().toISOString();
  prev.updated_at = new Date().toISOString();
  return token;
}

export function toggleQueuePause(isPaused?: boolean, delayMessage?: string): {
  isPaused: boolean;
  delayMessage: string;
} {
  const db = getClinicDb();
  db.settings.is_paused = isPaused !== undefined ? isPaused : !db.settings.is_paused;
  if (delayMessage !== undefined) {
    db.settings.delay_message = sanitizeText(delayMessage, 200);
  } else if (!db.settings.is_paused) {
    db.settings.delay_message = '';
  }
  return {
    isPaused: db.settings.is_paused,
    delayMessage: db.settings.delay_message || '',
  };
}

export function updateDoctorLeave(doctorId: string, leaveDate: string, isLeave: boolean): Doctor {
  const db = getClinicDb();
  const doc = db.doctors.find(d => d.id === doctorId);
  if (!doc) throw new Error('Doctor not found');
  if (isLeave) {
    if (!doc.on_leave_dates.includes(leaveDate)) doc.on_leave_dates.push(leaveDate);
  } else {
    doc.on_leave_dates = doc.on_leave_dates.filter(d => d !== leaveDate);
  }
  return doc;
}

export function addDoctorLeaveRange(doctorId: string, start: string, end: string, reason?: string): Doctor {
  const db = getClinicDb();
  const doc = db.doctors.find(d => d.id === doctorId);
  if (!doc) throw new Error('Doctor not found');
  if (end < start) throw new Error('End date cannot be earlier than start date.');
  const range: LeaveRange = {
    id: crypto.randomUUID(),
    start,
    end,
    reason: sanitizeText(reason || '', 120),
  };
  doc.leave_ranges = [...(doc.leave_ranges || []), range];
  return doc;
}

export function removeDoctorLeaveRange(doctorId: string, rangeId: string): Doctor {
  const db = getClinicDb();
  const doc = db.doctors.find(d => d.id === doctorId);
  if (!doc) throw new Error('Doctor not found');
  doc.leave_ranges = (doc.leave_ranges || []).filter(r => r.id !== rangeId);
  return doc;
}

export function updateSessionSettings(newSettings: Partial<SessionSettings>): SessionSettings {
  const db = getClinicDb();
  db.settings = {
    ...db.settings,
    ...newSettings,
    delay_message:
      newSettings.delay_message !== undefined
        ? sanitizeText(newSettings.delay_message, 200)
        : db.settings.delay_message,
  };
  return { ...db.settings };
}

export function getSessionSettings(): SessionSettings {
  const db = getClinicDb();
  return { ...db.settings, holiday_dates: [...db.settings.holiday_dates] };
}

export function getAllDoctors(includeInactive = false): Doctor[] {
  const db = getClinicDb();
  return db.doctors
    .filter(d => includeInactive || d.active)
    .map(d => ({
      ...d,
      on_leave_dates: [...d.on_leave_dates],
      leave_ranges: [...(d.leave_ranges || [])],
    }));
}

export function updateDoctorProfile(
  doctorId: string,
  updates: Partial<Pick<Doctor, 'name' | 'nameML' | 'qualifications' | 'experience' | 'photo_url' | 'active' | 'isLead'>>
): Doctor {
  const db = getClinicDb();
  const doc = db.doctors.find(d => d.id === doctorId);
  if (!doc) throw new Error('Doctor not found');

  if (updates.name !== undefined) doc.name = sanitizeText(updates.name, 80) || doc.name;
  if (updates.nameML !== undefined) doc.nameML = sanitizeText(updates.nameML, 120) || doc.nameML;
  if (updates.qualifications !== undefined) doc.qualifications = sanitizeText(updates.qualifications, 120);
  if (updates.experience !== undefined) doc.experience = sanitizeText(updates.experience, 120);
  if (updates.photo_url !== undefined) doc.photo_url = sanitizeText(updates.photo_url, 400);
  if (updates.active !== undefined) doc.active = Boolean(updates.active);
  if (updates.isLead !== undefined) doc.isLead = Boolean(updates.isLead);

  return { ...doc };
}
