import { NextRequest, NextResponse } from 'next/server';
import {
  getTokenById,
  getPatientQueuePosition,
  cancelTokenBooking,
  rescheduleTokenBooking,
} from '@/lib/tokens';
import { SessionType } from '@/lib/types';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const token = getTokenById(id);

    if (!token) {
      return NextResponse.json({ error: 'Token booking not found.' }, { status: 404 });
    }

    const queue = getPatientQueuePosition(token);

    return NextResponse.json({
      token,
      queue,
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Server error' }, { status: 500 });
  }
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await req.json();
    const { action, newDate, newSession } = body;

    if (action === 'cancel') {
      const updated = cancelTokenBooking(id);
      return NextResponse.json({ success: true, token: updated });
    }

    if (action === 'reschedule') {
      if (!newDate || !newSession) {
        return NextResponse.json({ error: 'Please provide new date and session.' }, { status: 400 });
      }
      const newBooking = rescheduleTokenBooking(id, newDate, newSession as SessionType);
      return NextResponse.json({ success: true, booking: newBooking });
    }

    return NextResponse.json({ error: 'Invalid action.' }, { status: 400 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Operation failed.' }, { status: 400 });
  }
}
