'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  Doctor,
  SessionType,
  TokenBooking,
  QueueStatus,
  SessionSettings,
  BookingSource,
  PublicStaffUser,
} from '@/lib/types';
import { adminFetch, getTodayIST } from '@/lib/admin-client';
import TokenSlipModal from '@/components/admin/TokenSlipModal';
import {
  Play,
  CheckCircle2,
  FastForward,
  Pause,
  UserPlus,
  RefreshCw,
  Phone,
  AlertCircle,
  X,
  ArrowUp,
  RotateCcw,
  Ban,
  Printer,
  UserCheck,
  Undo2,
} from 'lucide-react';

export default function ReceptionQueuePage() {
  const [user, setUser] = useState<PublicStaffUser | null>(null);
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [selectedDoctorId, setSelectedDoctorId] = useState<string>('dr-vivek');
  const [selectedDate, setSelectedDate] = useState<string>('');
  const [selectedSession, setSelectedSession] = useState<SessionType>('morning');

  const [queueStatus, setQueueStatus] = useState<QueueStatus | null>(null);
  const [bookings, setBookings] = useState<TokenBooking[]>([]);
  const [settings, setSettings] = useState<SessionSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Undo banner for Skip / Done
  const [undoItem, setUndoItem] = useState<{ tokenId: string; label: string } | null>(null);

  // Printable slip modal
  const [slipToken, setSlipToken] = useState<TokenBooking | null>(null);

  // Delay/Pause modal
  const [pauseModalOpen, setPauseModalOpen] = useState(false);
  const [delayMessageInput, setDelayMessageInput] = useState('');

  // Walk-in / Phone Booking modal
  const [isWalkinOpen, setIsWalkinOpen] = useState(false);
  const [walkinSource, setWalkinSource] = useState<BookingSource>('walkin');
  const [walkinDoctorId, setWalkinDoctorId] = useState('dr-vivek');
  const [walkinSession, setWalkinSession] = useState<SessionType>('morning');
  const [walkinName, setWalkinName] = useState('');
  const [walkinPhone, setWalkinPhone] = useState('');
  const [walkinAge, setWalkinAge] = useState('');
  const [walkinType, setWalkinType] = useState<'new' | 'followup'>('new');
  const [walkinReason, setWalkinReason] = useState('');
  const [walkinLoading, setWalkinLoading] = useState(false);
  const [walkinError, setWalkinError] = useState('');

  useEffect(() => {
    setSelectedDate(getTodayIST());
    fetch('/api/admin/auth', { credentials: 'same-origin' })
      .then(r => (r.ok ? r.json() : null))
      .then(data => {
        if (data?.user) {
          setUser(data.user);
          if (data.user.role === 'doctor' && data.user.doctor_id) {
            setSelectedDoctorId(data.user.doctor_id);
          }
        }
      })
      .catch(() => {});
  }, []);

  const fetchQueueData = useCallback(async () => {
    if (!selectedDate) return;
    try {
      const res = await adminFetch(
        `/api/admin/tokens?doctor_id=${selectedDoctorId}&date=${selectedDate}&session=${selectedSession}`
      );
      if (res.ok) {
        const json = await res.json();
        setDoctors(json.doctors || []);
        setQueueStatus(json.queueStatus || null);
        setBookings(json.bookings || []);
        setSettings(json.settings || null);
        if (json.doctorId && json.doctorId !== selectedDoctorId) {
          setSelectedDoctorId(json.doctorId);
        }
        setError('');
      } else {
        const j = await res.json().catch(() => ({}));
        setError(j.error || 'Failed to load queue.');
      }
    } catch {
      setError('Network error loading queue.');
    } finally {
      setLoading(false);
    }
  }, [selectedDoctorId, selectedDate, selectedSession]);

  useEffect(() => {
    fetchQueueData();
    const interval = setInterval(fetchQueueData, 4000);
    return () => clearInterval(interval);
  }, [fetchQueueData]);

  const runAction = async (payload: Record<string, unknown>) => {
    const res = await adminFetch('/api/admin/tokens', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      alert(data.error || 'Action failed');
      return null;
    }
    await fetchQueueData();
    return data;
  };

  const handleCallNext = async () => {
    await runAction({
      action: 'call_next',
      doctorId: selectedDoctorId,
      date: selectedDate,
      session: selectedSession,
    });
  };

  const handleMarkDone = async (t: TokenBooking) => {
    const res = await runAction({ action: 'mark_done', tokenId: t.id });
    if (res) {
      setUndoItem({ tokenId: t.id, label: `Marked Token #${t.token_number} Done` });
    }
  };

  const handleSkip = async (t: TokenBooking) => {
    const res = await runAction({ action: 'skip', tokenId: t.id });
    if (res) {
      setUndoItem({ tokenId: t.id, label: `Skipped Token #${t.token_number}` });
    }
  };

  const handleUndo = async () => {
    if (!undoItem) return;
    await runAction({ action: 'undo', tokenId: undoItem.tokenId });
    setUndoItem(null);
  };

  const handleCancel = async (t: TokenBooking) => {
    if (!confirm(`Cancel Token #${t.token_number} for ${t.patient_name}? This releases the slot.`)) return;
    await runAction({ action: 'cancel', tokenId: t.id });
  };

  const handlePauseToggle = async () => {
    if (queueStatus?.is_paused) {
      await runAction({ action: 'toggle_pause', isPaused: false, delayMessage: '' });
    } else {
      setDelayMessageInput(queueStatus?.delay_message || 'Doctor is running ~15 mins behind schedule.');
      setPauseModalOpen(true);
    }
  };

  const submitPauseWithMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    await runAction({ action: 'toggle_pause', isPaused: true, delayMessage: delayMessageInput });
    setPauseModalOpen(false);
  };

  const openWalkinModal = (source: BookingSource) => {
    setWalkinSource(source);
    setWalkinDoctorId(selectedDoctorId);
    setWalkinSession(selectedSession);
    setWalkinError('');
    setIsWalkinOpen(true);
  };

  const handleWalkinSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setWalkinLoading(true);
    setWalkinError('');
    try {
      const res = await adminFetch('/api/admin/tokens', {
        method: 'POST',
        body: JSON.stringify({
          action: 'add_walkin',
          doctorId: walkinDoctorId,
          date: selectedDate,
          session: walkinSession,
          patientName: walkinName,
          phone: walkinPhone,
          age: Number(walkinAge),
          patientType: walkinType,
          reason: walkinReason,
          bookingSource: walkinSource,
        }),
      });
      const d = await res.json();
      if (res.ok) {
        setIsWalkinOpen(false);
        setWalkinName('');
        setWalkinPhone('');
        setWalkinAge('');
        setWalkinReason('');
        if (d.booking) setSlipToken(d.booking);
        fetchQueueData();
      } else {
        setWalkinError(d.error || 'Failed to book token');
      }
    } finally {
      setWalkinLoading(false);
    }
  };

  const servingToken = bookings.find(b => b.status === 'serving');
  const waitingList = bookings.filter(b => b.status === 'booked' || b.status === 'arrived');
  const completedOrSkipped = bookings.filter(b => b.status === 'done' || b.status === 'skipped' || b.status === 'cancelled');

  const isDoctorRole = user?.role === 'doctor';

  const statusBadge: Record<string, string> = {
    booked: 'bg-amber-100 text-amber-800 border-amber-200',
    arrived: 'bg-sky-100 text-sky-800 border-sky-200',
    serving: 'bg-emerald-100 text-emerald-800 border-emerald-300',
    done: 'bg-slate-100 text-slate-600 border-slate-200',
    skipped: 'bg-orange-100 text-orange-800 border-orange-200',
    cancelled: 'bg-rose-100 text-rose-700 border-rose-200',
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <h1 className="font-heading text-2xl font-bold text-slate-dark dark:text-slate-100">
            Token Queue Console
          </h1>
          <p className="text-xs sm:text-sm text-slate-muted dark:text-slate-400">
            Live queue control, patient arrival check-in, priority move-up, and walk-in desk
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!isDoctorRole && (
            <>
              <button
                onClick={() => openWalkinModal('walkin')}
                className="inline-flex items-center gap-2 px-4 py-2.5 bg-accent hover:bg-accent-hover text-slate-950 text-xs sm:text-sm font-bold rounded-xl shadow-xs cursor-pointer"
              >
                <UserPlus size={16} /> + Walk-In
              </button>
              <button
                onClick={() => openWalkinModal('phone')}
                className="inline-flex items-center gap-2 px-4 py-2.5 bg-primary hover:bg-primary-dark text-white text-xs sm:text-sm font-bold rounded-xl shadow-xs cursor-pointer"
              >
                <Phone size={15} /> + Phone Booking
              </button>
            </>
          )}

          <button
            onClick={handlePauseToggle}
            className={`inline-flex items-center gap-2 px-3.5 py-2.5 text-xs sm:text-sm font-bold rounded-xl border cursor-pointer ${
              queueStatus?.is_paused
                ? 'bg-rose-600 text-white border-rose-700'
                : 'bg-white dark:bg-slate-900 border-subtle dark:border-slate-700 text-slate-dark dark:text-slate-100 hover:bg-slate-100'
            }`}
          >
            {queueStatus?.is_paused ? <Play size={15} /> : <Pause size={15} />}
            <span>{queueStatus?.is_paused ? 'Resume Queue' : 'Pause Queue'}</span>
          </button>

          <button
            onClick={fetchQueueData}
            className="p-2.5 rounded-xl border border-subtle dark:border-slate-700 bg-white dark:bg-slate-900 text-primary hover:bg-mint cursor-pointer"
            aria-label="Refresh Queue"
          >
            <RefreshCw size={16} />
          </button>
        </div>
      </div>

      {/* Undo Banner */}
      {undoItem && (
        <div className="flex items-center justify-between bg-primary-dark text-white px-4 py-2.5 rounded-xl text-xs sm:text-sm">
          <span>{undoItem.label}</span>
          <div className="flex items-center gap-2">
            <button
              onClick={handleUndo}
              className="inline-flex items-center gap-1 px-3 py-1 bg-amber-400 text-slate-950 font-bold rounded-lg cursor-pointer"
            >
              <Undo2 size={14} /> Undo
            </button>
            <button onClick={() => setUndoItem(null)} className="text-teal-200 hover:text-white cursor-pointer">
              <X size={15} />
            </button>
          </div>
        </div>
      )}

      {/* Paused Warning Banner */}
      {queueStatus?.is_paused && (
        <div className="flex items-center gap-2.5 bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800 px-4 py-3 rounded-xl text-xs sm:text-sm text-amber-900 dark:text-amber-200">
          <AlertCircle size={18} className="shrink-0 text-amber-600" />
          <div>
            <strong>Queue Paused:</strong>{' '}
            {queueStatus.delay_message || 'Waiting patients currently see a paused notice on their live tracker.'}
          </div>
        </div>
      )}

      {/* Controls: Date, Doctor Tabs, Morning/Evening Session Tabs */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-subtle dark:border-slate-800 p-4 space-y-4 shadow-2xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <label htmlFor="queue-date" className="text-xs font-bold uppercase text-slate-muted">
              Date:
            </label>
            <input
              id="queue-date"
              type="date"
              value={selectedDate}
              onChange={e => setSelectedDate(e.target.value)}
              className="px-3 py-2 rounded-xl border border-subtle dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-semibold"
            />
          </div>

          <div className="flex rounded-xl bg-slate-100 dark:bg-slate-800 p-1">
            {(['morning', 'evening'] as SessionType[]).map(s => (
              <button
                key={s}
                onClick={() => setSelectedSession(s)}
                className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-bold transition cursor-pointer ${
                  selectedSession === s
                    ? 'bg-primary text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
                }`}
              >
                {s === 'morning' ? 'Morning (9:30 – 1:30)' : 'Evening (3:30 – 7:30)'}
              </button>
            ))}
          </div>
        </div>

        {/* Doctor Tabs */}
        <div className="flex flex-wrap gap-2 border-t border-subtle dark:border-slate-800 pt-3">
          {doctors.map(doc => {
            const onLeave = doc.on_leave_dates.includes(selectedDate);
            return (
              <button
                key={doc.id}
                onClick={() => setSelectedDoctorId(doc.id)}
                className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold border transition cursor-pointer flex items-center gap-2 ${
                  selectedDoctorId === doc.id
                    ? 'bg-primary-dark text-white border-primary-dark shadow-xs'
                    : 'bg-white dark:bg-slate-800 border-subtle dark:border-slate-700 text-slate-dark dark:text-slate-200 hover:border-primary'
                }`}
              >
                <span>{doc.name}</span>
                {onLeave && (
                  <span className="px-1.5 py-0.5 text-[10px] rounded bg-rose-100 text-rose-700 font-bold">
                    On Leave
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Now Serving Spotlight + Call Next Big Button */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 bg-linear-to-r from-primary-dark to-primary text-white rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-md">
          <div>
            <p className="text-xs uppercase tracking-wider font-bold text-teal-200">
              Currently Serving
            </p>
            {servingToken ? (
              <div className="mt-1">
                <div className="flex items-baseline gap-3">
                  <span className="text-4xl font-extrabold text-amber-300">
                    #{servingToken.token_number}
                  </span>
                  <span className="text-xl font-bold">{servingToken.patient_name}</span>
                </div>
                <p className="text-xs text-teal-100 mt-1">
                  Age {servingToken.age} · {servingToken.patient_type === 'new' ? 'New Patient' : 'Follow-up'} ·{' '}
                  {servingToken.phone}
                  {servingToken.reason ? ` · "${servingToken.reason}"` : ''}
                </p>
              </div>
            ) : (
              <p className="text-lg font-semibold mt-1 text-teal-100">
                No patient currently inside cabin
              </p>
            )}
          </div>

          <div className="flex flex-wrap gap-2 shrink-0">
            {servingToken && (
              <>
                <button
                  onClick={() => handleMarkDone(servingToken)}
                  className="px-4 py-3 bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-sm rounded-xl flex items-center gap-2 cursor-pointer"
                >
                  <CheckCircle2 size={17} /> Mark Done
                </button>
                <button
                  onClick={() => handleSkip(servingToken)}
                  className="px-4 py-3 bg-white/15 hover:bg-white/25 text-white font-bold text-sm rounded-xl flex items-center gap-2 cursor-pointer"
                >
                  <FastForward size={17} /> Skip
                </button>
              </>
            )}
            <button
              onClick={handleCallNext}
              disabled={waitingList.length === 0}
              className="px-5 py-3 bg-accent hover:bg-accent-hover text-slate-950 font-extrabold text-sm rounded-xl flex items-center gap-2 shadow-sm disabled:opacity-40 cursor-pointer"
            >
              <Play size={17} /> Call Next ({waitingList.length})
            </button>
          </div>
        </div>

        {/* Summary Counters */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-subtle dark:border-slate-800 p-4 grid grid-cols-2 gap-3 text-center">
          <div className="p-2.5 rounded-xl bg-mint dark:bg-slate-800">
            <p className="text-[11px] font-semibold text-slate-muted">Waiting</p>
            <p className="text-2xl font-extrabold text-primary">{queueStatus?.waiting_tokens ?? 0}</p>
          </div>
          <div className="p-2.5 rounded-xl bg-sky-50 dark:bg-slate-800">
            <p className="text-[11px] font-semibold text-slate-muted">Arrived</p>
            <p className="text-2xl font-extrabold text-sky-700 dark:text-sky-400">
              {queueStatus?.arrived_tokens ?? 0}
            </p>
          </div>
          <div className="p-2.5 rounded-xl bg-emerald-50 dark:bg-slate-800">
            <p className="text-[11px] font-semibold text-slate-muted">Completed</p>
            <p className="text-2xl font-extrabold text-emerald-700 dark:text-emerald-400">
              {queueStatus?.completed_tokens ?? 0}
            </p>
          </div>
          <div className="p-2.5 rounded-xl bg-slate-100 dark:bg-slate-800">
            <p className="text-[11px] font-semibold text-slate-muted">Session Cap</p>
            <p className="text-2xl font-extrabold text-slate-dark dark:text-slate-100">
              {queueStatus?.total_tokens ?? 0}/{settings?.max_tokens_per_doctor ?? 30}
            </p>
          </div>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">
          {error}
        </div>
      )}

      {/* Waiting Queue List */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-subtle dark:border-slate-800 overflow-hidden shadow-2xs">
        <div className="px-5 py-3.5 border-b border-subtle dark:border-slate-800 flex items-center justify-between">
          <h2 className="font-heading font-bold text-base">
            Active Queue ({waitingList.length})
          </h2>
          <span className="text-xs text-slate-muted">
            Hold limit for skipped patients: {settings?.skip_wait_minutes ?? 15} min
          </span>
        </div>

        {loading && bookings.length === 0 ? (
          <div className="p-12 flex justify-center">
            <div className="animate-spin w-7 h-7 border-2 border-primary border-t-transparent rounded-full" />
          </div>
        ) : waitingList.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-muted">
            No patients waiting in this session queue.
          </div>
        ) : (
          <div className="divide-y divide-subtle dark:divide-slate-800">
            {waitingList.map((t, index) => (
              <div
                key={t.id}
                className="p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3 hover:bg-mint/30 dark:hover:bg-slate-800/40"
              >
                <div className="flex items-start sm:items-center gap-3.5">
                  <div className="w-12 h-12 rounded-xl bg-primary/10 text-primary font-extrabold text-lg flex items-center justify-center shrink-0">
                    #{t.token_number}
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-sm sm:text-base text-slate-dark dark:text-slate-100">
                        {t.patient_name}
                      </span>
                      <span className="text-xs text-slate-muted">({t.age}y)</span>
                      <span
                        className={`px-2 py-0.5 text-[10px] font-bold uppercase rounded-full border ${
                          statusBadge[t.status]
                        }`}
                      >
                        {t.status}
                      </span>
                      <span className="px-2 py-0.5 text-[10px] font-semibold uppercase rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                        {t.booking_source}
                      </span>
                      <span className="px-2 py-0.5 text-[10px] font-semibold uppercase rounded-full bg-teal-50 dark:bg-teal-950/50 text-primary">
                        {t.patient_type === 'new' ? 'New' : 'Follow-up'}
                      </span>
                    </div>
                    <p className="text-xs text-slate-muted mt-0.5">
                      📞 {t.phone} · Est. {t.estimated_time}
                      {t.reason ? ` · "${t.reason}"` : ''}
                    </p>
                  </div>
                </div>

                {/* Large Touch-Friendly Controls */}
                <div className="flex flex-wrap items-center gap-2">
                  {t.status === 'booked' && (
                    <button
                      onClick={() => runAction({ action: 'mark_arrived', tokenId: t.id })}
                      className="px-3 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                    >
                      <UserCheck size={14} /> Mark Arrived
                    </button>
                  )}
                  {index > 0 && (
                    <button
                      onClick={() => runAction({ action: 'move_up', tokenId: t.id })}
                      className="px-3 py-2 rounded-xl border border-subtle dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-bold hover:bg-mint flex items-center gap-1 cursor-pointer"
                      title="Move up for emergency or elderly patient"
                    >
                      <ArrowUp size={14} /> Move Up
                    </button>
                  )}
                  <button
                    onClick={() => handleMarkDone(t)}
                    className="px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <CheckCircle2 size={14} /> Done
                  </button>
                  <button
                    onClick={() => handleSkip(t)}
                    className="px-3 py-2 rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-900 text-xs font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <FastForward size={14} /> Skip
                  </button>
                  <button
                    onClick={() => setSlipToken(t)}
                    className="p-2 rounded-xl border border-subtle dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 cursor-pointer"
                    title="Print Token Slip"
                    aria-label="Print Token Slip"
                  >
                    <Printer size={15} />
                  </button>
                  <button
                    onClick={() => handleCancel(t)}
                    className="p-2 rounded-xl border border-rose-200 text-rose-600 hover:bg-rose-50 cursor-pointer"
                    title="Cancel Token"
                    aria-label="Cancel Token"
                  >
                    <Ban size={15} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Skipped / Completed / Cancelled Archive */}
      {completedOrSkipped.length > 0 && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-subtle dark:border-slate-800 overflow-hidden shadow-2xs">
          <div className="px-5 py-3 border-b border-subtle dark:border-slate-800">
            <h2 className="font-heading font-bold text-sm text-slate-muted uppercase tracking-wider">
              Skipped, Completed & Cancelled ({completedOrSkipped.length})
            </h2>
          </div>
          <div className="divide-y divide-subtle dark:divide-slate-800">
            {completedOrSkipped.map(t => (
              <div key={t.id} className="p-3.5 flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm">
                <div className="flex items-center gap-3">
                  <span className="font-bold text-slate-500">#{t.token_number}</span>
                  <span className="font-semibold">{t.patient_name}</span>
                  <span className="text-xs text-slate-muted">{t.phone}</span>
                  <span
                    className={`px-2 py-0.5 text-[10px] font-bold uppercase rounded-full border ${
                      statusBadge[t.status]
                    }`}
                  >
                    {t.status}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  {t.status === 'skipped' && (
                    <button
                      onClick={() => runAction({ action: 'readd_skipped', tokenId: t.id })}
                      className="px-3 py-1.5 rounded-lg bg-primary text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
                    >
                      <RotateCcw size={13} /> Re-add to Queue
                    </button>
                  )}
                  {(t.status === 'done' || t.status === 'skipped') && (
                    <button
                      onClick={() => runAction({ action: 'undo', tokenId: t.id })}
                      className="px-3 py-1.5 rounded-lg border border-subtle dark:border-slate-700 text-xs font-semibold flex items-center gap-1 hover:bg-slate-100 cursor-pointer"
                    >
                      <Undo2 size={13} /> Undo
                    </button>
                  )}
                  <button
                    onClick={() => setSlipToken(t)}
                    className="p-1.5 rounded-lg border border-subtle dark:border-slate-700 text-slate-500 hover:text-primary cursor-pointer"
                    title="Print Slip"
                  >
                    <Printer size={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Pause with Optional Delay Message Modal */}
      {pauseModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={submitPauseWithMessage}
            className="bg-white dark:bg-slate-900 rounded-2xl max-w-md w-full p-6 border border-subtle dark:border-slate-800 space-y-4 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-heading font-bold text-lg">Pause Queue & Notify Patients</h3>
              <button type="button" onClick={() => setPauseModalOpen(false)} className="text-slate-400 cursor-pointer">
                <X size={18} />
              </button>
            </div>
            <p className="text-xs text-slate-muted">
              Optional message displayed on patients&apos; live token tracking screen while queue is paused:
            </p>
            <input
              type="text"
              value={delayMessageInput}
              onChange={e => setDelayMessageInput(e.target.value)}
              placeholder="e.g. Consultation delayed by 15 mins"
              maxLength={180}
              className="w-full px-3.5 py-2.5 rounded-xl border border-subtle dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPauseModalOpen(false)}
                className="px-4 py-2 rounded-xl border border-subtle text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-rose-600 text-white text-xs font-bold cursor-pointer"
              >
                Pause Queue
              </button>
            </div>
          </form>
        </div>
      )}

      {/* 2-Tap Walk-in / Phone Booking Modal */}
      {isWalkinOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleWalkinSubmit}
            className="bg-white dark:bg-slate-900 rounded-2xl max-w-md w-full p-6 border border-subtle dark:border-slate-800 space-y-4 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-heading font-bold text-lg">
                {walkinSource === 'phone' ? 'Add Phone Booking' : 'Add Walk-In Patient'}
              </h3>
              <button type="button" onClick={() => setIsWalkinOpen(false)} className="text-slate-400 cursor-pointer">
                <X size={18} />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1">Doctor</label>
                <select
                  value={walkinDoctorId}
                  onChange={e => setWalkinDoctorId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-subtle dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold"
                >
                  {doctors.map(d => (
                    <option key={d.id} value={d.id}>{d.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Session</label>
                <select
                  value={walkinSession}
                  onChange={e => setWalkinSession(e.target.value as SessionType)}
                  className="w-full px-3 py-2 rounded-xl border border-subtle dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold"
                >
                  <option value="morning">Morning</option>
                  <option value="evening">Evening</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="col-span-2">
                <label className="block text-xs font-semibold mb-1">Patient Name *</label>
                <input
                  type="text"
                  required
                  value={walkinName}
                  onChange={e => setWalkinName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-subtle dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
                  placeholder="Full name"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Age *</label>
                <input
                  type="number"
                  min={0}
                  max={120}
                  required
                  value={walkinAge}
                  onChange={e => setWalkinAge(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-subtle dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
                  placeholder="32"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1">10-Digit Mobile *</label>
                <input
                  type="tel"
                  required
                  value={walkinPhone}
                  onChange={e => setWalkinPhone(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-subtle dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
                  placeholder="9847012345"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Visit Type</label>
                <div className="grid grid-cols-2 gap-1.5">
                  {(['new', 'followup'] as const).map(tp => (
                    <button
                      key={tp}
                      type="button"
                      onClick={() => setWalkinType(tp)}
                      className={`py-2 rounded-xl text-xs font-bold border cursor-pointer ${
                        walkinType === tp
                          ? 'bg-primary text-white border-primary'
                          : 'border-subtle dark:border-slate-700'
                      }`}
                    >
                      {tp === 'new' ? 'New' : 'Follow-up'}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">Reason (Optional)</label>
              <input
                type="text"
                value={walkinReason}
                onChange={e => setWalkinReason(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-subtle dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
                placeholder="Fever / Skin / Follow-up"
              />
            </div>

            {walkinError && (
              <p className="text-xs text-rose-600 bg-rose-50 px-3 py-2 rounded-xl">{walkinError}</p>
            )}

            <button
              type="submit"
              disabled={walkinLoading}
              className="w-full py-3 bg-accent hover:bg-accent-hover text-slate-950 font-bold text-sm rounded-xl cursor-pointer disabled:opacity-50"
            >
              {walkinLoading ? 'Assigning Token…' : 'Assign Token & Print Slip'}
            </button>
          </form>
        </div>
      )}

      <TokenSlipModal token={slipToken} onClose={() => setSlipToken(null)} />
    </div>
  );
}
