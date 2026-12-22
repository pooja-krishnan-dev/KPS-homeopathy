'use client';

import { useEffect, useState } from 'react';
import { PatientNote, SymptomSubmission, TokenBooking } from '@/lib/types';
import { adminFetch, formatISTTime } from '@/lib/admin-client';
import {
  Search,
  User,
  Phone,
  Calendar,
  FilePlus2,
  Trash2,
  ShieldAlert,
  Clock,
  Lock,
} from 'lucide-react';

interface PatientRecord {
  phone: string;
  name: string;
  age: number;
  lastVisitDate: string;
  totalVisits: number;
  nextFollowupDate?: string;
  tokens: TokenBooking[];
  symptoms: SymptomSubmission[];
  notes: PatientNote[];
}

export default function PatientsDirectoryPage() {
  const [patients, setPatients] = useState<PatientRecord[]>([]);
  const [selected, setSelected] = useState<PatientRecord | null>(null);
  const [canViewNotes, setCanViewNotes] = useState(false);
  const [canDelete, setCanDelete] = useState(false);

  const [query, setQuery] = useState('');
  const [dueThisWeek, setDueThisWeek] = useState(false);
  const [loading, setLoading] = useState(true);

  // Add clinical note form
  const [noteText, setNoteText] = useState('');
  const [followupDate, setFollowupDate] = useState('');
  const [savingNote, setSavingNote] = useState(false);

  const fetchPatients = async (q = query, due = dueThisWeek, viewedPhone?: string) => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (q) qs.set('q', q);
      if (due) qs.set('due_this_week', '1');
      if (viewedPhone) qs.set('viewed_phone', viewedPhone);
      const res = await adminFetch(`/api/admin/patients?${qs.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setPatients(data.patients || []);
        setCanViewNotes(Boolean(data.canViewClinicalNotes));
        setCanDelete(Boolean(data.canDeletePatientData));
        if (selected) {
          const refreshed = (data.patients || []).find((p: PatientRecord) => p.phone === selected.phone);
          setSelected(refreshed || null);
        }
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPatients();
  }, [dueThisWeek]);

  const handleSelectPatient = (p: PatientRecord) => {
    setSelected(p);
    fetchPatients(query, dueThisWeek, p.phone);
  };

  const handleAddNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected || !noteText.trim()) return;
    setSavingNote(true);
    try {
      const res = await adminFetch('/api/admin/patients', {
        method: 'POST',
        body: JSON.stringify({
          patientPhone: selected.phone,
          patientName: selected.name,
          note: noteText,
          followupDate: followupDate || undefined,
        }),
      });
      if (res.ok) {
        setNoteText('');
        setFollowupDate('');
        fetchPatients(query, dueThisWeek);
      } else {
        const d = await res.json();
        alert(d.error || 'Could not save clinical note.');
      }
    } finally {
      setSavingNote(false);
    }
  };

  const handleDeletePatient = async (p: PatientRecord) => {
    if (
      !confirm(
        `Permanently erase ALL tokens, symptom entries, clinical notes, and chats for ${p.name} (${p.phone})? This cannot be undone.`
      )
    ) {
      return;
    }
    const res = await adminFetch(`/api/admin/patients?phone=${encodeURIComponent(p.phone)}`, {
      method: 'DELETE',
    });
    if (res.ok) {
      setSelected(null);
      fetchPatients(query, dueThisWeek);
    } else {
      const d = await res.json();
      alert(d.error || 'Delete failed.');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-heading text-2xl font-bold">Patients & Clinical Records</h1>
          <p className="text-xs sm:text-sm text-slate-muted">
            Search patient history, track follow-ups due this week, and manage doctor notes
          </p>
        </div>
      </div>

      {/* Data Retention Notice */}
      <div className="flex items-start gap-2.5 bg-mint dark:bg-teal-950/30 border border-teal-200 dark:border-teal-800 px-4 py-3 rounded-xl text-xs text-slate-dark dark:text-slate-200">
        <ShieldAlert size={16} className="text-primary shrink-0 mt-0.5" />
        <span>
          <strong>Data & Privacy Notice:</strong> Patient phone numbers, symptom details, and doctor case notes are confidential medical records. Access is logged in the audit trail. Records are retained strictly for clinical continuity and may be erased on patient request (Owner only).
        </span>
      </div>

      {/* Search + Follow-up Filter */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-subtle dark:border-slate-800 p-4 flex flex-col sm:flex-row gap-3 shadow-2xs">
        <form
          onSubmit={e => {
            e.preventDefault();
            fetchPatients(query, dueThisWeek);
          }}
          className="flex-1 flex gap-2"
        >
          <div className="relative flex-1">
            <Search size={16} className="absolute left-3.5 top-3 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={e => setQuery(e.target.value)}
              placeholder="Search patient name or 10-digit phone..."
              className="w-full pl-10 pr-4 py-2 rounded-xl border border-subtle dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
            />
          </div>
          <button
            type="submit"
            className="px-4 py-2 bg-primary text-white text-xs sm:text-sm font-bold rounded-xl cursor-pointer"
          >
            Search
          </button>
        </form>

        <button
          onClick={() => setDueThisWeek(!dueThisWeek)}
          className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold border flex items-center gap-2 cursor-pointer ${
            dueThisWeek
              ? 'bg-amber-500 text-slate-950 border-amber-500'
              : 'border-subtle dark:border-slate-700 hover:bg-mint'
          }`}
        >
          <Clock size={15} /> Follow-ups Due This Week
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Patient List */}
        <div className="lg:col-span-1 space-y-2.5">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-muted">
            Patients ({patients.length})
          </h2>

          {loading ? (
            <div className="p-10 flex justify-center bg-white dark:bg-slate-900 rounded-2xl border border-subtle">
              <div className="animate-spin w-6 h-6 border-2 border-primary border-t-transparent rounded-full" />
            </div>
          ) : patients.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-muted bg-white dark:bg-slate-900 rounded-2xl border border-subtle dark:border-slate-800">
              No matching patient records found.
            </div>
          ) : (
            patients.map(p => (
              <button
                key={p.phone}
                onClick={() => handleSelectPatient(p)}
                className={`w-full text-left p-4 rounded-2xl border transition cursor-pointer ${
                  selected?.phone === p.phone
                    ? 'border-primary bg-teal-50/70 dark:bg-teal-950/40 shadow-xs'
                    : 'border-subtle dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-primary/60'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-sm flex items-center gap-1.5">
                    <User size={14} className="text-primary" /> {p.name}
                  </span>
                  <span className="text-[11px] text-slate-muted">{p.age}y</span>
                </div>
                <p className="text-xs text-slate-muted mt-1 flex items-center gap-1.5">
                  <Phone size={12} /> {p.phone} · {p.totalVisits} visit(s)
                </p>
                {p.nextFollowupDate && (
                  <p className="text-[11px] text-amber-700 dark:text-amber-400 font-semibold mt-1 flex items-center gap-1">
                    <Calendar size={11} /> Follow-up: {p.nextFollowupDate}
                  </p>
                )}
              </button>
            ))
          )}
        </div>

        {/* Selected Patient Profile */}
        <div className="lg:col-span-2 bg-white dark:bg-slate-900 rounded-2xl border border-subtle dark:border-slate-800 p-6 shadow-2xs min-h-[420px]">
          {!selected ? (
            <div className="h-full flex items-center justify-center text-sm text-slate-muted">
              Select a patient on the left to view visit history and clinical notes.
            </div>
          ) : (
            <div className="space-y-6">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-subtle dark:border-slate-800 pb-4">
                <div>
                  <h2 className="font-heading text-xl font-bold">{selected.name}</h2>
                  <p className="text-xs sm:text-sm text-slate-muted mt-0.5">
                    Age {selected.age} · 📞 {selected.phone} · Last Visit: {selected.lastVisitDate}
                  </p>
                </div>

                {canDelete && (
                  <button
                    onClick={() => handleDeletePatient(selected)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-rose-300 text-rose-600 hover:bg-rose-50 text-xs font-bold cursor-pointer"
                  >
                    <Trash2 size={14} /> Delete Patient Data
                  </button>
                )}
              </div>

              {/* Clinical Notes (Doctor & Owner only) */}
              <div>
                <h3 className="font-heading font-bold text-base mb-2 flex items-center gap-2">
                  Doctor Clinical Notes & Follow-Up
                  {!canViewNotes && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded bg-slate-100 text-slate-600">
                      <Lock size={11} /> Restricted to Doctors & Owner
                    </span>
                  )}
                </h3>

                {canViewNotes ? (
                  <div className="space-y-4">
                    <form onSubmit={handleAddNote} className="bg-slate-50 dark:bg-slate-800/50 p-4 rounded-xl border border-subtle dark:border-slate-700 space-y-3">
                      <textarea
                        rows={3}
                        required
                        value={noteText}
                        onChange={e => setNoteText(e.target.value)}
                        placeholder="Add confidential case observations, potency / remedy notes..."
                        className="w-full px-3 py-2 rounded-xl border border-subtle dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                      />
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-2 text-xs">
                          <label htmlFor="followup-date" className="font-semibold text-slate-muted">
                            Next Follow-Up Date:
                          </label>
                          <input
                            id="followup-date"
                            type="date"
                            value={followupDate}
                            onChange={e => setFollowupDate(e.target.value)}
                            className="px-3 py-1.5 rounded-lg border border-subtle dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                          />
                        </div>
                        <button
                          type="submit"
                          disabled={savingNote}
                          className="inline-flex items-center gap-1.5 px-4 py-2 bg-primary text-white text-xs font-bold rounded-xl cursor-pointer disabled:opacity-50"
                        >
                          <FilePlus2 size={14} /> {savingNote ? 'Saving…' : 'Save Clinical Note'}
                        </button>
                      </div>
                    </form>

                    {selected.notes.length === 0 ? (
                      <p className="text-xs text-slate-muted">No clinical notes added yet.</p>
                    ) : (
                      <div className="space-y-2.5">
                        {selected.notes.map(n => (
                          <div key={n.id} className="p-3.5 rounded-xl border border-subtle dark:border-slate-800 text-xs space-y-1">
                            <div className="flex justify-between text-slate-muted font-semibold">
                              <span>{n.doctor_name}</span>
                              <span>{formatISTTime(n.created_at)}</span>
                            </div>
                            <p className="text-sm text-slate-dark dark:text-slate-100 whitespace-pre-wrap">{n.note}</p>
                            {n.followup_date && (
                              <p className="text-amber-700 dark:text-amber-400 font-semibold">
                                Follow-up scheduled: {n.followup_date}
                              </p>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ) : (
                  <p className="text-xs text-slate-muted bg-slate-50 dark:bg-slate-800 p-3 rounded-xl">
                    Reception accounts cannot view doctor clinical notes. Next follow-up date:{' '}
                    <strong>{selected.nextFollowupDate || 'Not set'}</strong>
                  </p>
                )}
              </div>

              {/* Past Tokens */}
              <div>
                <h3 className="font-heading font-bold text-base mb-2">
                  Token Visit History ({selected.tokens.length})
                </h3>
                {selected.tokens.length === 0 ? (
                  <p className="text-xs text-slate-muted">No token bookings recorded.</p>
                ) : (
                  <div className="space-y-2">
                    {selected.tokens.map(t => (
                      <div key={t.id} className="flex flex-wrap items-center justify-between p-3 rounded-xl border border-subtle dark:border-slate-800 text-xs">
                        <div>
                          <span className="font-bold">Token #{t.token_number}</span> · {t.date} ({t.session}) ·{' '}
                          <span className="text-primary font-semibold">{t.doctor_name}</span>
                          {t.reason && <span className="text-slate-muted"> — {t.reason}</span>}
                        </div>
                        <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 uppercase font-bold text-[10px]">
                          {t.status}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Symptom Submissions */}
              {selected.symptoms.length > 0 && (
                <div>
                  <h3 className="font-heading font-bold text-base mb-2">
                    Symptom Box Submissions ({selected.symptoms.length})
                  </h3>
                  <div className="space-y-2">
                    {selected.symptoms.map(s => (
                      <div key={s.id} className="p-3 rounded-xl border border-subtle dark:border-slate-800 text-xs space-y-1">
                        <div className="flex justify-between font-semibold">
                          <span>{s.condition} ({s.duration})</span>
                          <span className="uppercase text-primary">{s.status}</span>
                        </div>
                        <p className="text-slate-muted">{s.symptoms}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
