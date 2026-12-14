import {
  Doctor,
  TokenBooking,
  TokenStatus,
  SessionType,
  SessionSettings,
  QueueStatus,
  PatientType,
} from './types';

// ─── Initial Doctors Data ───────────────────────────────────────────────────

export const CLINIC_DOCTORS: Doctor[] = [
  {
    id: 'dr-vivek',
    name: 'Dr. Vivek Sudhakaran',
    qualifications: 'BHMS, MD, MF (London), FNR',
    isLead: true,
    nameML: 'ഡോ. വിവേക് സുധാകരൻ',
    active: true,
    on_leave_dates: [],
  },
  {
    id: 'dr-sandiptha',
    name: 'Dr. Sandiptha Rag P',
    qualifications: 'BHMS',
    isLead: false,
    nameML: 'ഡോ. സന്ദിപ്ത രാഗ് P',
    active: true,
    on_leave_dates: [],
  },
  {
    id: 'dr-goutham',
    name: 'Dr. Goutham P',
    qualifications: 'BHMS',
    isLead: false,
    nameML: 'ഡോ. ഗൗതം P',
    active: true,
    on_leave_dates: [],
  },
];

// Global session settings
let sessionSettings: SessionSettings = {
  max_tokens_per_doctor: 30,
  walkin_reserve_percent: 30, // 30% = 9 tokens reserved for walkins, 21 online max
  new_patient_consult_min: 12,
  followup_consult_min: 7,
  is_paused: false,
};

// In-memory token bookings store (persisted in server memory)
const tokenStore: TokenBooking[] = [];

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

/** Returns the next 8 booking dates starting from today. Sundays are marked isHoliday. */
export function getBookingDates(): Array<{
  dateString: string;
  displayDate: string;
  dayName: string;
  isSunday: boolean;
  isToday: boolean;
}> {
  const ist = getISTDate();
  const dates = [];

  for (let i = 0; i < 8; i++) {
    const d = new Date(ist.getTime() + i * 24 * 3600000);
    const day = d.getDay();
    const dateString = formatISTDate(d);
    const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

    dates.push({
      dateString,
      displayDate: `${d.getDate()} ${months[d.getMonth()]}`,
      dayName: dayNames[day],
      isSunday: day === 0,
      isToday: i === 0,
    });
  }

  return dates;
}

/** Check if booking is closed for a session today (closes 1 hour before session ends: 12:30 PM & 6:30 PM) */
export function isSessionClosedForDate(dateString: string, session: SessionType): {
  isClosed: boolean;
  reason?: string;
} {
  const today = getTodayISTString();
  if (dateString < today) {
    return { isClosed: true, reason: 'Past date' };
  }

  // If not today, it is not closed by current time
  if (dateString > today) {
    return { isClosed: false };
  }

  const ist = getISTDate();
  const minutes = ist.getHours() * 60 + ist.getMinutes();

  if (session === 'morning') {
    // Closes 1 hour before 1:30 PM (12:30 PM = 750 min)
    if (minutes >= 12 * 60 + 30) {
      return { isClosed: true, reason: 'Morning booking closed at 12:30 PM' };
    }
  } else {
    // Closes 1 hour before 7:30 PM (6:30 PM = 1110 min)
    if (minutes >= 18 * 60 + 30) {
      return { isClosed: true, reason: 'Evening booking closed at 6:30 PM' };
    }
  }

  return { isClosed: false };
}

// ─── Slot Availability & Capacity ───────────────────────────────────────────

export function getSessionCapacity(isWalkin: boolean = false) {
  const total = sessionSettings.max_tokens_per_doctor;
  const walkinReserve = Math.round((total * sessionSettings.walkin_reserve_percent) / 100);
  const onlineMax = total - walkinReserve; // 21
  return {
    total,
    onlineMax,
    walkinReserve,
    allowedLimit: isWalkin ? total : onlineMax,
  };
}

export function getBookingsFor(doctorId: string, date: string, session: SessionType): TokenBooking[] {
  return tokenStore.filter(
    t =>
      t.doctor_id === doctorId &&
      t.date === date &&
      t.session === session &&
      t.status !== 'cancelled'
  );
}

export function getAvailableTokensCount(doctorId: string, date: string, session: SessionType): {
  remaining: number;
  total: number;
  isFull: boolean;
} {
  const capacity = getSessionCapacity(false);
  const existing = getBookingsFor(doctorId, date, session);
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
  queueIndex: number, // 0-based
  patientType: PatientType
): string {
  // Morning starts at 9:30 AM (570 min); Evening starts at 3:30 PM (930 min)
  const baseMinutes = session === 'morning' ? 9 * 60 + 30 : 15 * 60 + 30;
  // Estimated consultation time: 10 mins average per patient ahead
  const avgAhead = 10;
  const estimatedMin = baseMinutes + queueIndex * avgAhead;

  const h = Math.floor(estimatedMin / 60);
  const m = estimatedMin % 60;
  const ampm = h >= 12 ? 'PM' : 'AM';
  const displayH = h % 12 === 0 ? 12 : h % 12;
  const displayM = String(m).padStart(2, '0');

  return `${displayH}:${displayM} ${ampm}`;
}

// ─── Booking Actions ────────────────────────────────────────────────────────

export function countActiveBookingsByPhone(phone: string): number {
  const cleanPhone = phone.replace(/\D/g, '').slice(-10);
  const today = getTodayISTString();
  return tokenStore.filter(
    t =>
      t.phone === cleanPhone &&
      t.date >= today &&
      (t.status === 'booked' || t.status === 'serving')
  ).length;
}

export function assignDoctorIfAny(date: string, session: SessionType, preferredDoctorId: string): Doctor {
  const activeDoctors = CLINIC_DOCTORS.filter(
    d => d.active && !d.on_leave_dates.includes(date)
  );

  if (activeDoctors.length === 0) {
    throw new Error('No doctors available on this date.');
  }

  if (preferredDoctorId && preferredDoctorId !== 'any') {
    const doc = activeDoctors.find(d => d.id === preferredDoctorId);
    if (!doc) throw new Error('Selected doctor is on leave or unavailable.');
    return doc;
  }

  // Find doctor with the lowest active bookings for this date and session
  let minCount = Infinity;
  let chosenDoc = activeDoctors[0];

  for (const doc of activeDoctors) {
    const bookings = getBookingsFor(doc.id, date, session);
    if (bookings.length < minCount) {
      minCount = bookings.length;
      chosenDoc = doc;
    }
  }

  return chosenDoc;
}

export function createTokenBooking(params: {
  doctorId: string; // 'any' or specific ID
  date: string;
  session: SessionType;
  patientName: string;
  phone: string;
  age: number;
  patientType: PatientType;
  reason?: string;
  isWalkin?: boolean;
}): TokenBooking {
  const { date, session, patientName, age, patientType, reason, isWalkin = false } = params;

  // Validate phone: 10-digit Indian number
  const cleanPhone = params.phone.replace(/\D/g, '').slice(-10);
  if (!/^[6-9]\d{9}$/.test(cleanPhone)) {
    throw new Error('Please enter a valid 10-digit Indian mobile number.');
  }

  // Validate not Sunday
  const [y, m, d] = date.split('-').map(Number);
  const checkDate = new Date(y, m - 1, d);
  if (checkDate.getDay() === 0) {
    throw new Error('Sunday is a clinic holiday. Token booking is not available.');
  }

  // Check booking cutoff (unless walk-in added by admin)
  if (!isWalkin) {
    const closedStatus = isSessionClosedForDate(date, session);
    if (closedStatus.isClosed) {
      throw new Error(closedStatus.reason || 'Booking is closed for this session.');
    }

    // Max 2 active bookings per phone number
    if (countActiveBookingsByPhone(cleanPhone) >= 2) {
      throw new Error('You already have 2 active token bookings. Please complete or cancel an existing booking first.');
    }
  }

  // Assign Doctor
  const doctor = assignDoctorIfAny(date, session, params.doctorId);

  // Check capacity
  const existingBookings = getBookingsFor(doctor.id, date, session);
  const capacity = getSessionCapacity(isWalkin);

  if (existingBookings.length >= capacity.allowedLimit) {
    throw new Error(`This session is fully booked for ${doctor.name}.`);
  }

  // Atomic token number calculation for (doctor_id, date, session)
  const highestToken = existingBookings.reduce((max, b) => Math.max(max, b.token_number), 0);
  const tokenNumber = highestToken + 1;

  const estimatedTime = calculateEstimatedTime(session, existingBookings.length, patientType);

  const newBooking: TokenBooking = {
    id: crypto.randomUUID(),
    token_number: tokenNumber,
    doctor_id: doctor.id,
    doctor_name: doctor.name,
    date,
    session,
    patient_name: patientName.trim(),
    phone: cleanPhone,
    age,
    patient_type: patientType,
    reason: reason?.trim() || '',
    is_walkin: isWalkin,
    status: 'booked',
    estimated_time: estimatedTime,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };

  tokenStore.push(newBooking);
  return newBooking;
}

export function getTokenById(id: string): TokenBooking | undefined {
  return tokenStore.find(t => t.id === id);
}

export function findTokensByPhoneOrNumber(phoneOrNumber: string): TokenBooking[] {
  const clean = phoneOrNumber.replace(/\D/g, '');
  return tokenStore.filter(
    t => (clean.length === 10 && t.phone === clean) || t.id.includes(phoneOrNumber) || String(t.token_number) === phoneOrNumber
  );
}

export function cancelTokenBooking(id: string): TokenBooking {
  const token = getTokenById(id);
  if (!token) throw new Error('Token not found.');
  if (token.status === 'done' || token.status === 'serving') {
    throw new Error('Cannot cancel a token that is currently serving or completed.');
  }

  token.status = 'cancelled';
  token.updated_at = new Date().toISOString();
  return token;
}

export function rescheduleTokenBooking(id: string, newDate: string, newSession: SessionType): TokenBooking {
  const token = getTokenById(id);
  if (!token) throw new Error('Token not found.');
  if (token.status !== 'booked') {
    throw new Error('Only active unserved tokens can be rescheduled.');
  }

  // Cancel old
  token.status = 'cancelled';
  token.updated_at = new Date().toISOString();

  // Create new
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
  });
}

// ─── Queue Management & Reception Actions ───────────────────────────────────

export function getQueueStatus(doctorId: string, date: string, session: SessionType): QueueStatus {
  const doc = CLINIC_DOCTORS.find(d => d.id === doctorId);
  const bookings = getBookingsFor(doctorId, date, session);

  const currentlyServing = bookings.find(b => b.status === 'serving');
  const completed = bookings.filter(b => b.status === 'done' || b.status === 'skipped');
  const waiting = bookings.filter(b => b.status === 'booked');

  return {
    doctor_id: doctorId,
    doctor_name: doc?.name || doctorId,
    date,
    session,
    now_serving: currentlyServing ? currentlyServing.token_number : null,
    total_tokens: bookings.length,
    completed_tokens: completed.length,
    waiting_tokens: waiting.length,
    is_paused: sessionSettings.is_paused,
  };
}

export function getPatientQueuePosition(token: TokenBooking): {
  position: number;
  patientsAhead: number;
  nowServing: number | null;
  status: TokenStatus;
} {
  const bookings = getBookingsFor(token.doctor_id, token.date, token.session);
  const serving = bookings.find(b => b.status === 'serving');

  // Patients ahead are those booked with smaller token numbers that aren't done or skipped
  const ahead = bookings.filter(
    b => b.status === 'booked' && b.token_number < token.token_number
  ).length;

  return {
    position: token.token_number,
    patientsAhead: token.status === 'serving' ? 0 : ahead + (serving ? 1 : 0),
    nowServing: serving ? serving.token_number : null,
    status: token.status,
  };
}

export function receptionCallNext(doctorId: string, date: string, session: SessionType): TokenBooking | null {
  const bookings = getBookingsFor(doctorId, date, session);

  // If someone was currently serving, complete them
  const currentServing = bookings.find(b => b.status === 'serving');
  if (currentServing) {
    currentServing.status = 'done';
    currentServing.updated_at = new Date().toISOString();
  }

  // Find next 'booked' token in order
  const next = bookings.filter(b => b.status === 'booked').sort((a, b) => a.token_number - b.token_number)[0];
  if (next) {
    next.status = 'serving';
    next.updated_at = new Date().toISOString();
    return next;
  }

  return null;
}

export function receptionMarkDone(tokenId: string): TokenBooking {
  const token = getTokenById(tokenId);
  if (!token) throw new Error('Token not found');
  token.status = 'done';
  token.updated_at = new Date().toISOString();
  return token;
}

export function receptionSkipPatient(tokenId: string): TokenBooking {
  const token = getTokenById(tokenId);
  if (!token) throw new Error('Token not found');
  token.status = 'skipped';
  token.skipped_at = new Date().toISOString();
  token.updated_at = new Date().toISOString();
  return token;
}

export function toggleQueuePause(isPaused?: boolean): boolean {
  sessionSettings.is_paused = isPaused !== undefined ? isPaused : !sessionSettings.is_paused;
  return sessionSettings.is_paused;
}

export function updateDoctorLeave(doctorId: string, leaveDate: string, isLeave: boolean): Doctor {
  const doc = CLINIC_DOCTORS.find(d => d.id === doctorId);
  if (!doc) throw new Error('Doctor not found');
  if (isLeave) {
    if (!doc.on_leave_dates.includes(leaveDate)) doc.on_leave_dates.push(leaveDate);
  } else {
    doc.on_leave_dates = doc.on_leave_dates.filter(d => d !== leaveDate);
  }
  return doc;
}

export function updateSessionSettings(newSettings: Partial<SessionSettings>): SessionSettings {
  sessionSettings = { ...sessionSettings, ...newSettings };
  return sessionSettings;
}

export function getSessionSettings(): SessionSettings {
  return { ...sessionSettings };
}

export function getAllDoctors(): Doctor[] {
  return CLINIC_DOCTORS.map(d => ({ ...d }));
}
