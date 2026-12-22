'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Ticket,
  PlayCircle,
  Clock,
  CheckCircle2,
  FastForward,
  Ban,
  UserPlus,
  FileText,
  MessageCircle,
  RefreshCw,
  ArrowRight,
  Stethoscope,
} from 'lucide-react';
import { adminFetch } from '@/lib/admin-client';

interface DashboardData {
  today: string;
  stats: {
    booked: number;
    serving: number;
    waiting: number;
    done: number;
    skipped: number;
    cancelled: number;
    walkins: number;
    newSymptoms: number;
    unreadChats: number;
  };
  doctorQueues: Array<{
    doctorId: string;
    doctorName: string;
    qualifications: string;
    nowServing: number | null;
    nowServingPatient: string | null;
    waiting: number;
    done: number;
    total: number;
  }>;
  last7Days: Array<{
    date: string;
    label: string;
    total: number;
    done: number;
  }>;
}

export default function AdminDashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDashboard = async () => {
    try {
      const res = await adminFetch('/api/admin/dashboard');
      if (!res.ok) throw new Error('Unable to load dashboard summary.');
      setData(await res.json());
      setError('');
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Error loading dashboard.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
    const timer = setInterval(loadDashboard, 6000);
    return () => clearInterval(timer);
  }, []);

  if (loading && !data) {
    return (
      <div className="flex justify-center py-20">
        <div className="animate-spin w-8 h-8 border-2 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  if (error && !data) {
    return (
      <div className="bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800 rounded-2xl p-6 text-center text-rose-700 dark:text-rose-300 text-sm">
        {error}
      </div>
    );
  }

  if (!data) return null;

  const statCards = [
    { label: 'Tokens Booked', value: data.stats.booked, icon: Ticket, color: 'text-primary bg-teal-50 dark:bg-teal-950/40' },
    { label: 'Now Serving', value: data.stats.serving, icon: PlayCircle, color: 'text-emerald-700 bg-emerald-50 dark:bg-emerald-950/40' },
    { label: 'Waiting', value: data.stats.waiting, icon: Clock, color: 'text-amber-700 bg-amber-50 dark:bg-amber-950/40' },
    { label: 'Done', value: data.stats.done, icon: CheckCircle2, color: 'text-teal-800 bg-teal-50 dark:bg-teal-950/40' },
    { label: 'Skipped', value: data.stats.skipped, icon: FastForward, color: 'text-orange-700 bg-orange-50 dark:bg-orange-950/40' },
    { label: 'Cancelled', value: data.stats.cancelled, icon: Ban, color: 'text-rose-700 bg-rose-50 dark:bg-rose-950/40' },
    { label: 'Walk-ins Today', value: data.stats.walkins, icon: UserPlus, color: 'text-indigo-700 bg-indigo-50 dark:bg-indigo-950/40' },
    { label: 'New Symptoms', value: data.stats.newSymptoms, icon: FileText, color: 'text-primary bg-mint dark:bg-teal-950/40' },
    { label: 'Unread Chats', value: data.stats.unreadChats, icon: MessageCircle, color: 'text-amber-700 bg-amber-50 dark:bg-amber-950/40' },
  ];

  const maxDayTotal = Math.max(1, ...data.last7Days.map(d => d.total));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-heading text-2xl font-bold text-slate-dark dark:text-slate-100">
            Today at a Glance
          </h1>
          <p className="text-xs sm:text-sm text-slate-muted dark:text-slate-400">
            Live clinic metrics for {data.today} (IST)
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={loadDashboard}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-subtle dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-primary hover:bg-mint cursor-pointer"
          >
            <RefreshCw size={14} /> Refresh
          </button>
          <Link
            href="/admin/tokens"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-accent hover:bg-accent-hover text-slate-950 text-xs sm:text-sm font-bold shadow-xs"
          >
            Open Token Queue <ArrowRight size={15} />
          </Link>
        </div>
      </div>

      {/* 9 KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4">
        {statCards.map(card => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="bg-white dark:bg-slate-900 rounded-2xl border border-subtle dark:border-slate-800 p-4 shadow-2xs flex items-center gap-3"
            >
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${card.color}`}>
                <Icon size={18} />
              </div>
              <div className="min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-muted dark:text-slate-400 truncate">
                  {card.label}
                </p>
                <p className="text-2xl font-extrabold text-slate-dark dark:text-slate-100 leading-tight">
                  {card.value}
                </p>
              </div>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Per-Doctor Live Queue Summary */}
        <div className="lg:col-span-2 bg-white dark:bg-slate-900 rounded-2xl border border-subtle dark:border-slate-800 p-5 shadow-2xs">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-heading text-lg font-bold flex items-center gap-2">
              <Stethoscope size={18} className="text-primary" />
              Per-Doctor Live Queue Summary
            </h2>
            <Link href="/admin/tokens" className="text-xs font-semibold text-primary hover:underline">
              Manage Queue
            </Link>
          </div>

          {data.doctorQueues.length === 0 ? (
            <p className="text-sm text-slate-muted py-8 text-center">No active doctor queues.</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {data.doctorQueues.map(doc => (
                <div
                  key={doc.doctorId}
                  className="p-4 rounded-xl border border-subtle dark:border-slate-800 bg-mint/40 dark:bg-slate-800/40 space-y-2.5"
                >
                  <div>
                    <p className="font-bold text-sm text-slate-dark dark:text-slate-100 truncate">
                      {doc.doctorName}
                    </p>
                    <p className="text-[11px] text-primary dark:text-teal-400 font-medium truncate">
                      {doc.qualifications}
                    </p>
                  </div>
                  <div className="py-2 px-3 rounded-lg bg-white dark:bg-slate-900 border border-subtle dark:border-slate-700 text-center">
                    <p className="text-[10px] uppercase font-bold text-slate-muted">Now Serving</p>
                    <p className="text-xl font-extrabold text-primary">
                      {doc.nowServing ? `#${doc.nowServing}` : 'Idle'}
                    </p>
                    {doc.nowServingPatient && (
                      <p className="text-[11px] text-slate-muted truncate">{doc.nowServingPatient}</p>
                    )}
                  </div>
                  <div className="flex justify-between text-xs pt-1">
                    <span className="text-amber-700 dark:text-amber-400 font-semibold">
                      Waiting: {doc.waiting}
                    </span>
                    <span className="text-emerald-700 dark:text-emerald-400 font-semibold">
                      Done: {doc.done}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Last 7 Days Visits Chart */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-subtle dark:border-slate-800 p-5 shadow-2xs flex flex-col">
          <h2 className="font-heading text-lg font-bold mb-1">Last 7 Days Visits</h2>
          <p className="text-xs text-slate-muted dark:text-slate-400 mb-4">
            Daily total tokens vs completed
          </p>

          <div className="flex-1 flex items-end justify-between gap-2 min-h-[170px] pt-4 border-b border-subtle dark:border-slate-800 pb-2">
            {data.last7Days.map(day => {
              const totalPct = Math.round((day.total / maxDayTotal) * 100);
              const donePct = day.total > 0 ? Math.round((day.done / day.total) * 100) : 0;
              return (
                <div key={day.date} className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end">
                  <span className="text-[10px] font-bold text-slate-dark dark:text-slate-200">
                    {day.total}
                  </span>
                  <div
                    className="w-full max-w-[28px] rounded-t-lg bg-teal-100 dark:bg-teal-950/60 relative overflow-hidden transition-all"
                    style={{ height: `${Math.max(8, totalPct)}%` }}
                    title={`${day.label}: ${day.total} booked, ${day.done} done`}
                  >
                    <div
                      className="absolute bottom-0 inset-x-0 bg-primary rounded-t-md"
                      style={{ height: `${donePct}%` }}
                    />
                  </div>
                  <span className="text-[10px] text-slate-muted dark:text-slate-400 text-center leading-tight">
                    {day.label.split(' ')[0]}
                  </span>
                </div>
              );
            })}
          </div>
          <div className="flex items-center justify-center gap-4 pt-3 text-[11px] text-slate-muted">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-teal-100 border border-primary/30" /> Booked
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-primary" /> Completed
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
