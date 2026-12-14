'use client';

import { useEffect, useState } from 'react';
import { SymptomSubmission } from '@/lib/types';
import { RefreshCw, User, Phone, Calendar, ChevronDown, ChevronUp } from 'lucide-react';

export default function SubmissionsPage() {
  const [submissions, setSubmissions] = useState<SymptomSubmission[]>([]);
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState<string | null>(null);

  const fetchSubmissions = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/symptoms');
      if (res.ok) {
        const data = await res.json();
        setSubmissions(data.submissions || []);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchSubmissions(); }, []);

  const statusColors: Record<string, string> = {
    new: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800',
    reviewed: 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 border border-amber-200 dark:border-amber-800',
    contacted: 'bg-teal-100 text-teal-800 dark:bg-teal-950/60 dark:text-teal-300 border border-teal-200 dark:border-teal-800',
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="font-heading text-2xl font-bold text-slate-dark dark:text-slate-100">
            Symptom Submissions
          </h1>
          <p className="text-xs sm:text-sm text-slate-muted dark:text-slate-400 mt-0.5">
            Patient inquiry records submitted through the website
          </p>
        </div>
        <button
          onClick={fetchSubmissions}
          className="flex items-center gap-2 px-3.5 py-2 text-xs sm:text-sm font-semibold text-primary dark:text-teal-400 border border-subtle dark:border-slate-700 bg-white dark:bg-slate-900 rounded-xl hover:bg-mint dark:hover:bg-slate-800 transition cursor-pointer shadow-2xs"
        >
          <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
          <span>Refresh</span>
        </button>
      </div>

      {loading ? (
        <div className="flex justify-center py-20">
          <div className="animate-spin w-8 h-8 border-2 border-primary border-t-transparent rounded-full" />
        </div>
      ) : submissions.length === 0 ? (
        <div className="text-center py-20 bg-white dark:bg-slate-900 rounded-2xl border border-subtle dark:border-slate-800 text-slate-muted dark:text-slate-400 text-sm">
          No symptom submissions received yet.
        </div>
      ) : (
        <div className="space-y-3">
          {submissions.map(sub => (
            <div
              key={sub.id}
              className="bg-white dark:bg-slate-900 rounded-2xl border border-subtle dark:border-slate-800 shadow-2xs overflow-hidden"
            >
              {/* Summary row */}
              <button
                className="w-full flex items-center gap-4 px-5 py-4 text-left hover:bg-mint/40 dark:hover:bg-slate-800/40 transition cursor-pointer"
                onClick={() => setExpanded(expanded === sub.id ? null : sub.id)}
              >
                <div className="flex-1 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs sm:text-sm">
                  <div className="flex items-center gap-2">
                    <User size={15} className="text-primary dark:text-teal-400 shrink-0" />
                    <span className="font-semibold text-slate-dark dark:text-slate-100 truncate">{sub.name}</span>
                    <span className="text-slate-muted dark:text-slate-400">({sub.age})</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-slate-muted dark:text-slate-300">
                    <Phone size={14} className="text-primary dark:text-teal-400 shrink-0" />
                    <span>{sub.phone}</span>
                  </div>
                  <div className="text-slate-dark dark:text-slate-200 font-medium truncate">
                    {sub.condition}
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`px-2.5 py-0.5 text-xs font-semibold rounded-full ${statusColors[sub.status] || statusColors.new}`}>
                      {sub.status}
                    </span>
                    <span className="text-xs text-slate-muted dark:text-slate-400 flex items-center gap-1 ml-auto">
                      <Calendar size={12} />
                      {new Date(sub.created_at).toLocaleDateString('en-IN')}
                    </span>
                  </div>
                </div>
                {expanded === sub.id ? <ChevronUp size={16} className="shrink-0 text-slate-400" /> : <ChevronDown size={16} className="shrink-0 text-slate-400" />}
              </button>

              {/* Detail panel */}
              {expanded === sub.id && (
                <div className="px-5 pb-5 border-t border-subtle dark:border-slate-800 pt-4 space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs sm:text-sm">
                    <div>
                      <span className="text-slate-muted dark:text-slate-400 font-semibold block mb-1">Detailed Symptoms:</span>
                      <p className="text-slate-dark dark:text-slate-200 bg-slate-50 dark:bg-slate-800 p-3.5 rounded-xl border border-subtle/80 dark:border-slate-700 leading-relaxed">
                        {sub.symptoms}
                      </p>
                    </div>
                    <div className="space-y-2.5">
                      <div>
                        <span className="text-slate-muted dark:text-slate-400 font-semibold block mb-0.5">Duration:</span>
                        <span className="text-slate-dark dark:text-slate-200 font-medium">{sub.duration}</span>
                      </div>
                      {sub.preferred_doctor && (
                        <div>
                          <span className="text-slate-muted dark:text-slate-400 font-semibold block mb-0.5">Preferred Doctor:</span>
                          <span className="text-slate-dark dark:text-slate-200 font-medium">{sub.preferred_doctor}</span>
                        </div>
                      )}
                      {sub.preferred_time && (
                        <div>
                          <span className="text-slate-muted dark:text-slate-400 font-semibold block mb-0.5">Preferred Visit Time:</span>
                          <span className="text-slate-dark dark:text-slate-200 font-medium">{sub.preferred_time}</span>
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-3 pt-2">
                    <a
                      href={`tel:${sub.phone}`}
                      className="px-4 py-2 text-xs sm:text-sm font-semibold bg-primary text-white rounded-xl hover:bg-primary-dark transition shadow-2xs"
                    >
                      📞 Call Patient
                    </a>
                    <a
                      href={`https://wa.me/91${sub.phone.replace(/\D/g, '')}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-4 py-2 text-xs sm:text-sm font-semibold border border-emerald-500 text-emerald-700 dark:text-emerald-400 rounded-xl hover:bg-emerald-50 dark:hover:bg-emerald-950/20 transition"
                    >
                      WhatsApp Message
                    </a>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
