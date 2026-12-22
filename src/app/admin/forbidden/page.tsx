'use client';

import Link from 'next/link';
import { ShieldX, ArrowLeft } from 'lucide-react';

export default function AdminForbiddenPage() {
  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white dark:bg-slate-900 rounded-2xl border border-subtle dark:border-slate-800 p-8 text-center shadow-sm space-y-4">
        <div className="w-14 h-14 mx-auto rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 flex items-center justify-center">
          <ShieldX size={28} className="text-rose-600 dark:text-rose-400" />
        </div>
        <h1 className="font-heading text-2xl font-bold text-slate-dark dark:text-slate-100">
          Access Restricted
        </h1>
        <p className="text-sm text-slate-muted dark:text-slate-400">
          Your current staff role does not have permission to open this page. Contact the Clinic Owner if you require elevated access.
        </p>
        <Link
          href="/admin/dashboard"
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-primary text-white text-sm font-bold rounded-xl hover:bg-primary-dark transition"
        >
          <ArrowLeft size={16} /> Return to Dashboard
        </Link>
      </div>
    </div>
  );
}
