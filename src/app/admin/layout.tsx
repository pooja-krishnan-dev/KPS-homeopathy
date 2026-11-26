'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { LogOut, MessageCircle, FileText, ArrowLeft } from 'lucide-react';

export default function AdminLayout({ children }: { children: React.ReactNode; }) {
  const [checking, setChecking] = useState(true);
  const router = useRouter();

  useEffect(() => {
    // Check auth on client side by trying to fetch admin data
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
      <div className="min-h-screen bg-cream dark:bg-charcoal flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-2 border-sage border-t-transparent rounded-full" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-cream dark:bg-charcoal">
      {/* Admin nav */}
      <nav className="bg-charcoal text-cream px-4 sm:px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link href="/" className="flex items-center gap-2 text-cream/60 hover:text-cream transition text-sm">
            <ArrowLeft size={16} />
            <span className="hidden sm:inline">Back to Site</span>
          </Link>
          <span className="text-cream/30">|</span>
          <span className="font-heading font-semibold text-cream">Admin Dashboard</span>
        </div>
        <div className="flex items-center gap-2">
          <Link href="/admin/submissions" className="flex items-center gap-1.5 px-3 py-1.5 text-sm text-cream/70 hover:text-cream hover:bg-white/10 rounded-lg transition">
            <FileText size={15} />
            <span className="hidden sm:inline">Submissions</span>
          </Link>
          <Link href="/admin/chat" className="flex items-center gap-1.5 px-3 py-1.5 text-sm text-cream/70 hover:text-cream hover:bg-white/10 rounded-lg transition">
            <MessageCircle size={15} />
            <span className="hidden sm:inline">Chat</span>
          </Link>
          <button
            onClick={handleLogout}
            className="flex items-center gap-1.5 px-3 py-1.5 text-sm text-cream/70 hover:text-red-300 hover:bg-red-900/20 rounded-lg transition cursor-pointer"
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
