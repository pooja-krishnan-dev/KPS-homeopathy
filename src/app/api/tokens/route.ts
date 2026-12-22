import { NextRequest, NextResponse } from 'next/server';
import {
  createTokenBooking,
  getBookingDates,
  getAllDoctors,
  getAvailableTokensCount,
  isSessionClosedForDate,
  isDoctorOnLeave,
  findTokensByPhoneOrNumber,
} from '@/lib/tokens';
import { SessionType, PatientType } from '@/lib/types';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);

    // 1. Return booking dates (next 8 days)
    if (searchParams.get('dates') === '1') {
      const dates = getBookingDates();
      return NextResponse.json({ dates });
    }

    // 2. Return active doctors
    if (searchParams.get('doctors') === '1') {
      const doctors = getAllDoctors();
      return NextResponse.json({ doctors });
    }

    // 3. Lookup tokens by phone or token ID/number
    const query = searchParams.get('query');
    if (query) {
      const tokens = findTokensByPhoneOrNumber(query);
      return NextResponse.json({ tokens });
    }

    // 4. Check slot availability for specific doctor, date, session
    const doctorId = searchParams.get('doctor_id') || 'any';
    const date = searchParams.get('date');
    const session = searchParams.get('session') as SessionType | null;

    if (date && session) {
      const closed = isSessionClosedForDate(date, session);
      const doctors = getAllDoctors().filter(d => !isDoctorOnLeave(d, date));

      // If specific doctor
      if (doctorId !== 'any') {
        const selectedDoc = getAllDoctors().find(d => d.id === doctorId);
        const docOnLeave = !selectedDoc || isDoctorOnLeave(selectedDoc, date);
        if (docOnLeave) {
          return NextResponse.json({
            doctorId,
            date,
            session,
            remaining: 0,
            total: 0,
            isFull: true,
            isClosed: true,
            closedReason: selectedDoc ? 'Doctor is on leave on this date' : 'Doctor unavailable',
          });
        }
        const slot = getAvailableTokensCount(doctorId, date, session);
        return NextResponse.json({
          doctorId,
          date,
          session,
          remaining: slot.remaining,
          total: slot.total,
          isFull: slot.isFull,
          isClosed: closed.isClosed,
          closedReason: closed.reason,
        });
      }

      // If 'any' doctor: aggregate across all active doctors on this date
      let totalRemaining = 0;
      let totalCapacity = 0;
      doctors.forEach(d => {
        const slot = getAvailableTokensCount(d.id, date, session);
        totalRemaining += slot.remaining;
        totalCapacity += slot.total;
      });

      return NextResponse.json({
        doctorId: 'any',
        date,
        session,
        remaining: totalRemaining,
        total: totalCapacity,
        isFull: totalRemaining <= 0,
        isClosed: closed.isClosed,
        closedReason: closed.reason,
      });
    }

    return NextResponse.json({ error: 'Missing query parameters' }, { status: 400 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Server error' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      doctorId,
      date,
      session,
      patientName,
      phone,
      age,
      patientType,
      reason,
    } = body;

    if (!date || !session || !patientName || !phone || !age || !patientType) {
      return NextResponse.json({ error: 'Please provide all required patient and session details.' }, { status: 400 });
    }

    const booking = createTokenBooking({
      doctorId: doctorId || 'any',
      date,
      session: session as SessionType,
      patientName,
      phone,
      age: Number(age),
      patientType: patientType as PatientType,
      reason,
      isWalkin: false,
    });

    return NextResponse.json({ success: true, booking }, { status: 201 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Unable to book token.' }, { status: 400 });
  }
}
