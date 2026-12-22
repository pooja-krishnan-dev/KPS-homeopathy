'use client';

import { useState, useEffect, Suspense } from 'react';
import { useParams } from 'next/navigation';
import { TokenBooking, SessionType } from '@/lib/types';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import MobileBottomBar from '@/components/layout/MobileBottomBar';
import Button from '@/components/ui/Button';
import {
  Clock,
  User,
  Phone,
  AlertTriangle,
  BellRing,
  RotateCcw,
  Ban,
  CheckCircle2,
  RefreshCw,
  Search,
} from 'lucide-react';
import Link from 'next/link';

interface QueueData {
  token: TokenBooking;
  queue: {
    position: number;
    patientsAhead: number;
    nowServing: number | null;
    status: string;
    isPaused?: boolean;
    delayMessage?: string;
  };
}

function TokenQueueContent() {
  const params = useParams();
  const id = (params?.id as string) || '';

  const [data, setData] = useState<QueueData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Reschedule dialog state
  const [isRescheduling, setIsRescheduling] = useState(false);
  const [newDate, setNewDate] = useState('');
  const [newSession, setNewSession] = useState<SessionType>('morning');
  const [rescheduleLoading, setRescheduleLoading] = useState(false);

  // Cancel action state
  const [cancelLoading, setCancelLoading] = useState(false);

  const fetchQueue = async () => {
    if (!id) return;
    try {
      const res = await fetch(`/api/tokens/${id}`);
      if (!res.ok) {
        throw new Error('Token not found or expired.');
      }
      const json = await res.json();
      setData(json);
      setError(null);
    } catch (err: any) {
      setError(err.message || 'Unable to load token queue.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (id) {
      fetchQueue();
      const interval = setInterval(fetchQueue, 4000);
      return () => clearInterval(interval);
    }
  }, [id]);

  const handleCancel = async () => {
    if (!confirm('Are you sure you want to cancel this token? The slot will be released.')) return;
    setCancelLoading(true);
    try {
      const res = await fetch(`/api/tokens/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'cancel' }),
      });
      if (res.ok) {
        fetchQueue();
      } else {
        alert('Could not cancel token.');
      }
    } finally {
      setCancelLoading(false);
    }
  };

  const handleReschedule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDate) return;
    setRescheduleLoading(true);
    try {
      const res = await fetch(`/api/tokens/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'reschedule', newDate, newSession }),
      });
      const resJson = await res.json();
      if (res.ok && resJson.booking) {
        window.location.href = `/token/${resJson.booking.id}`;
      } else {
        alert(resJson.error || 'Failed to reschedule.');
      }
    } finally {
      setRescheduleLoading(false);
    }
  };

  if (loading && !data) {
    return (
      <div className="p-16 flex justify-center">
        <div className="animate-spin w-8 h-8 border-2 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-8 text-center bg-white dark:bg-slate-900 rounded-3xl border border-subtle dark:border-slate-800 space-y-4">
        <AlertTriangle size={36} className="text-rose-500 mx-auto" />
        <h2 className="font-heading text-xl font-bold text-slate-dark dark:text-slate-100">{error}</h2>
        <p className="text-xs text-slate-muted dark:text-slate-400">
          Please check your token link or search by phone number.
        </p>
        <Link
          href="/token"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-primary text-white text-xs font-bold"
        >
          <Search size={14} />
          <span>Search My Token</span>
        </Link>
      </div>
    );
  }

  if (!data) return null;

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between mb-2">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-primary dark:text-teal-400">
            Live Queue Tracker
          </span>
          <h1 className="font-heading text-2xl sm:text-3xl font-extrabold text-slate-dark dark:text-slate-50">
            Consultation Status
          </h1>
        </div>
        <button
          onClick={fetchQueue}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-subtle dark:border-slate-800 bg-white dark:bg-slate-900 text-xs font-semibold text-primary dark:text-teal-400 hover:bg-slate-50 transition"
          title="Refresh Queue"
        >
          <RefreshCw size={13} className={loading ? 'animate-spin' : ''} />
          <span>Live</span>
        </button>
      </div>

      {/* Queue Paused / Delay Notice */}
      {data.queue.isPaused && (
        <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/50 border border-amber-300 dark:border-amber-800 text-amber-900 dark:text-amber-200 flex items-center gap-3">
          <Clock size={20} className="shrink-0 text-amber-600" />
          <div>
            <p className="text-xs sm:text-sm font-bold">Queue Temporarily Paused</p>
            <p className="text-xs">
              {data.queue.delayMessage || 'Consultations will resume shortly. Thank you for your patience.'}
            </p>
          </div>
        </div>
      )}

      {/* Turn is Near Banner */}
      {(data.queue.status === 'booked' || data.queue.status === 'arrived') && data.queue.patientsAhead <= 3 && (
        <div className="p-4 rounded-2xl bg-amber-500 text-slate-950 font-bold flex items-center gap-3 shadow-md animate-pulse">
          <BellRing size={24} className="shrink-0" />
          <div>
            <p className="text-sm">Your turn is near!</p>
            <p className="text-xs font-medium opacity-90">
              There are {data.queue.patientsAhead} {data.queue.patientsAhead === 1 ? 'patient' : 'patients'} ahead of you. Please report to the reception desk.
            </p>
          </div>
        </div>
      )}

      {/* Status Notice if serving or done */}
      {data.token.status === 'serving' && (
        <div className="p-4 rounded-2xl bg-emerald-500 text-white font-bold flex items-center gap-3 shadow-md">
          <CheckCircle2 size={24} className="shrink-0" />
          <div>
            <p className="text-sm">It is your turn now!</p>
            <p className="text-xs font-normal opacity-95">Please proceed to {data.token.doctor_name}&apos;s consultation room.</p>
          </div>
        </div>
      )}

      {data.token.status === 'done' && (
        <div className="p-4 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-muted dark:text-slate-300 flex items-center gap-3 border border-subtle dark:border-slate-700">
          <CheckCircle2 size={20} className="text-emerald-500 shrink-0" />
          <p className="text-xs sm:text-sm font-semibold">Consultation completed. Thank you for visiting.</p>
        </div>
      )}

      {data.token.status === 'cancelled' && (
        <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 flex items-center gap-3 border border-rose-200 dark:border-rose-900">
          <Ban size={20} className="shrink-0" />
          <p className="text-xs sm:text-sm font-semibold">This token has been cancelled.</p>
        </div>
      )}

      {/* Live Queue Cards */}
      <div className="grid grid-cols-2 gap-4">
        {/* Now Serving Card */}
        <div className="bg-white dark:bg-slate-900 rounded-3xl border border-subtle dark:border-slate-800 p-5 text-center shadow-xs">
          <span className="text-xs font-semibold text-slate-muted dark:text-slate-400 block">
            Now Serving
          </span>
          <span className="font-heading text-4xl sm:text-5xl font-extrabold text-emerald-600 dark:text-teal-400 my-1 block">
            {data.queue.nowServing !== null ? `#${data.queue.nowServing}` : '—'}
          </span>
          <span className="text-[11px] text-slate-400">
            {data.queue.nowServing !== null ? 'In consultation' : 'Waiting for next patient'}
          </span>
        </div>

        {/* Your Token Card */}
        <div className="bg-white dark:bg-slate-900 rounded-3xl border-2 border-primary dark:border-teal-500 p-5 text-center shadow-xs">
          <span className="text-xs font-semibold text-slate-muted dark:text-slate-400 block">
            Your Token
          </span>
          <span className="font-heading text-4xl sm:text-5xl font-extrabold text-primary dark:text-teal-400 my-1 block">
            #{data.token.token_number}
          </span>
          <span className="text-[11px] font-bold text-slate-dark dark:text-slate-200">
            {data.queue.patientsAhead} {data.queue.patientsAhead === 1 ? 'patient' : 'patients'} ahead
          </span>
        </div>
      </div>

      {/* Booking Details Card */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-subtle dark:border-slate-800 p-6 shadow-xs space-y-4">
        <h3 className="font-heading text-base font-bold text-slate-dark dark:text-slate-100 pb-3 border-b border-subtle dark:border-slate-800">
          Appointment Details
        </h3>

        <div className="grid grid-cols-2 gap-4 text-xs sm:text-sm">
          <div>
            <span className="text-slate-muted dark:text-slate-400 block">Patient Name</span>
            <span className="font-semibold text-slate-dark dark:text-slate-100">{data.token.patient_name}</span>
          </div>
          <div>
            <span className="text-slate-muted dark:text-slate-400 block">Doctor</span>
            <span className="font-semibold text-slate-dark dark:text-slate-100">{data.token.doctor_name}</span>
          </div>
          <div>
            <span className="text-slate-muted dark:text-slate-400 block">Date & Session</span>
            <span className="font-semibold text-slate-dark dark:text-slate-100">
              {data.token.date} ({data.token.session === 'morning' ? 'Morning 9:30-1:30' : 'Evening 3:30-7:30'})
            </span>
          </div>
          <div>
            <span className="text-slate-muted dark:text-slate-400 block">Est. Consultation Time</span>
            <span className="font-semibold text-slate-dark dark:text-slate-100">{data.token.estimated_time}</span>
          </div>
        </div>

        {/* Cancel / Reschedule Actions */}
        {(data.token.status === 'booked' || data.token.status === 'arrived') && (
          <div className="pt-4 border-t border-subtle dark:border-slate-800 flex flex-wrap gap-2.5">
            <button
              onClick={() => setIsRescheduling(!isRescheduling)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-subtle dark:border-slate-700 text-xs font-semibold text-slate-dark dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition cursor-pointer"
            >
              <RotateCcw size={14} />
              <span>Reschedule Slot</span>
            </button>

            <button
              onClick={handleCancel}
              disabled={cancelLoading}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-rose-200 text-rose-600 dark:border-rose-900 dark:text-rose-400 text-xs font-semibold hover:bg-rose-50 dark:hover:bg-rose-950/20 transition cursor-pointer"
            >
              <Ban size={14} />
              <span>{cancelLoading ? 'Cancelling…' : 'Cancel Token'}</span>
            </button>
          </div>
        )}

        {/* Reschedule inline dialog */}
        {isRescheduling && (
          <form onSubmit={handleReschedule} className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-subtle dark:border-slate-700 space-y-3">
            <h4 className="text-xs font-bold text-slate-dark dark:text-slate-100">
              Select New Date & Session
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-muted dark:text-slate-400 mb-1">
                  New Date (YYYY-MM-DD)
                </label>
                <input
                  type="date"
                  required
                  value={newDate}
                  onChange={e => setNewDate(e.target.value)}
                  className="w-full px-3 py-1.5 rounded-xl border border-subtle dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-dark dark:text-slate-100"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-muted dark:text-slate-400 mb-1">
                  Session
                </label>
                <select
                  value={newSession}
                  onChange={e => setNewSession(e.target.value as SessionType)}
                  className="w-full px-3 py-1.5 rounded-xl border border-subtle dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-dark dark:text-slate-100"
                >
                  <option value="morning">Morning (9:30 AM – 1:30 PM)</option>
                  <option value="evening">Evening (3:30 PM – 7:30 PM)</option>
                </select>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-1">
              <Button variant="ghost" size="sm" type="button" onClick={() => setIsRescheduling(false)}>
                Cancel
              </Button>
              <Button variant="primary" size="sm" type="submit" disabled={rescheduleLoading}>
                {rescheduleLoading ? 'Updating…' : 'Confirm Reschedule'}
              </Button>
            </div>
          </form>
        )}
      </div>

      {/* Phone fallback helpline */}
      <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-subtle dark:border-slate-800 text-center text-xs text-slate-muted dark:text-slate-400">
        <span>Need help with your token or have questions? </span>
        <a href="tel:04672201129" className="font-bold text-primary dark:text-teal-400 hover:underline">
          Call Clinic: 0467 2201129
        </a>
      </div>
    </div>
  );
}

export default function TokenQueuePage() {
  return (
    <>
      <Navbar />
      <main className="min-h-screen bg-mint dark:bg-slate-950 py-12 px-4 sm:px-6">
        <div className="max-w-2xl mx-auto">
          <Suspense fallback={
            <div className="p-16 flex justify-center">
              <div className="animate-spin w-8 h-8 border-2 border-primary border-t-transparent rounded-full" />
            </div>
          }>
            <TokenQueueContent />
          </Suspense>
        </div>
      </main>
      <Footer />
      <MobileBottomBar />
    </>
  );
}
