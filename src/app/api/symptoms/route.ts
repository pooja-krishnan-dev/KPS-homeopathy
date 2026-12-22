import { NextRequest, NextResponse } from 'next/server';
import { addSubmission, getSubmissions } from '@/lib/store';
import { requireAdminSession } from '@/lib/auth';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { name, age, phone, condition, symptoms, duration, preferred_doctor, preferred_time, consent } = body;

    if (!name || !age || !phone || !condition || !symptoms || !duration || !consent) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    const submission = addSubmission({
      name,
      age: Number(age),
      phone,
      condition,
      symptoms,
      duration,
      preferred_doctor: preferred_doctor || '',
      preferred_time: preferred_time || '',
      consent: Boolean(consent),
    });
    return NextResponse.json({ success: true, id: submission.id }, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function GET(req: NextRequest) {
  const auth = await requireAdminSession(req, ['owner', 'receptionist']);
  if ('errorResponse' in auth) return auth.errorResponse;
  const submissions = getSubmissions();
  return NextResponse.json({ submissions });
}
