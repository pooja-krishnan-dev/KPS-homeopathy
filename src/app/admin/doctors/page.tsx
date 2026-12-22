'use client';

import { useEffect, useState } from 'react';
import { Doctor } from '@/lib/types';
import { adminFetch } from '@/lib/admin-client';
import { Save, Stethoscope, CheckCircle2, User } from 'lucide-react';

export default function DoctorsManagementPage() {
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [toast, setToast] = useState('');

  const loadDoctors = async () => {
    try {
      const res = await adminFetch('/api/admin/doctors');
      if (res.ok) {
        const data = await res.json();
        setDoctors(data.doctors || []);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDoctors();
  }, []);

  const updateLocal = (id: string, patch: Partial<Doctor>) => {
    setDoctors(prev => prev.map(d => (d.id === id ? { ...d, ...patch } : d)));
  };

  const handleSave = async (doc: Doctor) => {
    setSavingId(doc.id);
    try {
      const res = await adminFetch('/api/admin/doctors', {
        method: 'PATCH',
        body: JSON.stringify({
          id: doc.id,
          name: doc.name,
          nameML: doc.nameML,
          qualifications: doc.qualifications,
          experience: doc.experience,
          photo_url: doc.photo_url || '',
          active: doc.active,
          isLead: doc.isLead,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setToast(`Saved changes for ${doc.name}. Public website updated.`);
        setTimeout(() => setToast(''), 3500);
        loadDoctors();
      } else {
        alert(data.error || 'Unable to save doctor profile.');
      }
    } finally {
      setSavingId(null);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <div className="animate-spin w-8 h-8 border-2 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-heading text-2xl font-bold">Doctors Management</h1>
          <p className="text-xs sm:text-sm text-slate-muted">
            Changes saved here appear immediately on the public clinic website and token booking flow
          </p>
        </div>
        {toast && (
          <div className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-100 text-emerald-800 text-xs font-bold">
            <CheckCircle2 size={15} /> {toast}
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {doctors.map(doc => (
          <div
            key={doc.id}
            className="bg-white dark:bg-slate-900 rounded-2xl border border-subtle dark:border-slate-800 p-5 space-y-4 shadow-2xs"
          >
            <div className="flex items-center gap-3">
              {doc.photo_url ? (
                <img
                  src={doc.photo_url}
                  alt={doc.name}
                  className="w-14 h-14 rounded-full object-cover border border-primary"
                />
              ) : (
                <div className="w-14 h-14 rounded-full bg-teal-50 dark:bg-teal-950/50 border border-primary/40 flex items-center justify-center text-primary">
                  <User size={26} />
                </div>
              )}
              <div>
                <p className="font-heading font-bold text-base flex items-center gap-1.5">
                  <Stethoscope size={15} className="text-primary" /> {doc.name}
                </p>
                <p className="text-xs text-slate-muted">ID: {doc.id}</p>
              </div>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold mb-1">Display Name (English)</label>
                <input
                  type="text"
                  value={doc.name}
                  onChange={e => updateLocal(doc.id, { name: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-subtle dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
                />
              </div>

              <div>
                <label className="block font-semibold mb-1">Display Name (Malayalam)</label>
                <input
                  type="text"
                  value={doc.nameML}
                  onChange={e => updateLocal(doc.id, { nameML: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-subtle dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
                />
              </div>

              <div>
                <label className="block font-semibold mb-1">Qualifications</label>
                <input
                  type="text"
                  value={doc.qualifications}
                  onChange={e => updateLocal(doc.id, { qualifications: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-subtle dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
                />
              </div>

              <div>
                <label className="block font-semibold mb-1">Role / Title</label>
                <input
                  type="text"
                  value={doc.experience || ''}
                  onChange={e => updateLocal(doc.id, { experience: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-subtle dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
                />
              </div>

              <div>
                <label className="block font-semibold mb-1">Photo URL (optional)</label>
                <input
                  type="text"
                  value={doc.photo_url || ''}
                  onChange={e => updateLocal(doc.id, { photo_url: e.target.value })}
                  placeholder="https://... or /images/doctor.jpg"
                  className="w-full px-3 py-2 rounded-xl border border-subtle dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
                />
              </div>

              <div className="flex items-center justify-between pt-2">
                <label className="flex items-center gap-2 font-semibold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={doc.active}
                    onChange={e => updateLocal(doc.id, { active: e.target.checked })}
                    className="rounded border-slate-300 text-primary"
                  />
                  Active on Public Site
                </label>

                <label className="flex items-center gap-2 font-semibold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={doc.isLead}
                    onChange={e => updateLocal(doc.id, { isLead: e.target.checked })}
                    className="rounded border-slate-300 text-primary"
                  />
                  Lead Consultant
                </label>
              </div>
            </div>

            <button
              onClick={() => handleSave(doc)}
              disabled={savingId === doc.id}
              className="w-full py-2.5 bg-primary hover:bg-primary-dark text-white text-xs sm:text-sm font-bold rounded-xl flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <Save size={15} /> {savingId === doc.id ? 'Saving…' : 'Save Doctor Profile'}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
