import { NextRequest, NextResponse } from 'next/server';
import {
  getBookingsFor,
  getQueueStatus,
  receptionCallNext,
  receptionMarkDone,
  receptionSkipPatient,
  createTokenBooking,
  toggleQueuePause,
  updateDoctorLeave,
  updateSessionSettings,
  getSessionSettings,
  getAllDoctors,
  getTodayISTString,
} from '@/lib/tokens';
import { SessionType, PatientType } from '@/lib/types';

function checkAdminAuth(req: NextRequest): boolean {
  const cookie = req.cookies.get('kps-admin');
  return cookie?.value === 'authenticated';
}

export async function GET(req: NextRequest) {
  if (!checkAdminAuth(req)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const date = searchParams.get('date') || getTodayISTString();
  const session = (searchParams.get('session') as SessionType) || 'morning';
  const doctorId = searchParams.get('doctor_id') || 'dr-vivek';

  const doctors = getAllDoctors();
  const queueStatus = getQueueStatus(doctorId, date, session);
  const bookings = getBookingsFor(doctorId, date, session);
  const settings = getSessionSettings();

  return NextResponse.json({
    date,
    session,
    doctorId,
    doctors,
    queueStatus,
    bookings,
    settings,
  });
}

export async function POST(req: NextRequest) {
  if (!checkAdminAuth(req)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const { action } = body;

    // 1. Call next patient in queue
    if (action === 'call_next') {
      const { doctorId, date, session } = body;
      const next = receptionCallNext(doctorId, date, session as SessionType);
      return NextResponse.json({ success: true, serving: next });
    }

    // 2. Mark consultation done
    if (action === 'mark_done') {
      const { tokenId } = body;
      const token = receptionMarkDone(tokenId);
      return NextResponse.json({ success: true, token });
    }

    // 3. Skip / No-show patient
    if (action === 'skip') {
      const { tokenId } = body;
      const token = receptionSkipPatient(tokenId);
      return NextResponse.json({ success: true, token });
    }

    // 4. Add walk-in patient at reception
    if (action === 'add_walkin') {
      const { doctorId, date, session, patientName, phone, age, patientType, reason } = body;
      const booking = createTokenBooking({
        doctorId,
        date,
        session: session as SessionType,
        patientName,
        phone,
        age: Number(age),
        patientType: patientType as PatientType,
        reason,
        isWalkin: true,
      });
      return NextResponse.json({ success: true, booking });
    }

    // 5. Toggle pause queue
    if (action === 'toggle_pause') {
      const isPaused = toggleQueuePause(body.isPaused);
      return NextResponse.json({ success: true, isPaused });
    }

    // 6. Mark doctor leave
    if (action === 'set_leave') {
      const { doctorId, leaveDate, isLeave } = body;
      const doctor = updateDoctorLeave(doctorId, leaveDate, isLeave);
      return NextResponse.json({ success: true, doctor });
    }

    // 7. Update settings (token limits, consult duration)
    if (action === 'update_settings') {
      const updated = updateSessionSettings(body.settings);
      return NextResponse.json({ success: true, settings: updated });
    }

    return NextResponse.json({ error: 'Invalid admin action.' }, { status: 400 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Action failed.' }, { status: 400 });
  }
}
