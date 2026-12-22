import crypto from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { getClinicDb } from './clinic-db';
import {
  SESSION_COOKIE_NAME,
  CSRF_COOKIE_NAME,
  signSessionToken,
  verifySessionToken,
  generateCsrfToken,
} from './session-token';
import { AuditLog, PublicStaffUser, SessionPayload, StaffRole, StaffUser } from './types';
import { sanitizeText } from './sanitize';

const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_WINDOW_MS = 15 * 60 * 1000; // 15 minutes

// ─── Password Hashing (scrypt + timingSafeEqual) ────────────────────────────

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const parts = stored.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  if (!salt || !keyHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const storedBuf = Buffer.from(keyHex, 'hex');
  if (derived.length !== storedBuf.length) return false;
  return crypto.timingSafeEqual(derived, storedBuf);
}

// ─── Initial Owner Bootstrap ────────────────────────────────────────────────

export function ensureInitialOwner(): void {
  const db = getClinicDb();
  if (db.staffUsers.length > 0) return;

  const ownerEmail = (process.env.OWNER_EMAIL || 'owner@kpsclinic.com').trim().toLowerCase();
  const ownerPassword = process.env.OWNER_PASSWORD || process.env.ADMIN_PASSWORD || 'kps-admin-2024';

  db.staffUsers.push({
    id: 'staff-owner-1',
    email: ownerEmail,
    name: 'Dr. Vivek Sudhakaran (Owner)',
    role: 'owner',
    doctor_id: 'dr-vivek',
    password_hash: hashPassword(ownerPassword),
    active: true,
    created_at: new Date().toISOString(),
  });
}

export function toPublicStaffUser(u: StaffUser): PublicStaffUser {
  return {
    id: u.id,
    email: u.email,
    name: u.name,
    role: u.role,
    doctor_id: u.doctor_id,
    active: u.active,
    last_login_at: u.last_login_at,
    created_at: u.created_at,
  };
}

// ─── Failed Login Rate Limiting ─────────────────────────────────────────────

export function getClientIp(req: NextRequest): string {
  const fwd = req.headers.get('x-forwarded-for');
  if (fwd) return fwd.split(',')[0].trim();
  return req.headers.get('x-real-ip') || 'local';
}

export function checkLoginRateLimit(ip: string, email: string): {
  allowed: boolean;
  retryAfterSeconds?: number;
} {
  const db = getClinicDb();
  const now = Date.now();
  const keys = [`ip:${ip}`, `acct:${ip}:${email.toLowerCase()}`];

  for (const key of keys) {
    const rec = db.loginAttempts[key];
    if (!rec) continue;
    if (rec.lockedUntil && now < rec.lockedUntil) {
      return {
        allowed: false,
        retryAfterSeconds: Math.ceil((rec.lockedUntil - now) / 1000),
      };
    }
    if (now - rec.firstFailedAt > LOCKOUT_WINDOW_MS) {
      delete db.loginAttempts[key];
    }
  }
  return { allowed: true };
}

export function recordLoginFailure(ip: string, email: string): {
  remainingAttempts: number;
  locked: boolean;
  retryAfterSeconds?: number;
} {
  const db = getClinicDb();
  const now = Date.now();
  const key = `acct:${ip}:${email.toLowerCase()}`;
  const existing = db.loginAttempts[key];

  if (!existing || now - existing.firstFailedAt > LOCKOUT_WINDOW_MS) {
    db.loginAttempts[key] = { count: 1, firstFailedAt: now };
    return { remainingAttempts: MAX_FAILED_ATTEMPTS - 1, locked: false };
  }

  existing.count += 1;
  if (existing.count >= MAX_FAILED_ATTEMPTS) {
    existing.lockedUntil = now + LOCKOUT_WINDOW_MS;
    return {
      remainingAttempts: 0,
      locked: true,
      retryAfterSeconds: Math.ceil(LOCKOUT_WINDOW_MS / 1000),
    };
  }

  return { remainingAttempts: MAX_FAILED_ATTEMPTS - existing.count, locked: false };
}

export function clearLoginFailures(ip: string, email: string): void {
  const db = getClinicDb();
  delete db.loginAttempts[`acct:${ip}:${email.toLowerCase()}`];
  delete db.loginAttempts[`ip:${ip}`];
}

// ─── Audit Logging ──────────────────────────────────────────────────────────

export function logAuditEvent(params: {
  session: Pick<SessionPayload, 'userId' | 'email' | 'name' | 'role'>;
  action: string;
  targetType: string;
  targetId?: string;
  details: string;
  ip?: string;
}): AuditLog {
  const db = getClinicDb();
  const entry: AuditLog = {
    id: crypto.randomUUID(),
    actor_id: params.session.userId,
    actor_email: params.session.email,
    actor_name: params.session.name,
    actor_role: params.session.role,
    action: sanitizeText(params.action, 80),
    target_type: sanitizeText(params.targetType, 60),
    target_id: params.targetId ? sanitizeText(params.targetId, 80) : undefined,
    details: sanitizeText(params.details, 400),
    ip_address: params.ip,
    created_at: new Date().toISOString(),
  };
  db.auditLogs.unshift(entry);
  if (db.auditLogs.length > 2000) {
    db.auditLogs.length = 2000;
  }
  return entry;
}

// ─── CSRF & Server Session Validation ───────────────────────────────────────

export function validateCsrfRequest(req: NextRequest): boolean {
  const method = req.method.toUpperCase();
  if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') {
    return true;
  }

  const host = req.headers.get('host');
  const origin = req.headers.get('origin');
  if (origin && host) {
    try {
      const originHost = new URL(origin).host;
      if (originHost !== host) return false;
    } catch {
      return false;
    }
  }

  const csrfCookie = req.cookies.get(CSRF_COOKIE_NAME)?.value;
  const csrfHeader = req.headers.get('x-csrf-token');
  if (!csrfCookie || !csrfHeader || csrfCookie !== csrfHeader) {
    return false;
  }

  return true;
}

export async function requireAdminSession(
  req: NextRequest,
  allowedRoles?: StaffRole[]
): Promise<{ session: SessionPayload } | { errorResponse: NextResponse }> {
  ensureInitialOwner();

  const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  const session = await verifySessionToken(token);

  if (!session) {
    const res = NextResponse.json(
      { error: 'Session expired or unauthorized. Please sign in again.' },
      { status: 401 }
    );
    res.cookies.delete(SESSION_COOKIE_NAME);
    return { errorResponse: res };
  }

  const db = getClinicDb();
  const staff = db.staffUsers.find(u => u.id === session.userId);
  if (!staff || !staff.active) {
    const res = NextResponse.json(
      { error: 'Account disabled or not found.' },
      { status: 401 }
    );
    res.cookies.delete(SESSION_COOKIE_NAME);
    return { errorResponse: res };
  }

  if (!validateCsrfRequest(req)) {
    return {
      errorResponse: NextResponse.json(
        { error: 'CSRF validation failed. Please refresh and try again.' },
        { status: 403 }
      ),
    };
  }

  if (allowedRoles && !allowedRoles.includes(staff.role)) {
    return {
      errorResponse: NextResponse.json(
        { error: 'Forbidden: Your role does not have permission for this action.' },
        { status: 403 }
      ),
    };
  }

  // Keep session role/doctorId synced with latest DB record
  const syncedSession: SessionPayload = {
    ...session,
    role: staff.role,
    doctorId: staff.doctor_id,
    name: staff.name,
  };

  return { session: syncedSession };
}

export async function attachSessionCookies(
  response: NextResponse,
  session: SessionPayload,
  existingCsrf?: string
): Promise<NextResponse> {
  const updated: SessionPayload = {
    ...session,
    lastActivity: Date.now(),
  };
  const signed = await signSessionToken(updated);
  const csrfToken = existingCsrf || generateCsrfToken();

  response.cookies.set(SESSION_COOKIE_NAME, signed, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 60 * 60 * 12,
    path: '/',
  });

  response.cookies.set(CSRF_COOKIE_NAME, csrfToken, {
    httpOnly: false, // Readable by admin client JS to attach x-csrf-token header
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 60 * 60 * 12,
    path: '/',
  });

  return response;
}
