'use client';

import { useEffect, useState } from 'react';
import { Doctor, SessionSettings } from '@/lib/types';
import { adminFetch, getTodayIST } from '@/lib/admin-client';
import { Save, CalendarOff, Plus, Trash2, CheckCircle2, Calendar } from 'lucide-react';

export default function AppointmentSettingsPage() {
  const [settings, setSettings] = useState<SessionSettings | null>(null);
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState('');

  // Custom holiday input
  const [holidayInput, setHolidayInput] = useState('');

  // Leave range inputs
  const [leaveDocId, setLeaveDocId] = useState('dr-vivek');
  const [leaveStart, setLeaveStart] = useState('');
  const [leaveEnd, setLeaveEnd] = useState('');
  const [leaveReason, setLeaveReason] = useState('');

  const loadData = async () => {
    try {
      const res = await adminFetch('/api/admin/settings');
      if (res.ok) {
        const data = await res.json();
        setSettings(data.settings);
        setDoctors(data.doctors || []);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const today = getTodayIST();
    setLeaveStart(today);
    setLeaveEnd(today);
    loadData();
  }, []);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3000);
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings) return;
    setSaving(true);
    try {
      const res = await adminFetch('/api/admin/settings', {
        method: 'POST',
        body: JSON.stringify({ action: 'update_settings', settings }),
      });
      if (res.ok) {
        showToast('Appointment settings saved.');
        loadData();
      }
    } finally {
      setSaving(false);
    }
  };

  const handleAddHoliday = async () => {
    if (!holidayInput) return;
    const res = await adminFetch('/api/admin/settings', {
      method: 'POST',
      body: JSON.stringify({ action: 'add_holiday', date: holidayInput }),
    });
    if (res.ok) {
      setHolidayInput('');
      showToast('Holiday date added.');
      loadData();
    }
  };

  const handleRemoveHoliday = async (date: string) => {
    const res = await adminFetch('/api/admin/settings', {
      method: 'POST',
      body: JSON.stringify({ action: 'remove_holiday', date }),
    });
    if (res.ok) {
      showToast('Holiday date removed.');
      loadData();
    }
  };

  const handleAddLeaveRange = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await adminFetch('/api/admin/settings', {
      method: 'POST',
      body: JSON.stringify({
        action: 'add_leave_range',
        doctorId: leaveDocId,
        start: leaveStart,
        end: leaveEnd,
        reason: leaveReason,
      }),
    });
    const d = await res.json();
    if (res.ok) {
      setLeaveReason('');
      showToast('Doctor leave range added.');
      loadData();
    } else {
      alert(d.error || 'Could not add leave range.');
    }
  };

  const handleRemoveLeaveRange = async (doctorId: string, rangeId: string) => {
    const res = await adminFetch('/api/admin/settings', {
      method: 'POST',
      body: JSON.stringify({ action: 'remove_leave_range', doctorId, rangeId }),
    });
    if (res.ok) {
      showToast('Leave range removed.');
      loadData();
    }
  };

  if (loading || !settings) {
    return (
      <div className="flex justify-center py-20">
        <div className="animate-spin w-8 h-8 border-2 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-heading text-2xl font-bold">Appointment Settings</h1>
          <p className="text-xs sm:text-sm text-slate-muted">
            Owner-only controls for session capacity, timings, doctor leave ranges, and holidays
          </p>
        </div>
        {toast && (
          <div className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-100 text-emerald-800 text-xs font-bold">
            <CheckCircle2 size={15} /> {toast}
          </div>
        )}
      </div>

      {/* Token Limits & Timings */}
      <form
        onSubmit={handleSaveSettings}
        className="bg-white dark:bg-slate-900 rounded-2xl border border-subtle dark:border-slate-800 p-6 space-y-5 shadow-2xs"
      >
        <h2 className="font-heading text-lg font-bold">Session Capacity & Consultation Rules</h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold mb-1.5">
              Tokens Per Doctor Per Session
            </label>
            <input
              type="number"
              min={5}
              max={100}
              value={settings.max_tokens_per_doctor}
              onChange={e =>
                setSettings({ ...settings, max_tokens_per_doctor: Number(e.target.value) })
              }
              className="w-full px-3.5 py-2.5 rounded-xl border border-subtle dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-semibold"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1.5">
              Walk-in & Phone Reserve (%)
            </label>
            <input
              type="number"
              min={0}
              max={90}
              value={settings.walkin_reserve_percent}
              onChange={e =>
                setSettings({ ...settings, walkin_reserve_percent: Number(e.target.value) })
              }
              className="w-full px-3.5 py-2.5 rounded-xl border border-subtle dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-semibold"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1.5">
              Booking Cut-Off Before Session Ends (mins)
            </label>
            <input
              type="number"
              min={0}
              max={180}
              value={settings.cutoff_minutes_before_end}
              onChange={e =>
                setSettings({ ...settings, cutoff_minutes_before_end: Number(e.target.value) })
              }
              className="w-full px-3.5 py-2.5 rounded-xl border border-subtle dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-semibold"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1.5">
              Avg. New Patient Consult (mins)
            </label>
            <input
              type="number"
              min={3}
              max={60}
              value={settings.new_patient_consult_min}
              onChange={e =>
                setSettings({ ...settings, new_patient_consult_min: Number(e.target.value) })
              }
              className="w-full px-3.5 py-2.5 rounded-xl border border-subtle dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-semibold"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1.5">
              Avg. Follow-Up Consult (mins)
            </label>
            <input
              type="number"
              min={2}
              max={45}
              value={settings.followup_consult_min}
              onChange={e =>
                setSettings({ ...settings, followup_consult_min: Number(e.target.value) })
              }
              className="w-full px-3.5 py-2.5 rounded-xl border border-subtle dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-semibold"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1.5">
              Skip Hold Waiting Window (mins)
            </label>
            <input
              type="number"
              min={5}
              max={60}
              value={settings.skip_wait_minutes}
              onChange={e =>
                setSettings({ ...settings, skip_wait_minutes: Number(e.target.value) })
              }
              className="w-full px-3.5 py-2.5 rounded-xl border border-subtle dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-semibold"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-primary hover:bg-primary-dark text-white text-sm font-bold rounded-xl cursor-pointer disabled:opacity-50"
        >
          <Save size={16} /> {saving ? 'Saving…' : 'Save Settings'}
        </button>
      </form>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Doctor Leave Date Ranges */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-subtle dark:border-slate-800 p-6 space-y-4 shadow-2xs">
          <h2 className="font-heading text-lg font-bold flex items-center gap-2">
            <CalendarOff size={18} className="text-primary" />
            Doctor Leave Ranges
          </h2>
          <p className="text-xs text-slate-muted">
            Dates inside a leave range are automatically hidden from patient online booking.
          </p>

          <form onSubmit={handleAddLeaveRange} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold mb-1">Doctor</label>
              <select
                value={leaveDocId}
                onChange={e => setLeaveDocId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-subtle dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
              >
                {doctors.map(d => (
                  <option key={d.id} value={d.id}>{d.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">From Date</label>
              <input
                type="date"
                required
                value={leaveStart}
                onChange={e => setLeaveStart(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-subtle dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">To Date</label>
              <input
                type="date"
                required
                value={leaveEnd}
                onChange={e => setLeaveEnd(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-subtle dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
              />
            </div>
            <div className="sm:col-span-2 flex gap-2">
              <input
                type="text"
                value={leaveReason}
                onChange={e => setLeaveReason(e.target.value)}
                placeholder="Reason (optional, e.g. Medical conference)"
                className="flex-1 px-3 py-2 rounded-xl border border-subtle dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
              />
              <button
                type="submit"
                className="px-4 py-2 bg-primary text-white text-xs font-bold rounded-xl flex items-center gap-1 cursor-pointer"
              >
                <Plus size={14} /> Add Leave
              </button>
            </div>
          </form>

          <div className="space-y-2 pt-2 border-t border-subtle dark:border-slate-800">
            {doctors.every(d => !d.leave_ranges || d.leave_ranges.length === 0) ? (
              <p className="text-xs text-slate-muted">No scheduled doctor leave ranges.</p>
            ) : (
              doctors.map(doc =>
                (doc.leave_ranges || []).map(range => (
                  <div
                    key={range.id}
                    className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 text-xs"
                  >
                    <div>
                      <span className="font-bold">{doc.name}:</span>{' '}
                      <span>{range.start} → {range.end}</span>
                      {range.reason && <span className="text-slate-muted"> ({range.reason})</span>}
                    </div>
                    <button
                      onClick={() => handleRemoveLeaveRange(doc.id, range.id)}
                      className="text-rose-600 hover:text-rose-800 p-1 cursor-pointer"
                      aria-label="Remove leave range"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))
              )
            )}
          </div>
        </div>

        {/* Custom Clinic Holiday Dates */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-subtle dark:border-slate-800 p-6 space-y-4 shadow-2xs">
          <h2 className="font-heading text-lg font-bold flex items-center gap-2">
            <Calendar size={18} className="text-primary" />
            Custom Clinic Holidays (Besides Sundays)
          </h2>
          <p className="text-xs text-slate-muted">
            Sundays are always marked as clinic holidays. Add regional holidays (Onam, Vishu, etc.) below.
          </p>

          <div className="flex gap-2">
            <input
              type="date"
              value={holidayInput}
              onChange={e => setHolidayInput(e.target.value)}
              className="flex-1 px-3.5 py-2 rounded-xl border border-subtle dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
            />
            <button
              type="button"
              onClick={handleAddHoliday}
              disabled={!holidayInput}
              className="px-4 py-2 bg-primary text-white text-xs font-bold rounded-xl flex items-center gap-1 disabled:opacity-40 cursor-pointer"
            >
              <Plus size={14} /> Add Holiday
            </button>
          </div>

          <div className="space-y-2 pt-2 border-t border-subtle dark:border-slate-800">
            {settings.holiday_dates.length === 0 ? (
              <p className="text-xs text-slate-muted">No custom holiday dates added.</p>
            ) : (
              settings.holiday_dates.map(date => (
                <div
                  key={date}
                  className="flex items-center justify-between p-2.5 rounded-xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-xs font-semibold"
                >
                  <span>{date} (Holiday)</span>
                  <button
                    onClick={() => handleRemoveHoliday(date)}
                    className="text-rose-600 hover:text-rose-800 p-1 cursor-pointer"
                    aria-label={`Remove holiday ${date}`}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
