'use client';

import { useState, useEffect } from 'react';
import { useLanguage } from '@/components/providers/LanguageProvider';
import { getClinicStatus, ClinicStatus } from '@/lib/clinicHours';

/** Live open/closed status badge — Modern Calm Care style */
export default function LiveStatus() {
  const { language } = useLanguage();
  const [status, setStatus] = useState<ClinicStatus | null>(null);

  useEffect(() => {
    setStatus(getClinicStatus());
    const interval = setInterval(() => {
      setStatus(getClinicStatus());
    }, 60_000);
    return () => clearInterval(interval);
  }, []);

  if (!status) return null;

  return (
    <div
      className="inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-white dark:bg-slate-900 border border-subtle dark:border-slate-700 shadow-2xs"
      role="status"
      aria-live="polite"
    >
      <span className="relative flex h-2.5 w-2.5">
        {status.isOpen && (
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
        )}
        <span
          className={`relative inline-flex rounded-full h-2.5 w-2.5 ${
            status.isOpen ? 'bg-emerald-500' : 'bg-rose-500'
          }`}
        />
      </span>
      <span className="text-xs sm:text-sm font-semibold text-slate-dark dark:text-slate-200">
        {language === 'ml' ? status.messageML : status.message}
      </span>
    </div>
  );
}
