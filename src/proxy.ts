import { NextRequest, NextResponse } from 'next/server';
import { SESSION_COOKIE_NAME, verifySessionToken } from '@/lib/session-token';
import { StaffRole } from '@/lib/types';

const ROLE_ROUTE_PERMISSIONS: Array<{ prefix: string; roles: StaffRole[] }> = [
  { prefix: '/admin/settings', roles: ['owner'] },
  { prefix: '/admin/reports', roles: ['owner'] },
  { prefix: '/admin/staff', roles: ['owner'] },
  { prefix: '/admin/doctors', roles: ['owner'] },
  { prefix: '/admin/submissions', roles: ['owner', 'receptionist'] },
  { prefix: '/admin/patients', roles: ['owner', 'receptionist', 'doctor'] },
  { prefix: '/admin/tokens', roles: ['owner', 'receptionist', 'doctor'] },
  { prefix: '/admin/chat', roles: ['owner', 'receptionist', 'doctor'] },
  { prefix: '/admin/dashboard', roles: ['owner', 'receptionist', 'doctor'] },
];

export async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // Allow auth endpoints and public routes
  if (pathname.startsWith('/api/admin/auth')) {
    return NextResponse.next();
  }

  const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  const session = await verifySessionToken(token);

  // Handle /admin login page itself
  if (pathname === '/admin') {
    if (session) {
      return NextResponse.redirect(new URL('/admin/dashboard', req.url));
    }
    return NextResponse.next();
  }

  // Handle /admin/forbidden page
  if (pathname === '/admin/forbidden') {
    if (!session) {
      return NextResponse.redirect(new URL('/admin', req.url));
    }
    return NextResponse.next();
  }

  // Protect all /api/admin/* endpoints
  if (pathname.startsWith('/api/admin')) {
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    return NextResponse.next();
  }

  // Protect all /admin/* UI pages
  if (pathname.startsWith('/admin/')) {
    if (!session) {
      const loginUrl = new URL('/admin', req.url);
      loginUrl.searchParams.set('expired', '1');
      const res = NextResponse.redirect(loginUrl);
      res.cookies.delete(SESSION_COOKIE_NAME);
      return res;
    }

    const rule = ROLE_ROUTE_PERMISSIONS.find(r => pathname.startsWith(r.prefix));
    if (rule && !rule.roles.includes(session.role)) {
      return NextResponse.rewrite(new URL('/admin/forbidden', req.url), { status: 403 });
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/admin', '/admin/:path*', '/api/admin/:path*'],
};
