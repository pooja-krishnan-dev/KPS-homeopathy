'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { LogOut, MessageCircle, FileText, ArrowLeft, Ticket } from 'lucide-react';

export default function AdminLayout({ children }: { children: React.ReactNode; }) {
  const [checking, setChecking] = useState(true);
  const router = useRouter();

  useEffect(() => {
    fetch('/api/symptoms')
      .then(res => {
        if (res.status === 401) router.replace('/admin');
        else setChecking(false);
      })
      .catch(() => router.replace('/admin'));
  }, [router]);

  const handleLogout = async () => {
    await fetch('/api/admin/auth', { method: 'DELETE' });
    router.replace('/admin');
  };

  if (checking) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-2 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-dark dark:text-slate-100">
      {/* Admin Top Navigation */}
      <nav className="bg-primary-dark dark:bg-slate-900 border-b border-teal-800 dark:border-slate-800 text-white px-4 sm:px-6 py-3.5 flex items-center justify-between">
        <div className="flex items-center gap-3 sm:gap-4">
          <Link
            href="/"
            className="flex items-center gap-1.5 text-xs sm:text-sm text-teal-100/80 hover:text-white transition-colors"
          >
            <ArrowLeft size={16} />
            <span className="hidden sm:inline">Back to Clinic Site</span>
          </Link>
          <span className="text-teal-700 dark:text-slate-700">|</span>
          <span className="font-heading font-bold text-sm sm:text-base text-white">
            Clinic Dashboard
          </span>
        </div>
        <div className="flex items-center gap-1 sm:gap-2">
          <Link
            href="/admin/tokens"
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs sm:text-sm font-semibold text-accent hover:text-white hover:bg-white/10 rounded-lg transition-colors"
          >
            <Ticket size={15} />
            <span className="hidden sm:inline">Tokens Queue</span>
          </Link>
          <Link
            href="/admin/submissions"
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs sm:text-sm font-medium text-teal-100 hover:text-white hover:bg-white/10 rounded-lg transition-colors"
          >
            <FileText size={15} />
            <span className="hidden sm:inline">Submissions</span>
          </Link>
          <Link
            href="/admin/chat"
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs sm:text-sm font-medium text-teal-100 hover:text-white hover:bg-white/10 rounded-lg transition-colors"
          >
            <MessageCircle size={15} />
            <span className="hidden sm:inline">Live Chat</span>
          </Link>
          <button
            onClick={handleLogout}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs sm:text-sm font-medium text-rose-200 hover:text-white hover:bg-rose-900/40 rounded-lg transition-colors cursor-pointer"
          >
            <LogOut size={15} />
            <span className="hidden sm:inline">Logout</span>
          </button>
        </div>
      </nav>
      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
        {children}
      </main>
    </div>
  );
}
