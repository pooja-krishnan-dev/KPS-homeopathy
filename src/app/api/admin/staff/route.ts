import { NextRequest, NextResponse } from 'next/server';
import { getClientIp, logAuditEvent, requireAdminSession } from '@/lib/auth';
import { createStaffAccount, listStaffAccounts, updateStaffAccount } from '@/lib/admin-store';
import { getClinicDb } from '@/lib/clinic-db';
import { getAllDoctors } from '@/lib/tokens';
import { StaffRole } from '@/lib/types';

export async function GET(req: NextRequest) {
  const auth = await requireAdminSession(req, ['owner']);
  if ('errorResponse' in auth) return auth.errorResponse;

  return NextResponse.json({
    staff: listStaffAccounts(),
    doctors: getAllDoctors(true),
    auditLogs: getClinicDb().auditLogs.slice(0, 200),
  });
}

export async function POST(req: NextRequest) {
  const auth = await requireAdminSession(req, ['owner']);
  if ('errorResponse' in auth) return auth.errorResponse;
  const { session } = auth;
  const ip = getClientIp(req);

  try {
    const body = await req.json();
    const { action } = body;

    if (action === 'create_staff') {
      const { email, name, role, doctorId, password } = body;
      if (!['owner', 'receptionist', 'doctor'].includes(role)) {
        return NextResponse.json({ error: 'Invalid role selected.' }, { status: 400 });
      }
      const created = createStaffAccount({
        email,
        name,
        role: role as StaffRole,
        doctorId,
        password,
      });
      logAuditEvent({
        session,
        action: 'CREATE_STAFF',
        targetType: 'staff',
        targetId: created.id,
        details: `Created ${created.role} account for ${created.email}`,
        ip,
      });
      return NextResponse.json({ success: true, staff: created }, { status: 201 });
    }

    if (action === 'update_staff') {
      const { staffId, active, role, doctorId, newPassword } = body;
      if (!staffId) return NextResponse.json({ error: 'Staff ID required.' }, { status: 400 });
      const updated = updateStaffAccount(
        staffId,
        { active, role, doctorId, newPassword },
        session.userId
      );
      logAuditEvent({
        session,
        action: newPassword ? 'RESET_STAFF_PASSWORD' : 'UPDATE_STAFF',
        targetType: 'staff',
        targetId: updated.id,
        details: `Updated staff ${updated.email} (role=${updated.role}, active=${updated.active}${newPassword ? ', password reset' : ''})`,
        ip,
      });
      return NextResponse.json({ success: true, staff: updated });
    }

    return NextResponse.json({ error: 'Invalid staff action.' }, { status: 400 });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Staff action failed.' },
      { status: 400 }
    );
  }
}
