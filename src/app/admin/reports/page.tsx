'use client';

import { useEffect, useState } from 'react';
import { adminFetch } from '@/lib/admin-client';
import { Download, BarChart3, Clock, Calendar } from 'lucide-react';

interface ReportPayload {
  period: 'daily' | 'weekly' | 'monthly';
  startDate: string;
  endDate: string;
  summary: {
    booked: number;
    done: number;
    skipped: number;
    cancelled: number;
    noShowRate: number;
    busiestDay: string;
    busiestSession: string;
    averageWaitMin: number;
  };
  byDoctor: Array<{
    doctorId: string;
    doctorName: string;
    booked: number;
    done: number;
    skipped: number;
    cancelled: number;
  }>;
  dailyRows: Array<{
    date: string;
    booked: number;
    done: number;
    skipped: number;
    cancelled: number;
  }>;
}

export default function ReportsPage() {
  const [period, setPeriod] = useState<'daily' | 'weekly' | 'monthly'>('weekly');
  const [report, setReport] = useState<ReportPayload | null>(null);
  const [loading, setLoading] = useState(true);

  const loadReport = async (p = period) => {
    setLoading(true);
    try {
      const res = await adminFetch(`/api/admin/reports?period=${p}`);
      if (res.ok) {
        setReport(await res.json());
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReport(period);
  }, [period]);

  const handleExportCsv = () => {
    window.location.href = `/api/admin/reports?period=${period}&format=csv`;
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-heading text-2xl font-bold">Clinic Reports & Analytics</h1>
          <p className="text-xs sm:text-sm text-slate-muted">
            Owner-only consultation metrics, no-show rates, and CSV export
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex rounded-xl bg-white dark:bg-slate-900 border border-subtle dark:border-slate-800 p-1">
            {(['daily', 'weekly', 'monthly'] as const).map(p => (
              <button
                key={p}
                onClick={() => setPeriod(p)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-bold capitalize cursor-pointer ${
                  period === p ? 'bg-primary text-white' : 'text-slate-muted hover:text-slate-dark'
                }`}
              >
                {p}
              </button>
            ))}
          </div>

          <button
            onClick={handleExportCsv}
            className="inline-flex items-center gap-2 px-4 py-2 bg-accent hover:bg-accent-hover text-slate-950 text-xs sm:text-sm font-bold rounded-xl shadow-xs cursor-pointer"
          >
            <Download size={15} /> Export CSV
          </button>
        </div>
      </div>

      {loading || !report ? (
        <div className="flex justify-center py-20">
          <div className="animate-spin w-8 h-8 border-2 border-primary border-t-transparent rounded-full" />
        </div>
      ) : (
        <>
          <p className="text-xs text-slate-muted flex items-center gap-1.5">
            <Calendar size={13} /> Period: <strong>{report.startDate}</strong> to{' '}
            <strong>{report.endDate}</strong> (IST)
          </p>

          {/* Summary Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-subtle dark:border-slate-800">
              <p className="text-xs text-slate-muted font-semibold">Booked</p>
              <p className="text-2xl font-extrabold text-primary">{report.summary.booked}</p>
            </div>
            <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-subtle dark:border-slate-800">
              <p className="text-xs text-slate-muted font-semibold">Completed (Done)</p>
              <p className="text-2xl font-extrabold text-emerald-600">{report.summary.done}</p>
            </div>
            <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-subtle dark:border-slate-800">
              <p className="text-xs text-slate-muted font-semibold">Skipped / No-Show</p>
              <p className="text-2xl font-extrabold text-amber-600">
                {report.summary.skipped}{' '}
                <span className="text-xs font-semibold text-slate-muted">
                  ({report.summary.noShowRate}%)
                </span>
              </p>
            </div>
            <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-subtle dark:border-slate-800">
              <p className="text-xs text-slate-muted font-semibold">Cancelled</p>
              <p className="text-2xl font-extrabold text-rose-600">{report.summary.cancelled}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-subtle dark:border-slate-800 flex items-center gap-3">
              <BarChart3 size={22} className="text-primary" />
              <div>
                <p className="text-xs text-slate-muted">Busiest Day</p>
                <p className="font-bold text-sm">{report.summary.busiestDay}</p>
              </div>
            </div>
            <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-subtle dark:border-slate-800 flex items-center gap-3">
              <Calendar size={22} className="text-primary" />
              <div>
                <p className="text-xs text-slate-muted">Busiest Session</p>
                <p className="font-bold text-sm">{report.summary.busiestSession}</p>
              </div>
            </div>
            <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-subtle dark:border-slate-800 flex items-center gap-3">
              <Clock size={22} className="text-primary" />
              <div>
                <p className="text-xs text-slate-muted">Average Wait Time</p>
                <p className="font-bold text-sm">{report.summary.averageWaitMin} mins</p>
              </div>
            </div>
          </div>

          {/* Per-Doctor Table */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-subtle dark:border-slate-800 overflow-hidden shadow-2xs">
            <div className="px-5 py-3.5 border-b border-subtle dark:border-slate-800">
              <h2 className="font-heading font-bold text-base">Doctor Performance Summary</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 dark:bg-slate-800/60 text-xs uppercase text-slate-muted">
                  <tr>
                    <th className="px-5 py-3">Doctor</th>
                    <th className="px-5 py-3">Booked</th>
                    <th className="px-5 py-3">Done</th>
                    <th className="px-5 py-3">Skipped</th>
                    <th className="px-5 py-3">Cancelled</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-subtle dark:divide-slate-800">
                  {report.byDoctor.map(row => (
                    <tr key={row.doctorId}>
                      <td className="px-5 py-3 font-semibold">{row.doctorName}</td>
                      <td className="px-5 py-3">{row.booked}</td>
                      <td className="px-5 py-3 text-emerald-700 font-semibold">{row.done}</td>
                      <td className="px-5 py-3 text-amber-700">{row.skipped}</td>
                      <td className="px-5 py-3 text-rose-600">{row.cancelled}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
