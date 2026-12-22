import { NextRequest, NextResponse } from 'next/server';
import { getClientIp, logAuditEvent, requireAdminSession } from '@/lib/auth';
import { getAllDoctors, updateDoctorProfile } from '@/lib/tokens';
import { isValidImageUrl } from '@/lib/sanitize';

export async function GET(req: NextRequest) {
  const auth = await requireAdminSession(req, ['owner']);
  if ('errorResponse' in auth) return auth.errorResponse;
  return NextResponse.json({ doctors: getAllDoctors(true) });
}

export async function PATCH(req: NextRequest) {
  const auth = await requireAdminSession(req, ['owner']);
  if ('errorResponse' in auth) return auth.errorResponse;
  const { session } = auth;
  const ip = getClientIp(req);

  try {
    const body = await req.json();
    const { id, name, nameML, qualifications, experience, photo_url, active, isLead } = body;
    if (!id) {
      return NextResponse.json({ error: 'Doctor ID required.' }, { status: 400 });
    }
    if (photo_url !== undefined && !isValidImageUrl(photo_url)) {
      return NextResponse.json({ error: 'Photo URL must start with /, http://, or https://' }, { status: 400 });
    }

    const updated = updateDoctorProfile(id, {
      name,
      nameML,
      qualifications,
      experience,
      photo_url,
      active,
      isLead,
    });

    logAuditEvent({
      session,
      action: 'UPDATE_DOCTOR_PROFILE',
      targetType: 'doctor',
      targetId: id,
      details: `Updated profile for ${updated.name} (active=${updated.active})`,
      ip,
    });

    return NextResponse.json({ success: true, doctor: updated });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Unable to update doctor.' },
      { status: 400 }
    );
  }
}
