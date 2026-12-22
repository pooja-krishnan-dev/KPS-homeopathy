import { NextRequest, NextResponse } from 'next/server';
import { getClientIp, logAuditEvent, requireAdminSession } from '@/lib/auth';
import { getSubmissions, updateSubmissionAdmin } from '@/lib/store';
import { getAllDoctors } from '@/lib/tokens';
import { SymptomStatus } from '@/lib/types';

export async function GET(req: NextRequest) {
  const auth = await requireAdminSession(req, ['owner', 'receptionist']);
  if ('errorResponse' in auth) return auth.errorResponse;

  return NextResponse.json({
    submissions: getSubmissions(),
    doctors: getAllDoctors(true),
  });
}

export async function PATCH(req: NextRequest) {
  const auth = await requireAdminSession(req, ['owner', 'receptionist']);
  if ('errorResponse' in auth) return auth.errorResponse;
  const { session } = auth;
  const ip = getClientIp(req);

  try {
    const body = await req.json();
    const { id, status, assigned_doctor_id, internal_notes } = body;

    if (!id) {
      return NextResponse.json({ error: 'Submission ID required.' }, { status: 400 });
    }

    const allowedStatuses: SymptomStatus[] = ['new', 'contacted', 'booked', 'closed', 'reviewed'];
    if (status && !allowedStatuses.includes(status)) {
      return NextResponse.json({ error: 'Invalid status.' }, { status: 400 });
    }

    const updated = updateSubmissionAdmin(id, {
      status,
      assigned_doctor_id,
      internal_notes,
    });
    if (!updated) {
      return NextResponse.json({ error: 'Submission not found.' }, { status: 404 });
    }

    logAuditEvent({
      session,
      action: 'UPDATE_SYMPTOM_SUBMISSION',
      targetType: 'symptom',
      targetId: updated.id,
      details: `Updated inquiry for ${updated.name} -> status=${updated.status}${updated.assigned_doctor_id ? `, doc=${updated.assigned_doctor_id}` : ''}`,
      ip,
    });

    return NextResponse.json({ success: true, submission: updated });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Update failed.' },
      { status: 400 }
    );
  }
}
