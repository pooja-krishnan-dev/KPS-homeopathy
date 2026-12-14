'use client';

import { useState, useEffect } from 'react';
import { Doctor, SessionType, TokenBooking, QueueStatus, SessionSettings } from '@/lib/types';
import Button from '@/components/ui/Button';
import {
  Users,
  Play,
  CheckCircle2,
  FastForward,
  Pause,
  UserPlus,
  RefreshCw,
  Clock,
  Phone,
  Settings,
  AlertCircle,
  Calendar,
  X,
} from 'lucide-react';

export default function ReceptionQueuePage() {
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [selectedDoctorId, setSelectedDoctorId] = useState<string>('dr-vivek');
  const [selectedDate, setSelectedDate] = useState<string>('');
  const [selectedSession, setSelectedSession] = useState<SessionType>('morning');

  const [queueStatus, setQueueStatus] = useState<QueueStatus | null>(null);
  const [bookings, setBookings] = useState<TokenBooking[]>([]);
  const [settings, setSettings] = useState<SessionSettings | null>(null);
  const [loading, setLoading] = useState(true);

  // Walk-in modal state
  const [isWalkinOpen, setIsWalkinOpen] = useState(false);
  const [walkinName, setWalkinName] = useState('');
  const [walkinPhone, setWalkinPhone] = useState('');
  const [walkinAge, setWalkinAge] = useState('');
  const [walkinType, setWalkinType] = useState<'new' | 'followup'>('new');
  const [walkinReason, setWalkinReason] = useState('');
  const [walkinLoading, setWalkinLoading] = useState(false);

  // Settings modal state
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [maxTokens, setMaxTokens] = useState(30);

  // Fetch initial date string
  useEffect(() => {
    const now = new Date();
    const utc = now.getTime() + now.getTimezoneOffset() * 60000;
    const ist = new Date(utc + 5.5 * 3600000);
    const y = ist.getFullYear();
    const m = String(ist.getMonth() + 1).padStart(2, '0');
    const d = String(ist.getDate()).padStart(2, '0');
    setSelectedDate(`${y}-${m}-${d}`);
  }, []);

  const fetchQueueData = async () => {
    if (!selectedDate) return;
    try {
      const res = await fetch(
        `/api/admin/tokens?doctor_id=${selectedDoctorId}&date=${selectedDate}&session=${selectedSession}`
      );
      if (res.ok) {
        const json = await res.json();
        setDoctors(json.doctors || []);
        setQueueStatus(json.queueStatus || null);
        setBookings(json.bookings || []);
        setSettings(json.settings || null);
        if (json.settings) setMaxTokens(json.settings.max_tokens_per_doctor);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchQueueData();
    const interval = setInterval(fetchQueueData, 4000);
    return () => clearInterval(interval);
  }, [selectedDoctorId, selectedDate, selectedSession]);

  // Actions
  const handleCallNext = async () => {
    await fetch('/api/admin/tokens', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'call_next',
        doctorId: selectedDoctorId,
        date: selectedDate,
        session: selectedSession,
      }),
    });
    fetchQueueData();
  };

  const handleMarkDone = async (tokenId: string) => {
    await fetch('/api/admin/tokens', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'mark_done', tokenId }),
    });
    fetchQueueData();
  };

  const handleSkip = async (tokenId: string) => {
    await fetch('/api/admin/tokens', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'skip', tokenId }),
    });
    fetchQueueData();
  };

  const handleTogglePause = async () => {
    await fetch('/api/admin/tokens', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'toggle_pause' }),
    });
    fetchQueueData();
  };

  const handleToggleLeave = async (docId: string, isLeave: boolean) => {
    await fetch('/api/admin/tokens', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'set_leave', doctorId: docId, leaveDate: selectedDate, isLeave }),
    });
    fetchQueueData();
  };

  const handleWalkinSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setWalkinLoading(true);
    try {
      const res = await fetch('/api/admin/tokens', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'add_walkin',
          doctorId: selectedDoctorId,
          date: selectedDate,
          session: selectedSession,
          patientName: walkinName,
          phone: walkinPhone,
          age: Number(walkinAge),
          patientType: walkinType,
          reason: walkinReason,
        }),
      });
      if (res.ok) {
        setIsWalkinOpen(false);
        setWalkinName('');
        setWalkinPhone('');
        setWalkinAge('');
        setWalkinReason('');
        fetchQueueData();
      } else {
        const d = await res.json();
        alert(d.error || 'Failed to add walkin');
      }
    } finally {
      setWalkinLoading(false);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    await fetch('/api/admin/tokens', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'update_settings',
        settings: { max_tokens_per_doctor: Number(maxTokens) },
      }),
    });
    setIsSettingsOpen(false);
    fetchQueueData();
  };

  const currentDoctor = doctors.find(d => d.id === selectedDoctorId);
  const isDoctorOnLeave = currentDoctor?.on_leave_dates.includes(selectedDate);
  const servingToken = bookings.find(b => b.status === 'serving');

  return (
    <div className="space-y-6">
      {/* Top Header & Global Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl font-bold text-slate-dark dark:text-slate-100">
            Reception & Doctor Queue Console
          </h1>
          <p className="text-xs sm:text-sm text-slate-muted dark:text-slate-400 mt-0.5">
            Manage real-time token queues, call patients, and admit walk-ins
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="accent"
            size="sm"
            onClick={() => setIsWalkinOpen(true)}
            className="text-xs font-bold"
          >
            <UserPlus size={15} />
            <span>+ Add Walk-In Patient</span>
          </Button>
          <button
            onClick={() => setIsSettingsOpen(true)}
            className="p-2 rounded-xl border border-subtle dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-mint transition cursor-pointer"
            title="Queue Settings"
          >
            <Settings size={18} />
          </button>
          <button
            onClick={fetchQueueData}
            className="p-2 rounded-xl border border-subtle dark:border-slate-800 bg-white dark:bg-slate-900 text-primary dark:text-teal-400 hover:bg-mint transition cursor-pointer"
            title="Refresh"
          >
            <RefreshCw size={18} className={loading ? 'animate-spin' : ''} />
          </button>
        </div>
      </div>

      {/* Filter Bar: Doctor Tabs, Date, Session */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-subtle dark:border-slate-800 p-4 shadow-2xs space-y-4">
        {/* Doctor Selection Tabs */}
        <div className="flex flex-wrap gap-2">
          {doctors.map(doc => {
            const isSelected = selectedDoctorId === doc.id;
            const onLeave = doc.on_leave_dates.includes(selectedDate);

            return (
              <button
                key={doc.id}
                onClick={() => setSelectedDoctorId(doc.id)}
                className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition cursor-pointer flex items-center gap-2 ${
                  isSelected
                    ? 'bg-primary text-white shadow-xs'
                    : 'bg-slate-50 dark:bg-slate-800 text-slate-dark dark:text-slate-200 hover:bg-slate-100'
                }`}
              >
                <span>{doc.name}</span>
                {onLeave && (
                  <span className="text-[10px] px-1.5 py-0.2 rounded bg-rose-500 text-white font-bold">
                    On Leave
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Date & Session Selector Row */}
        <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-subtle dark:border-slate-800 text-xs sm:text-sm">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2">
              <Calendar size={16} className="text-primary" />
              <input
                type="date"
                value={selectedDate}
                onChange={e => setSelectedDate(e.target.value)}
                className="px-3 py-1.5 rounded-xl border border-subtle dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-dark dark:text-slate-100 font-medium"
              />
            </div>

            <div className="flex rounded-xl border border-subtle dark:border-slate-700 overflow-hidden">
              <button
                onClick={() => setSelectedSession('morning')}
                className={`px-3 py-1.5 text-xs font-semibold cursor-pointer transition ${
                  selectedSession === 'morning'
                    ? 'bg-primary text-white'
                    : 'bg-white dark:bg-slate-800 text-slate-dark dark:text-slate-200'
                }`}
              >
                Morning (9:30 - 1:30)
              </button>
              <button
                onClick={() => setSelectedSession('evening')}
                className={`px-3 py-1.5 text-xs font-semibold cursor-pointer transition ${
                  selectedSession === 'evening'
                    ? 'bg-primary text-white'
                    : 'bg-white dark:bg-slate-800 text-slate-dark dark:text-slate-200'
                }`}
              >
                Evening (3:30 - 7:30)
              </button>
            </div>
          </div>

          {/* Doctor On-Leave Toggle */}
          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-muted dark:text-slate-400">Doctor Available:</span>
            <button
              onClick={() => handleToggleLeave(selectedDoctorId, !isDoctorOnLeave)}
              className={`px-3 py-1 rounded-lg text-xs font-bold transition cursor-pointer ${
                isDoctorOnLeave
                  ? 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300'
                  : 'bg-emerald-100 text-emerald-800 dark:bg-teal-950 dark:text-teal-300'
              }`}
            >
              {isDoctorOnLeave ? 'Mark as Available' : 'Mark as On Leave'}
            </button>
          </div>
        </div>
      </div>

      {/* Queue Stat Metrics */}
      {queueStatus && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-subtle dark:border-slate-800 text-center shadow-2xs">
            <span className="text-xs text-slate-muted dark:text-slate-400 block font-medium">Now Serving</span>
            <span className="font-heading text-3xl sm:text-4xl font-extrabold text-primary dark:text-teal-400 my-0.5 block">
              {queueStatus.now_serving !== null ? `#${queueStatus.now_serving}` : '—'}
            </span>
            <span className="text-[11px] text-slate-400">Current in consultation</span>
          </div>

          <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-subtle dark:border-slate-800 text-center shadow-2xs">
            <span className="text-xs text-slate-muted dark:text-slate-400 block font-medium">Waiting Queue</span>
            <span className="font-heading text-3xl sm:text-4xl font-extrabold text-amber-500 my-0.5 block">
              {queueStatus.waiting_tokens}
            </span>
            <span className="text-[11px] text-slate-400">Patients in waiting hall</span>
          </div>

          <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-subtle dark:border-slate-800 text-center shadow-2xs">
            <span className="text-xs text-slate-muted dark:text-slate-400 block font-medium">Completed</span>
            <span className="font-heading text-3xl sm:text-4xl font-extrabold text-emerald-600 my-0.5 block">
              {queueStatus.completed_tokens}
            </span>
            <span className="text-[11px] text-slate-400">Finished today</span>
          </div>

          <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-subtle dark:border-slate-800 text-center shadow-2xs">
            <span className="text-xs text-slate-muted dark:text-slate-400 block font-medium">Total Booked</span>
            <span className="font-heading text-3xl sm:text-4xl font-extrabold text-slate-dark dark:text-slate-100 my-0.5 block">
              {queueStatus.total_tokens}
            </span>
            <span className="text-[11px] text-slate-400">Session limit: {settings?.max_tokens_per_doctor || 30}</span>
          </div>
        </div>
      )}

      {/* Main Reception Queue Controller */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-subtle dark:border-slate-800 p-5 sm:p-6 shadow-xs space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-subtle dark:border-slate-800">
          <div>
            <h2 className="font-heading text-lg font-bold text-slate-dark dark:text-slate-100">
              Live Queue Controls
            </h2>
            <p className="text-xs text-slate-muted dark:text-slate-400">
              {currentDoctor?.name} · {selectedSession === 'morning' ? 'Morning Session' : 'Evening Session'}
            </p>
          </div>

          {/* Controller buttons */}
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="accent"
              size="sm"
              onClick={handleCallNext}
              className="text-xs font-bold"
            >
              <Play size={14} />
              <span>Call Next Patient</span>
            </Button>

            {servingToken && (
              <>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => handleMarkDone(servingToken.id)}
                  className="text-xs font-semibold"
                >
                  <CheckCircle2 size={14} />
                  <span>Mark Done (#{servingToken.token_number})</span>
                </Button>

                <button
                  onClick={() => handleSkip(servingToken.id)}
                  className="px-3 py-2 text-xs font-semibold rounded-xl border border-subtle dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
                  title="Patient not present - held for 15 mins"
                >
                  <FastForward size={14} className="inline mr-1" />
                  <span>Skip / No-Show</span>
                </button>
              </>
            )}

            <button
              onClick={handleTogglePause}
              className={`px-3 py-2 text-xs font-semibold rounded-xl border transition cursor-pointer flex items-center gap-1 ${
                settings?.is_paused
                  ? 'border-amber-500 bg-amber-50 text-amber-900 dark:bg-amber-950 dark:text-amber-200'
                  : 'border-subtle dark:border-slate-700 text-slate-600 dark:text-slate-300'
              }`}
            >
              <Pause size={14} />
              <span>{settings?.is_paused ? 'Queue Paused' : 'Pause Queue'}</span>
            </button>
          </div>
        </div>

        {/* Tokens List Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm" aria-label="Token queue list">
            <thead>
              <tr className="border-b border-subtle dark:border-slate-800 text-slate-muted dark:text-slate-400">
                <th className="pb-3 font-semibold">Token</th>
                <th className="pb-3 font-semibold">Patient Name</th>
                <th className="pb-3 font-semibold">Phone</th>
                <th className="pb-3 font-semibold">Type</th>
                <th className="pb-3 font-semibold">Est. Time</th>
                <th className="pb-3 font-semibold">Status</th>
                <th className="pb-3 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-subtle/60 dark:divide-slate-800">
              {bookings.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-muted dark:text-slate-400">
                    No token bookings found for this session.
                  </td>
                </tr>
              ) : (
                bookings
                  .sort((a, b) => a.token_number - b.token_number)
                  .map(b => (
                    <tr
                      key={b.id}
                      className={
                        b.status === 'serving'
                          ? 'bg-teal-50/70 dark:bg-teal-950/40 font-semibold'
                          : b.status === 'skipped'
                          ? 'opacity-60 bg-slate-50 dark:bg-slate-900/50'
                          : ''
                      }
                    >
                      <td className="py-3 font-heading font-extrabold text-base text-primary dark:text-teal-400">
                        #{b.token_number}
                        {b.is_walkin && (
                          <span className="ml-1.5 text-[10px] font-sans font-bold px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                            Walk-In
                          </span>
                        )}
                      </td>
                      <td className="py-3 text-slate-dark dark:text-slate-100">
                        {b.patient_name} <span className="text-slate-400 text-xs">({b.age}y)</span>
                        {b.reason && <p className="text-[11px] text-slate-400">{b.reason}</p>}
                      </td>
                      <td className="py-3 text-slate-muted dark:text-slate-300">{b.phone}</td>
                      <td className="py-3">
                        <span className="text-[11px] capitalize px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                          {b.patient_type}
                        </span>
                      </td>
                      <td className="py-3 text-slate-muted dark:text-slate-300">{b.estimated_time}</td>
                      <td className="py-3">
                        <span
                          className={`text-xs font-bold px-2.5 py-0.5 rounded-full capitalize ${
                            b.status === 'serving'
                              ? 'bg-emerald-100 text-emerald-800 dark:bg-teal-950 dark:text-teal-300'
                              : b.status === 'booked'
                              ? 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300'
                              : b.status === 'done'
                              ? 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                              : b.status === 'skipped'
                              ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                              : 'bg-rose-100 text-rose-800'
                          }`}
                        >
                          {b.status}
                        </span>
                      </td>
                      <td className="py-3 text-right space-x-1.5">
                        {b.status === 'serving' && (
                          <button
                            onClick={() => handleMarkDone(b.id)}
                            className="text-xs px-2.5 py-1 rounded-lg bg-primary text-white font-semibold"
                          >
                            Done
                          </button>
                        )}
                        {b.status === 'booked' && (
                          <>
                            <button
                              onClick={() => handleMarkDone(b.id)}
                              className="text-xs px-2 py-1 rounded-lg border border-subtle dark:border-slate-700 hover:bg-slate-50 transition"
                            >
                              Done
                            </button>
                            <button
                              onClick={() => handleSkip(b.id)}
                              className="text-xs px-2 py-1 rounded-lg border border-subtle dark:border-slate-700 hover:bg-slate-50 transition"
                            >
                              Skip
                            </button>
                          </>
                        )}
                      </td>
                    </tr>
                  ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ─── ADD WALK-IN PATIENT MODAL ────────────────────────────────────── */}
      {isWalkinOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-subtle dark:border-slate-800 p-6 w-full max-w-md shadow-xl space-y-4">
            <div className="flex justify-between items-center pb-3 border-b border-subtle dark:border-slate-800">
              <h3 className="font-heading text-lg font-bold text-slate-dark dark:text-slate-100">
                Add Walk-In / Phone Patient
              </h3>
              <button onClick={() => setIsWalkinOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleWalkinSubmit} className="space-y-3.5 text-xs sm:text-sm">
              <div>
                <label className="block font-semibold text-slate-dark dark:text-slate-200 mb-1">
                  Patient Name *
                </label>
                <input
                  type="text"
                  required
                  value={walkinName}
                  onChange={e => setWalkinName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-subtle dark:border-slate-700 bg-white dark:bg-slate-800"
                  placeholder="Patient name"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-dark dark:text-slate-200 mb-1">
                    Phone *
                  </label>
                  <input
                    type="tel"
                    required
                    value={walkinPhone}
                    onChange={e => setWalkinPhone(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-subtle dark:border-slate-700 bg-white dark:bg-slate-800"
                    placeholder="10-digit mobile"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-dark dark:text-slate-200 mb-1">
                    Age *
                  </label>
                  <input
                    type="number"
                    required
                    min={1}
                    max={120}
                    value={walkinAge}
                    onChange={e => setWalkinAge(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-subtle dark:border-slate-700 bg-white dark:bg-slate-800"
                    placeholder="Age"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-dark dark:text-slate-200 mb-1">
                  Consultation Type
                </label>
                <select
                  value={walkinType}
                  onChange={e => setWalkinType(e.target.value as any)}
                  className="w-full px-3 py-2 rounded-xl border border-subtle dark:border-slate-700 bg-white dark:bg-slate-800"
                >
                  <option value="new">New Patient (12 min)</option>
                  <option value="followup">Follow-up Consultation (7 min)</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-dark dark:text-slate-200 mb-1">
                  Reason / Notes (Optional)
                </label>
                <input
                  type="text"
                  value={walkinReason}
                  onChange={e => setWalkinReason(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-subtle dark:border-slate-700 bg-white dark:bg-slate-800"
                  placeholder="e.g. Skin, Allergy"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3">
                <Button variant="ghost" size="sm" type="button" onClick={() => setIsWalkinOpen(false)}>
                  Cancel
                </Button>
                <Button variant="accent" size="sm" type="submit" disabled={walkinLoading}>
                  {walkinLoading ? 'Generating…' : 'Generate Walk-in Token'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ─── SETTINGS MODAL ──────────────────────────────────────────────── */}
      {isSettingsOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-subtle dark:border-slate-800 p-6 w-full max-w-sm shadow-xl space-y-4">
            <div className="flex justify-between items-center pb-3 border-b border-subtle dark:border-slate-800">
              <h3 className="font-heading text-lg font-bold text-slate-dark dark:text-slate-100">
                Queue Settings
              </h3>
              <button onClick={() => setIsSettingsOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveSettings} className="space-y-4 text-xs sm:text-sm">
              <div>
                <label className="block font-semibold text-slate-dark dark:text-slate-200 mb-1">
                  Max Tokens Per Doctor Per Session
                </label>
                <input
                  type="number"
                  min={5}
                  max={60}
                  value={maxTokens}
                  onChange={e => setMaxTokens(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl border border-subtle dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
                />
                <p className="text-[11px] text-slate-muted dark:text-slate-400 mt-1">
                  30% is automatically reserved for walk-ins and phone calls.
                </p>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <Button variant="ghost" size="sm" type="button" onClick={() => setIsSettingsOpen(false)}>
                  Cancel
                </Button>
                <Button variant="primary" size="sm" type="submit">
                  Save Settings
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
