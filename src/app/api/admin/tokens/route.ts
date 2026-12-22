import { NextRequest, NextResponse } from 'next/server';
import {
  getBookingsFor,
  getQueueStatus,
  receptionCallNext,
  receptionMarkArrived,
  receptionMarkDone,
  receptionSkipPatient,
  receptionReaddSkipped,
  receptionUndoTokenAction,
  receptionMoveUp,
  cancelTokenBooking,
  createTokenBooking,
  toggleQueuePause,
  updateDoctorLeave,
  updateSessionSettings,
  getSessionSettings,
  getAllDoctors,
  getTodayISTString,
  getTokenById,
} from '@/lib/tokens';
import { BookingSource, PatientType, SessionType } from '@/lib/types';
import { getClientIp, logAuditEvent, requireAdminSession } from '@/lib/auth';

export async function GET(req: NextRequest) {
  const auth = await requireAdminSession(req, ['owner', 'receptionist', 'doctor']);
  if ('errorResponse' in auth) return auth.errorResponse;
  const { session } = auth;

  const { searchParams } = new URL(req.url);
  const date = searchParams.get('date') || getTodayISTString();
  const sessionType = (searchParams.get('session') as SessionType) || 'morning';
  const requestedDocId = searchParams.get('doctor_id') || 'dr-vivek';

  // Doctor role is restricted to their own queue only
  const effectiveDoctorId =
    session.role === 'doctor' && session.doctorId ? session.doctorId : requestedDocId;

  const doctors =
    session.role === 'doctor' && session.doctorId
      ? getAllDoctors(true).filter(d => d.id === session.doctorId)
      : getAllDoctors(true);

  const queueStatus = getQueueStatus(effectiveDoctorId, date, sessionType);
  const bookings = getBookingsFor(effectiveDoctorId, date, sessionType, true);
  const settings = getSessionSettings();

  return NextResponse.json({
    date,
    session: sessionType,
    doctorId: effectiveDoctorId,
    doctors,
    queueStatus,
    bookings,
    settings,
  });
}

export async function POST(req: NextRequest) {
  const auth = await requireAdminSession(req, ['owner', 'receptionist', 'doctor']);
  if ('errorResponse' in auth) return auth.errorResponse;
  const { session } = auth;
  const ip = getClientIp(req);

  try {
    const body = await req.json();
    const { action } = body;

    const assertDoctorScope = (doctorId: string) => {
      if (session.role === 'doctor' && session.doctorId && doctorId !== session.doctorId) {
        throw new Error('Forbidden: Doctors can only manage their own queue.');
      }
    };

    const assertTokenScope = (tokenId: string) => {
      const existing = getTokenById(tokenId);
      if (!existing) throw new Error('Token not found');
      assertDoctorScope(existing.doctor_id);
      return existing;
    };

    if (action === 'call_next') {
      const doctorId = body.doctorId || session.doctorId;
      assertDoctorScope(doctorId);
      const next = receptionCallNext(doctorId, body.date, body.session as SessionType);
      logAuditEvent({
        session,
        action: 'CALL_NEXT',
        targetType: 'token',
        targetId: next?.id,
        details: next
          ? `Called Token #${next.token_number} (${next.patient_name}) for ${doctorId}`
          : `Called next for ${doctorId} (no waiting patients)`,
        ip,
      });
      return NextResponse.json({ success: true, serving: next });
    }

    if (action === 'mark_arrived') {
      const existing = assertTokenScope(body.tokenId);
      const token = receptionMarkArrived(existing.id);
      logAuditEvent({
        session,
        action: 'MARK_ARRIVED',
        targetType: 'token',
        targetId: token.id,
        details: `Marked Token #${token.token_number} (${token.patient_name}) arrived`,
        ip,
      });
      return NextResponse.json({ success: true, token });
    }

    if (action === 'mark_done') {
      const existing = assertTokenScope(body.tokenId);
      const token = receptionMarkDone(existing.id);
      logAuditEvent({
        session,
        action: 'MARK_DONE',
        targetType: 'token',
        targetId: token.id,
        details: `Marked Token #${token.token_number} (${token.patient_name}) done`,
        ip,
      });
      return NextResponse.json({ success: true, token });
    }

    if (action === 'skip') {
      const existing = assertTokenScope(body.tokenId);
      const token = receptionSkipPatient(existing.id);
      logAuditEvent({
        session,
        action: 'SKIP_TOKEN',
        targetType: 'token',
        targetId: token.id,
        details: `Skipped Token #${token.token_number} (${token.patient_name})`,
        ip,
      });
      return NextResponse.json({ success: true, token });
    }

    if (action === 'readd_skipped') {
      const existing = assertTokenScope(body.tokenId);
      const token = receptionReaddSkipped(existing.id);
      logAuditEvent({
        session,
        action: 'READD_SKIPPED',
        targetType: 'token',
        targetId: token.id,
        details: `Re-added skipped Token #${token.token_number} (${token.patient_name})`,
        ip,
      });
      return NextResponse.json({ success: true, token });
    }

    if (action === 'undo') {
      const existing = assertTokenScope(body.tokenId);
      const token = receptionUndoTokenAction(existing.id);
      logAuditEvent({
        session,
        action: 'UNDO_TOKEN',
        targetType: 'token',
        targetId: token.id,
        details: `Undid action on Token #${token.token_number} -> ${token.status}`,
        ip,
      });
      return NextResponse.json({ success: true, token });
    }

    if (action === 'move_up') {
      const existing = assertTokenScope(body.tokenId);
      const token = receptionMoveUp(existing.id);
      logAuditEvent({
        session,
        action: 'MOVE_UP_TOKEN',
        targetType: 'token',
        targetId: token.id,
        details: `Moved up priority for Token #${token.token_number} (${token.patient_name})`,
        ip,
      });
      return NextResponse.json({ success: true, token });
    }

    if (action === 'cancel') {
      const existing = assertTokenScope(body.tokenId);
      const token = cancelTokenBooking(existing.id);
      logAuditEvent({
        session,
        action: 'CANCEL_TOKEN',
        targetType: 'token',
        targetId: token.id,
        details: `Cancelled Token #${token.token_number} (${token.patient_name})`,
        ip,
      });
      return NextResponse.json({ success: true, token });
    }

    if (action === 'add_walkin') {
      if (session.role === 'doctor') {
        return NextResponse.json(
          { error: 'Forbidden: Receptionist or Owner required to add walk-in/phone bookings.' },
          { status: 403 }
        );
      }
      const { doctorId, date, session: sessionSlot, patientName, phone, age, patientType, reason, bookingSource } = body;
      const source: BookingSource = bookingSource === 'phone' ? 'phone' : 'walkin';
      const booking = createTokenBooking({
        doctorId,
        date,
        session: sessionSlot as SessionType,
        patientName,
        phone,
        age: Number(age),
        patientType: patientType as PatientType,
        reason,
        isWalkin: true,
        bookingSource: source,
      });
      logAuditEvent({
        session,
        action: 'ADD_WALKIN_OR_PHONE',
        targetType: 'token',
        targetId: booking.id,
        details: `Added ${source} Token #${booking.token_number} (${booking.patient_name}) for ${booking.doctor_name}`,
        ip,
      });
      return NextResponse.json({ success: true, booking });
    }

    if (action === 'toggle_pause') {
      const res = toggleQueuePause(body.isPaused, body.delayMessage);
      logAuditEvent({
        session,
        action: res.isPaused ? 'PAUSE_QUEUE' : 'RESUME_QUEUE',
        targetType: 'queue',
        details: res.isPaused ? `Queue paused (${res.delayMessage || 'no delay message'})` : 'Queue resumed',
        ip,
      });
      return NextResponse.json({ success: true, isPaused: res.isPaused, delayMessage: res.delayMessage });
    }

    if (action === 'set_leave') {
      if (session.role !== 'owner') {
        return NextResponse.json({ error: 'Forbidden: Owner role required.' }, { status: 403 });
      }
      const { doctorId, leaveDate, isLeave } = body;
      const doctor = updateDoctorLeave(doctorId, leaveDate, isLeave);
      logAuditEvent({
        session,
        action: 'SET_DOCTOR_LEAVE',
        targetType: 'doctor',
        targetId: doctorId,
        details: `${isLeave ? 'Marked' : 'Removed'} leave for ${doctor.name} on ${leaveDate}`,
        ip,
      });
      return NextResponse.json({ success: true, doctor });
    }

    if (action === 'update_settings') {
      if (session.role !== 'owner') {
        return NextResponse.json({ error: 'Forbidden: Owner role required.' }, { status: 403 });
      }
      const updated = updateSessionSettings(body.settings);
      logAuditEvent({
        session,
        action: 'UPDATE_SETTINGS',
        targetType: 'settings',
        details: `Updated appointment settings (max=${updated.max_tokens_per_doctor})`,
        ip,
      });
      return NextResponse.json({ success: true, settings: updated });
    }

    return NextResponse.json({ error: 'Invalid admin action.' }, { status: 400 });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Action failed.';
    const status = msg.startsWith('Forbidden:') ? 403 : 400;
    return NextResponse.json({ error: msg }, { status });
  }
}
