import { NextRequest, NextResponse } from 'next/server';
import { getClientIp, logAuditEvent, requireAdminSession } from '@/lib/auth';
import {
  addDoctorLeaveRange,
  getAllDoctors,
  getSessionSettings,
  removeDoctorLeaveRange,
  updateSessionSettings,
} from '@/lib/tokens';
import { isValidDateString, sanitizeText } from '@/lib/sanitize';

export async function GET(req: NextRequest) {
  const auth = await requireAdminSession(req, ['owner']);
  if ('errorResponse' in auth) return auth.errorResponse;

  return NextResponse.json({
    settings: getSessionSettings(),
    doctors: getAllDoctors(true),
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

    if (action === 'update_settings') {
      const s = body.settings || {};
      const updated = updateSessionSettings({
        max_tokens_per_doctor: Math.max(1, Math.min(100, Number(s.max_tokens_per_doctor) || 30)),
        walkin_reserve_percent: Math.max(0, Math.min(90, Number(s.walkin_reserve_percent) ?? 30)),
        cutoff_minutes_before_end: Math.max(0, Math.min(180, Number(s.cutoff_minutes_before_end) ?? 60)),
        new_patient_consult_min: Math.max(3, Math.min(60, Number(s.new_patient_consult_min) || 12)),
        followup_consult_min: Math.max(2, Math.min(45, Number(s.followup_consult_min) || 7)),
        skip_wait_minutes: Math.max(5, Math.min(60, Number(s.skip_wait_minutes) || 15)),
        is_paused: typeof s.is_paused === 'boolean' ? s.is_paused : undefined,
        delay_message: s.delay_message !== undefined ? sanitizeText(s.delay_message, 200) : undefined,
      });

      logAuditEvent({
        session,
        action: 'UPDATE_APPOINTMENT_SETTINGS',
        targetType: 'settings',
        details: `Updated token limit=${updated.max_tokens_per_doctor}, reserve=${updated.walkin_reserve_percent}%, cutoff=${updated.cutoff_minutes_before_end}m`,
        ip,
      });

      return NextResponse.json({ success: true, settings: updated });
    }

    if (action === 'add_holiday') {
      const date = body.date;
      if (!isValidDateString(date)) {
        return NextResponse.json({ error: 'Invalid date format (YYYY-MM-DD).' }, { status: 400 });
      }
      const current = getSessionSettings();
      const holidayDates = current.holiday_dates.includes(date)
        ? current.holiday_dates
        : [...current.holiday_dates, date].sort();
      const updated = updateSessionSettings({ holiday_dates: holidayDates });
      logAuditEvent({
        session,
        action: 'ADD_HOLIDAY',
        targetType: 'settings',
        targetId: date,
        details: `Added clinic holiday date ${date}`,
        ip,
      });
      return NextResponse.json({ success: true, settings: updated });
    }

    if (action === 'remove_holiday') {
      const date = body.date;
      const current = getSessionSettings();
      const updated = updateSessionSettings({
        holiday_dates: current.holiday_dates.filter(d => d !== date),
      });
      logAuditEvent({
        session,
        action: 'REMOVE_HOLIDAY',
        targetType: 'settings',
        targetId: date,
        details: `Removed clinic holiday date ${date}`,
        ip,
      });
      return NextResponse.json({ success: true, settings: updated });
    }

    if (action === 'add_leave_range') {
      const { doctorId, start, end, reason } = body;
      if (!isValidDateString(start) || !isValidDateString(end)) {
        return NextResponse.json({ error: 'Valid start and end dates are required.' }, { status: 400 });
      }
      const doctor = addDoctorLeaveRange(doctorId, start, end, reason);
      logAuditEvent({
        session,
        action: 'ADD_DOCTOR_LEAVE_RANGE',
        targetType: 'doctor',
        targetId: doctorId,
        details: `Added leave range ${start} to ${end} for ${doctor.name}`,
        ip,
      });
      return NextResponse.json({ success: true, doctor });
    }

    if (action === 'remove_leave_range') {
      const { doctorId, rangeId } = body;
      const doctor = removeDoctorLeaveRange(doctorId, rangeId);
      logAuditEvent({
        session,
        action: 'REMOVE_DOCTOR_LEAVE_RANGE',
        targetType: 'doctor',
        targetId: doctorId,
        details: `Removed leave range ${rangeId} for ${doctor.name}`,
        ip,
      });
      return NextResponse.json({ success: true, doctor });
    }

    return NextResponse.json({ error: 'Unknown settings action' }, { status: 400 });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Settings update failed.' },
      { status: 400 }
    );
  }
}
