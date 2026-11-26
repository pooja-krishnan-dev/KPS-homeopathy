'use client';

import { useState, useEffect } from 'react';
import { useLanguage } from '@/components/providers/LanguageProvider';
import { getClinicStatus, ClinicStatus } from '@/lib/clinicHours';

/** Live open/closed status badge — only computed client-side, updates every minute */
export default function LiveStatus() {
  const { language } = useLanguage();
  const [status, setStatus] = useState<ClinicStatus | null>(null);

  useEffect(() => {
    // Compute initial status on the client
    setStatus(getClinicStatus());
    const interval = setInterval(() => {
      setStatus(getClinicStatus());
    }, 60_000);
    return () => clearInterval(interval);
  }, []);

  // Render nothing until client-side hydration completes
  if (!status) return null;

  return (
    <div
      className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/60 dark:bg-charcoal/60 backdrop-blur-sm border border-sage/15 shadow-sm"
      role="status"
      aria-live="polite"
    >
      {/* Pulsing dot */}
      <span className="relative flex h-2.5 w-2.5">
        {status.isOpen && (
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75" />
        )}
        <span
          className={`relative inline-flex rounded-full h-2.5 w-2.5 ${
            status.isOpen ? 'bg-green-500' : 'bg-red-400'
          }`}
        />
      </span>
      <span className="text-sm font-medium text-charcoal/80 dark:text-cream/80">
        {language === 'ml' ? status.messageML : status.message}
      </span>
    </div>
  );
}
