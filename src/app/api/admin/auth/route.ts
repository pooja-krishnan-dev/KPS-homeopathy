import { NextRequest, NextResponse } from 'next/server';
import { getClinicDb } from '@/lib/clinic-db';
import {
  attachSessionCookies,
  checkLoginRateLimit,
  clearLoginFailures,
  ensureInitialOwner,
  getClientIp,
  logAuditEvent,
  recordLoginFailure,
  requireAdminSession,
  toPublicStaffUser,
  verifyPassword,
} from '@/lib/auth';
import { CSRF_COOKIE_NAME, INACTIVITY_TIMEOUT_MS, SESSION_COOKIE_NAME, verifySessionToken } from '@/lib/session-token';
import { SessionPayload } from '@/lib/types';

export async function GET(req: NextRequest) {
  ensureInitialOwner();
  const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  const session = await verifySessionToken(token);
  if (!session) {
    const res = NextResponse.json({ authenticated: false }, { status: 401 });
    res.cookies.delete(SESSION_COOKIE_NAME);
    return res;
  }

  const db = getClinicDb();
  const user = db.staffUsers.find(u => u.id === session.userId);
  if (!user || !user.active) {
    const res = NextResponse.json({ authenticated: false }, { status: 401 });
    res.cookies.delete(SESSION_COOKIE_NAME);
    return res;
  }

  const { searchParams } = new URL(req.url);
  const touch = searchParams.get('touch') === '1';

  const syncedSession: SessionPayload = {
    ...session,
    role: user.role,
    doctorId: user.doctor_id,
    name: user.name,
  };

  const res = NextResponse.json({
    authenticated: true,
    user: toPublicStaffUser(user),
    inactivityTimeoutMs: INACTIVITY_TIMEOUT_MS,
  });

  if (touch) {
    const existingCsrf = req.cookies.get(CSRF_COOKIE_NAME)?.value;
    await attachSessionCookies(res, syncedSession, existingCsrf);
  }
  return res;
}

export async function POST(req: NextRequest) {
  try {
    ensureInitialOwner();
    const ip = getClientIp(req);
    const body = await req.json();
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const password = typeof body.password === 'string' ? body.password : '';

    if (!email || !password) {
      return NextResponse.json({ error: 'Email and password are required.' }, { status: 400 });
    }

    const limit = checkLoginRateLimit(ip, email);
    if (!limit.allowed) {
      return NextResponse.json(
        {
          error: `Too many failed login attempts. Account locked for ${Math.ceil((limit.retryAfterSeconds || 60) / 60)} minute(s).`,
          locked: true,
          retryAfterSeconds: limit.retryAfterSeconds,
        },
        { status: 429 }
      );
    }

    const db = getClinicDb();
    const user = db.staffUsers.find(u => u.email.toLowerCase() === email);

    if (!user || !user.active || !verifyPassword(password, user.password_hash)) {
      const fail = recordLoginFailure(ip, email);
      if (fail.locked) {
        return NextResponse.json(
          {
            error: 'Too many failed attempts. Login temporarily locked for 15 minutes.',
            locked: true,
            retryAfterSeconds: fail.retryAfterSeconds,
          },
          { status: 429 }
        );
      }
      return NextResponse.json(
        {
          error: `Invalid email or password. ${fail.remainingAttempts} attempt(s) remaining before temporary lockout.`,
        },
        { status: 401 }
      );
    }

    clearLoginFailures(ip, email);
    user.last_login_at = new Date().toISOString();

    const now = Date.now();
    const session: SessionPayload = {
      userId: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      doctorId: user.doctor_id,
      issuedAt: now,
      lastActivity: now,
    };

    logAuditEvent({
      session,
      action: 'LOGIN',
      targetType: 'staff',
      targetId: user.id,
      details: `${user.role} signed in`,
      ip,
    });

    const response = NextResponse.json({
      success: true,
      user: toPublicStaffUser(user),
    });
    await attachSessionCookies(response, session);
    return response;
  } catch {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  const auth = await requireAdminSession(req).catch(() => null);
  if (auth && 'session' in auth) {
    logAuditEvent({
      session: auth.session,
      action: 'LOGOUT',
      targetType: 'staff',
      targetId: auth.session.userId,
      details: `${auth.session.role} signed out`,
      ip: getClientIp(req),
    });
  }

  const response = NextResponse.json({ success: true });
  response.cookies.delete(SESSION_COOKIE_NAME);
  response.cookies.delete(CSRF_COOKIE_NAME);
  return response;
}
