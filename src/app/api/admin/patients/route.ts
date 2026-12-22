import { NextRequest, NextResponse } from 'next/server';
import { getClientIp, logAuditEvent, requireAdminSession } from '@/lib/auth';
import {
  addPatientClinicalNote,
  deletePatientDataByPhone,
  getPatientsDirectory,
} from '@/lib/admin-store';
import { normalizeIndianPhone } from '@/lib/sanitize';

export async function GET(req: NextRequest) {
  const auth = await requireAdminSession(req, ['owner', 'receptionist', 'doctor']);
  if ('errorResponse' in auth) return auth.errorResponse;
  const { session } = auth;

  const { searchParams } = new URL(req.url);
  const query = searchParams.get('q') || '';
  const followupsDueThisWeek = searchParams.get('due_this_week') === '1';
  const viewedPhone = searchParams.get('viewed_phone');

  const patients = getPatientsDirectory({
    session,
    query,
    followupsDueThisWeek,
  });

  if (viewedPhone) {
    logAuditEvent({
      session,
      action: 'VIEW_PATIENT_RECORD',
      targetType: 'patient',
      targetId: normalizeIndianPhone(viewedPhone) || viewedPhone,
      details: `Viewed patient record (${viewedPhone})`,
      ip: getClientIp(req),
    });
  }

  return NextResponse.json({
    patients,
    canViewClinicalNotes: session.role === 'owner' || session.role === 'doctor',
    canDeletePatientData: session.role === 'owner',
  });
}

export async function POST(req: NextRequest) {
  const auth = await requireAdminSession(req, ['owner', 'doctor']);
  if ('errorResponse' in auth) return auth.errorResponse;
  const { session } = auth;
  const ip = getClientIp(req);

  try {
    const body = await req.json();
    const { patientPhone, patientName, tokenId, note, followupDate } = body;
    const entry = addPatientClinicalNote({
      session,
      patientPhone,
      patientName,
      tokenId,
      note,
      followupDate,
    });

    logAuditEvent({
      session,
      action: 'ADD_CLINICAL_NOTE',
      targetType: 'patient',
      targetId: entry.patient_phone,
      details: `Added clinical note for ${entry.patient_name}${followupDate ? ` (follow-up: ${followupDate})` : ''}`,
      ip,
    });

    return NextResponse.json({ success: true, note: entry }, { status: 201 });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Unable to save note.' },
      { status: 400 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  const auth = await requireAdminSession(req, ['owner']);
  if ('errorResponse' in auth) return auth.errorResponse;
  const { session } = auth;
  const ip = getClientIp(req);

  try {
    const { searchParams } = new URL(req.url);
    const phone = searchParams.get('phone') || '';
    if (!phone) {
      return NextResponse.json({ error: 'Patient phone is required.' }, { status: 400 });
    }

    const result = deletePatientDataByPhone(phone);
    logAuditEvent({
      session,
      action: 'DELETE_PATIENT_DATA',
      targetType: 'patient',
      targetId: normalizeIndianPhone(phone) || phone,
      details: `Erased patient records on request (tokens=${result.deletedTokens}, symptoms=${result.deletedSymptoms}, notes=${result.deletedNotes}, chats=${result.deletedChats})`,
      ip,
    });

    return NextResponse.json({ success: true, result });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Delete failed.' },
      { status: 400 }
    );
  }
}
