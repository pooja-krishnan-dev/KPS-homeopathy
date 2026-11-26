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
    new: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300',
    reviewed: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300',
    contacted: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300',
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="font-heading text-2xl font-semibold text-charcoal dark:text-cream">
          Symptom Submissions
        </h1>
        <button
          onClick={fetchSubmissions}
          className="flex items-center gap-2 px-4 py-2 text-sm text-sage border border-sage/30 rounded-xl hover:bg-sage/5 transition cursor-pointer"
        >
          <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
          Refresh
        </button>
      </div>

      {loading ? (
        <div className="flex justify-center py-16">
          <div className="animate-spin w-8 h-8 border-2 border-sage border-t-transparent rounded-full" />
        </div>
      ) : submissions.length === 0 ? (
        <div className="text-center py-16 text-charcoal/40 dark:text-cream/40">
          No submissions yet.
        </div>
      ) : (
        <div className="space-y-3">
          {submissions.map(sub => (
            <div
              key={sub.id}
              className="bg-white/60 dark:bg-charcoal/60 backdrop-blur-sm rounded-2xl border border-sage/15 overflow-hidden"
            >
              {/* Summary row */}
              <button
                className="w-full flex items-center gap-4 px-5 py-4 text-left hover:bg-sage/5 transition cursor-pointer"
                onClick={() => setExpanded(expanded === sub.id ? null : sub.id)}
              >
                <div className="flex-1 grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm">
                  <div className="flex items-center gap-2">
                    <User size={14} className="text-sage" />
                    <span className="font-medium text-charcoal dark:text-cream truncate">{sub.name}</span>
                    <span className="text-charcoal/50 dark:text-cream/50">({sub.age})</span>
                  </div>
                  <div className="flex items-center gap-2 text-charcoal/70 dark:text-cream/70">
                    <Phone size={14} className="text-sage" />
                    {sub.phone}
                  </div>
                  <div className="text-charcoal/80 dark:text-cream/80 font-medium truncate">
                    {sub.condition}
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`px-2 py-0.5 text-xs font-medium rounded-full ${statusColors[sub.status]}`}>
                      {sub.status}
                    </span>
                    <span className="text-xs text-charcoal/40 dark:text-cream/40 flex items-center gap-1 ml-auto">
                      <Calendar size={12} />
                      {new Date(sub.created_at).toLocaleDateString('en-IN')}
                    </span>
                  </div>
                </div>
                {expanded === sub.id ? <ChevronUp size={16} className="shrink-0 text-charcoal/40" /> : <ChevronDown size={16} className="shrink-0 text-charcoal/40" />}
              </button>

              {/* Detail panel */}
              {expanded === sub.id && (
                <div className="px-5 pb-5 border-t border-sage/10 pt-4 space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                    <div>
                      <span className="text-charcoal/50 dark:text-cream/50 block mb-1">Symptoms</span>
                      <p className="text-charcoal dark:text-cream bg-sage/5 p-3 rounded-xl">{sub.symptoms}</p>
                    </div>
                    <div className="space-y-2">
                      <div>
                        <span className="text-charcoal/50 dark:text-cream/50 block mb-0.5">Duration</span>
                        <span className="text-charcoal dark:text-cream">{sub.duration}</span>
                      </div>
                      {sub.preferred_doctor && (
                        <div>
                          <span className="text-charcoal/50 dark:text-cream/50 block mb-0.5">Preferred Doctor</span>
                          <span className="text-charcoal dark:text-cream">{sub.preferred_doctor}</span>
                        </div>
                      )}
                      {sub.preferred_time && (
                        <div>
                          <span className="text-charcoal/50 dark:text-cream/50 block mb-0.5">Preferred Time</span>
                          <span className="text-charcoal dark:text-cream">{sub.preferred_time}</span>
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="flex gap-3 pt-2">
                    <a href={`tel:${sub.phone}`} className="px-4 py-2 text-sm bg-sage text-white rounded-xl hover:bg-sage/90 transition">
                      📞 Call Patient
                    </a>
                    <a href={`https://wa.me/91${sub.phone.replace(/\D/g, '')}`} target="_blank" rel="noopener noreferrer" className="px-4 py-2 text-sm border border-green-500 text-green-600 rounded-xl hover:bg-green-50 transition">
                      WhatsApp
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
