'use client';

import { usePathname } from 'next/navigation';
import AdminShell from '@/components/admin/AdminShell';

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  // Render login page and forbidden screen standalone without sidebar shell
  if (pathname === '/admin' || pathname === '/admin/forbidden') {
    return <>{children}</>;
  }

  return <AdminShell>{children}</AdminShell>;
}
