'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  LayoutDashboard,
  Ticket,
  Sliders,
  Users,
  FileText,
  MessageCircle,
  Stethoscope,
  BarChart3,
  ShieldCheck,
  LogOut,
  Menu,
  X,
  ArrowLeft,
  Calendar,
  Clock,
} from 'lucide-react';
import { PublicStaffUser, StaffRole } from '@/lib/types';
import { adminFetch } from '@/lib/admin-client';

interface NavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ size?: number; className?: string }>;
  roles: StaffRole[];
}

const NAV_ITEMS: NavItem[] = [
  { href: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard, roles: ['owner', 'receptionist', 'doctor'] },
  { href: '/admin/tokens', label: 'Token Queue', icon: Ticket, roles: ['owner', 'receptionist', 'doctor'] },
  { href: '/admin/patients', label: 'Patients', icon: Users, roles: ['owner', 'receptionist', 'doctor'] },
  { href: '/admin/submissions', label: 'Symptom Entries', icon: FileText, roles: ['owner', 'receptionist'] },
  { href: '/admin/chat', label: 'Chat Inbox', icon: MessageCircle, roles: ['owner', 'receptionist', 'doctor'] },
  { href: '/admin/doctors', label: 'Doctors', icon: Stethoscope, roles: ['owner'] },
  { href: '/admin/settings', label: 'Appointment Settings', icon: Sliders, roles: ['owner'] },
  { href: '/admin/reports', label: 'Reports & Export', icon: BarChart3, roles: ['owner'] },
  { href: '/admin/staff', label: 'Staff & Audit Log', icon: ShieldCheck, roles: ['owner'] },
];

const INACTIVITY_MS = 30 * 60 * 1000;

export default function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();

  const [user, setUser] = useState<PublicStaffUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [todayLabel, setTodayLabel] = useState('');
  const [idleRemainingMin, setIdleRemainingMin] = useState(30);

  const lastActivityRef = useRef<number>(0);
  const lastTouchPingRef = useRef<number>(0);

  const handleLogout = async (expired = false) => {
    await adminFetch('/api/admin/auth', { method: 'DELETE' }).catch(() => {});
    router.replace(expired ? '/admin?expired=1' : '/admin');
  };

  useEffect(() => {
    setTodayLabel(
      new Date().toLocaleDateString('en-IN', {
        timeZone: 'Asia/Kolkata',
        weekday: 'short',
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      })
    );

    fetch('/api/admin/auth?touch=1', { credentials: 'same-origin' })
      .then(async res => {
        if (!res.ok) {
          router.replace('/admin');
          return;
        }
        const data = await res.json();
        if (!data.authenticated || !data.user) {
          router.replace('/admin');
          return;
        }
        setUser(data.user);
        setLoading(false);
      })
      .catch(() => router.replace('/admin'));
  }, [router]);

  // 30-minute inactivity auto-logout & sliding session keepalive
  useEffect(() => {
    if (!user) return;
    lastActivityRef.current = Date.now();
    lastTouchPingRef.current = Date.now();

    const recordActivity = () => {
      const now = Date.now();
      lastActivityRef.current = now;
      setIdleRemainingMin(30);
      if (now - lastTouchPingRef.current > 4 * 60 * 1000) {
        lastTouchPingRef.current = now;
        fetch('/api/admin/auth?touch=1', { credentials: 'same-origin' }).catch(() => {});
      }
    };

    const events = ['mousedown', 'keydown', 'touchstart', 'scroll'];
    events.forEach(ev => window.addEventListener(ev, recordActivity, { passive: true }));

    const timer = setInterval(() => {
      const elapsed = Date.now() - lastActivityRef.current;
      const remaining = Math.max(0, Math.ceil((INACTIVITY_MS - elapsed) / 60000));
      setIdleRemainingMin(remaining);
      if (elapsed >= INACTIVITY_MS) {
        handleLogout(true);
      }
    }, 15000);

    return () => {
      events.forEach(ev => window.removeEventListener(ev, recordActivity));
      clearInterval(timer);
    };
  }, [user]);

  useEffect(() => {
    setSidebarOpen(false);
  }, [pathname]);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center">
        <div className="text-center space-y-3">
          <div className="animate-spin w-8 h-8 border-2 border-primary border-t-transparent rounded-full mx-auto" />
          <p className="text-xs font-medium text-slate-muted">Verifying staff session…</p>
        </div>
      </div>
    );
  }

  if (!user) return null;

  const visibleNav = NAV_ITEMS.filter(item => item.roles.includes(user.role));
  const roleBadgeColor: Record<StaffRole, string> = {
    owner: 'bg-amber-400/20 text-amber-200 border-amber-400/40',
    receptionist: 'bg-teal-400/20 text-teal-100 border-teal-400/40',
    doctor: 'bg-emerald-400/20 text-emerald-100 border-emerald-400/40',
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-dark dark:text-slate-100 flex">
      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-950/50 backdrop-blur-xs lg:hidden"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Left Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-primary-dark dark:bg-slate-900 text-white border-r border-teal-800/60 dark:border-slate-800 flex flex-col transition-transform duration-200 lg:static lg:translate-x-0 print:hidden ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
        aria-label="Admin Navigation"
      >
        <div className="px-4 py-4 border-b border-teal-800/60 dark:border-slate-800 flex items-center justify-between">
          <div>
            <p className="font-heading font-bold text-base leading-tight text-white">
              KPS Homeopathy
            </p>
            <p className="text-[11px] text-teal-200/80">Staff Admin Console</p>
          </div>
          <button
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden p-1.5 rounded-lg text-teal-200 hover:bg-white/10"
            aria-label="Close sidebar"
          >
            <X size={18} />
          </button>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {visibleNav.map(item => {
            const Icon = item.icon;
            const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
                  active
                    ? 'bg-primary text-white shadow-xs ring-1 ring-white/15'
                    : 'text-teal-100/80 hover:text-white hover:bg-white/10'
                }`}
              >
                <Icon size={18} className={active ? 'text-amber-300' : 'text-teal-200/80'} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="p-3 border-t border-teal-800/60 dark:border-slate-800 space-y-2">
          <Link
            href="/"
            className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium text-teal-100/80 hover:text-white hover:bg-white/10 transition-colors"
          >
            <ArrowLeft size={15} />
            <span>Public Clinic Website</span>
          </Link>
          <button
            onClick={() => handleLogout(false)}
            className="w-full flex items-center gap-2 px-3 py-2.5 rounded-xl text-xs font-semibold text-rose-200 hover:text-white hover:bg-rose-900/50 transition-colors cursor-pointer"
          >
            <LogOut size={15} />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 bg-white/95 dark:bg-slate-900/95 backdrop-blur-sm border-b border-subtle dark:border-slate-800 px-4 sm:px-6 py-3 flex items-center justify-between gap-3 print:hidden">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-xl border border-subtle dark:border-slate-700 text-slate-dark dark:text-slate-100 hover:bg-mint cursor-pointer"
              aria-label="Open menu"
            >
              <Menu size={18} />
            </button>
            <div className="min-w-0">
              <h2 className="font-heading font-bold text-sm sm:text-base text-slate-dark dark:text-slate-50 truncate">
                Multi Speciality Homeopathic Clinic
              </h2>
              <p className="text-[11px] text-slate-muted dark:text-slate-400 flex items-center gap-2">
                <span className="inline-flex items-center gap-1">
                  <Calendar size={11} /> {todayLabel || 'IST'}
                </span>
                <span className="hidden sm:inline">· Puthiyatta, Kanhangad</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <div
              className="hidden md:flex items-center gap-1 text-[11px] text-slate-muted dark:text-slate-400 px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800"
              title="Auto-logout after 30 minutes of inactivity"
            >
              <Clock size={12} />
              <span>Idle timeout: {idleRemainingMin}m</span>
            </div>
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-primary-dark text-white text-xs">
              <div className="text-right hidden sm:block">
                <p className="font-semibold leading-tight">{user.name}</p>
                <p className="text-[10px] text-teal-200/80">{user.email}</p>
              </div>
              <span
                className={`px-2 py-0.5 rounded-md border text-[10px] font-bold uppercase tracking-wider ${
                  roleBadgeColor[user.role]
                }`}
              >
                {user.role}
              </span>
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
