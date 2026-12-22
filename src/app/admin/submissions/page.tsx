'use client';

import { useEffect, useState } from 'react';
import { Doctor, SymptomStatus, SymptomSubmission } from '@/lib/types';
import { adminFetch, formatISTTime } from '@/lib/admin-client';
import { RefreshCw, Phone, Calendar, Search, Save } from 'lucide-react';

export default function SubmissionsPage() {
  const [submissions, setSubmissions] = useState<SymptomSubmission[]>([]);
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [search, setSearch] = useState('');
  const [notesDraft, setNotesDraft] = useState<Record<string, string>>({});

  const fetchSubmissions = async () => {
    setLoading(true);
    try {
      const res = await adminFetch('/api/admin/symptoms');
      if (res.ok) {
        const data = await res.json();
        const list: SymptomSubmission[] = data.submissions || [];
        setSubmissions(list);
        setDoctors(data.doctors || []);
        const drafts: Record<string, string> = {};
        list.forEach(s => {
          drafts[s.id] = s.internal_notes || '';
        });
        setNotesDraft(drafts);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSubmissions();
  }, []);

  const updateSubmission = async (
    id: string,
    payload: { status?: SymptomStatus; assigned_doctor_id?: string; internal_notes?: string }
  ) => {
    const res = await adminFetch('/api/admin/symptoms', {
      method: 'PATCH',
      body: JSON.stringify({ id, ...payload }),
    });
    if (res.ok) {
      fetchSubmissions();
    }
  };

  const filtered = submissions.filter(s => {
    if (statusFilter !== 'all' && s.status !== statusFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        s.name.toLowerCase().includes(q) ||
        s.phone.includes(q) ||
        s.condition.toLowerCase().includes(q) ||
        s.symptoms.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const statusColors: Record<string, string> = {
    new: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    contacted: 'bg-amber-100 text-amber-800 border-amber-200',
    booked: 'bg-teal-100 text-teal-800 border-teal-200',
    closed: 'bg-slate-100 text-slate-600 border-slate-200',
    reviewed: 'bg-sky-100 text-sky-800 border-sky-200',
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-heading text-2xl font-bold">Symptom Entries</h1>
          <p className="text-xs sm:text-sm text-slate-muted">
            Manage inquiries submitted through the website symptom box
          </p>
        </div>
        <button
          onClick={fetchSubmissions}
          className="flex items-center gap-2 px-3.5 py-2 text-xs sm:text-sm font-semibold text-primary border border-subtle dark:border-slate-700 bg-white dark:bg-slate-900 rounded-xl hover:bg-mint cursor-pointer"
        >
          <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
          <span>Refresh</span>
        </button>
      </div>

      {/* Filters & Search */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-subtle dark:border-slate-800 p-4 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3.5 top-3 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search name, phone, disease or symptoms..."
            className="w-full pl-10 pr-4 py-2 rounded-xl border border-subtle dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {['all', 'new', 'contacted', 'booked', 'closed'].map(st => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-2 rounded-xl text-xs font-bold capitalize border cursor-pointer ${
                statusFilter === st
                  ? 'bg-primary text-white border-primary'
                  : 'border-subtle dark:border-slate-700 hover:bg-mint'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-20">
          <div className="animate-spin w-8 h-8 border-2 border-primary border-t-transparent rounded-full" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-16 bg-white dark:bg-slate-900 rounded-2xl border border-subtle dark:border-slate-800 text-slate-muted text-sm">
          No symptom entries match the selected filter.
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map(sub => (
            <div
              key={sub.id}
              className="bg-white dark:bg-slate-900 rounded-2xl border border-subtle dark:border-slate-800 p-5 shadow-2xs space-y-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-bold text-base">
                      {sub.name} <span className="text-slate-muted font-normal">({sub.age}y)</span>
                    </h2>
                    <span className={`px-2.5 py-0.5 text-[11px] font-bold uppercase rounded-full border ${statusColors[sub.status] || statusColors.new}`}>
                      {sub.status}
                    </span>
                  </div>
                  <p className="text-xs text-slate-muted mt-1 flex flex-wrap items-center gap-3">
                    <span className="inline-flex items-center gap-1"><Phone size={12} /> {sub.phone}</span>
                    <span className="inline-flex items-center gap-1"><Calendar size={12} /> {formatISTTime(sub.created_at)}</span>
                    <span>Disease: <strong>{sub.condition}</strong></span>
                    <span>Duration: <strong>{sub.duration}</strong></span>
                    {sub.preferred_doctor && <span>Preferred: <strong>{sub.preferred_doctor}</strong></span>}
                  </p>
                </div>

                {/* One-tap Call & WhatsApp */}
                <div className="flex gap-2">
                  <a
                    href={`tel:${sub.phone}`}
                    className="px-3.5 py-2 text-xs font-bold bg-primary text-white rounded-xl hover:bg-primary-dark"
                  >
                    📞 Call
                  </a>
                  <a
                    href={`https://wa.me/91${sub.phone.replace(/\D/g, '').slice(-10)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3.5 py-2 text-xs font-bold border border-emerald-500 text-emerald-700 dark:text-emerald-400 rounded-xl hover:bg-emerald-50"
                  >
                    WhatsApp
                  </a>
                </div>
              </div>

              <div className="bg-slate-50 dark:bg-slate-800/60 p-3.5 rounded-xl border border-subtle dark:border-slate-700 text-xs sm:text-sm leading-relaxed">
                {sub.symptoms}
              </div>

              {/* Status, Assign Doctor & Internal Notes */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-3 pt-1 items-end">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-muted mb-1">Status</label>
                  <select
                    value={sub.status}
                    onChange={e => updateSubmission(sub.id, { status: e.target.value as SymptomStatus })}
                    className="w-full px-3 py-2 rounded-xl border border-subtle dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold"
                  >
                    <option value="new">New</option>
                    <option value="contacted">Contacted</option>
                    <option value="booked">Booked</option>
                    <option value="closed">Closed</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-muted mb-1">Assign Doctor</label>
                  <select
                    value={sub.assigned_doctor_id || ''}
                    onChange={e => updateSubmission(sub.id, { assigned_doctor_id: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-subtle dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold"
                  >
                    <option value="">Unassigned</option>
                    {doctors.map(d => (
                      <option key={d.id} value={d.id}>{d.name}</option>
                    ))}
                  </select>
                </div>

                <div className="md:col-span-2 flex gap-2">
                  <div className="flex-1">
                    <label className="block text-[11px] font-semibold text-slate-muted mb-1">Internal Reception Notes</label>
                    <input
                      type="text"
                      value={notesDraft[sub.id] ?? ''}
                      onChange={e => setNotesDraft({ ...notesDraft, [sub.id]: e.target.value })}
                      placeholder="Add internal follow-up note..."
                      className="w-full px-3 py-2 rounded-xl border border-subtle dark:border-slate-700 bg-white dark:bg-slate-800 text-xs"
                    />
                  </div>
                  <button
                    onClick={() => updateSubmission(sub.id, { internal_notes: notesDraft[sub.id] ?? '' })}
                    className="self-end px-3.5 py-2 bg-primary-dark text-white text-xs font-bold rounded-xl flex items-center gap-1 cursor-pointer"
                  >
                    <Save size={13} /> Save
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
