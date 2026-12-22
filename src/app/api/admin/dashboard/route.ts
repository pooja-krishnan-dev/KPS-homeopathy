import { NextRequest, NextResponse } from 'next/server';
import { requireAdminSession } from '@/lib/auth';
import { getDashboardSummary } from '@/lib/admin-store';

export async function GET(req: NextRequest) {
  const auth = await requireAdminSession(req, ['owner', 'receptionist', 'doctor']);
  if ('errorResponse' in auth) return auth.errorResponse;

  const summary = getDashboardSummary(auth.session);
  return NextResponse.json(summary);
}
