import {
  SymptomSubmission,
  ChatSession,
  ChatMessage,
  Doctor,
  TokenBooking,
  SessionSettings,
  StaffUser,
  PatientNote,
  AuditLog,
} from './types';

export interface LoginAttemptRecord {
  count: number;
  firstFailedAt: number;
  lockedUntil?: number;
}

export interface ClinicDbState {
  doctors: Doctor[];
  settings: SessionSettings;
  tokens: TokenBooking[];
  symptomSubmissions: SymptomSubmission[];
  chatSessions: ChatSession[];
  chatMessages: ChatMessage[];
  staffUsers: StaffUser[];
  patientNotes: PatientNote[];
  auditLogs: AuditLog[];
  loginAttempts: Record<string, LoginAttemptRecord>;
}

const DEFAULT_DOCTORS: Doctor[] = [
  {
    id: 'dr-vivek',
    name: 'Dr. Vivek Sudhakaran',
    qualifications: 'BHMS, MD, MF (London), FNR',
    experience: 'Lead Consultant Specialist',
    photo_url: '',
    isLead: true,
    nameML: 'ഡോ. വിവേക് സുധാകരൻ',
    active: true,
    on_leave_dates: [],
    leave_ranges: [],
  },
  {
    id: 'dr-sandiptha',
    name: 'Dr. Sandiptha Rag P',
    qualifications: 'BHMS',
    experience: 'Consultant Homeopath',
    photo_url: '',
    isLead: false,
    nameML: 'ഡോ. സന്ദിപ്ത രാഗ് P',
    active: true,
    on_leave_dates: [],
    leave_ranges: [],
  },
  {
    id: 'dr-goutham',
    name: 'Dr. Goutham P',
    qualifications: 'BHMS',
    experience: 'Consultant Homeopath',
    photo_url: '',
    isLead: false,
    nameML: 'ഡോ. ഗൗതം P',
    active: true,
    on_leave_dates: [],
    leave_ranges: [],
  },
];

const DEFAULT_SETTINGS: SessionSettings = {
  max_tokens_per_doctor: 30,
  walkin_reserve_percent: 30,
  cutoff_minutes_before_end: 60,
  new_patient_consult_min: 12,
  followup_consult_min: 7,
  skip_wait_minutes: 15,
  holiday_dates: [],
  is_paused: false,
  delay_message: '',
};

declare global {
  // eslint-disable-next-line no-var
  var __kpsClinicDb: ClinicDbState | undefined;
}

export function getClinicDb(): ClinicDbState {
  if (!globalThis.__kpsClinicDb) {
    globalThis.__kpsClinicDb = {
      doctors: DEFAULT_DOCTORS.map(d => ({ ...d, on_leave_dates: [...d.on_leave_dates], leave_ranges: [] })),
      settings: { ...DEFAULT_SETTINGS, holiday_dates: [] },
      tokens: [],
      symptomSubmissions: [],
      chatSessions: [],
      chatMessages: [],
      staffUsers: [],
      patientNotes: [],
      auditLogs: [],
      loginAttempts: {},
    };
  }
  return globalThis.__kpsClinicDb;
}
