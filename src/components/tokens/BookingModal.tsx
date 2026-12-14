'use client';

import { useState, useEffect } from 'react';
import BookingFlow from './BookingFlow';
import { X } from 'lucide-react';

export default function BookingModal() {
  const [isOpen, setIsOpen] = useState(false);
  const [doctorId, setDoctorId] = useState('any');

  useEffect(() => {
    const handleOpen = (e: any) => {
      if (e.detail?.doctorId) {
        setDoctorId(e.detail.doctorId);
      } else {
        setDoctorId('any');
      }
      setIsOpen(true);
    };

    window.addEventListener('open-booking' as any, handleOpen);
    return () => window.removeEventListener('open-booking' as any, handleOpen);
  }, []);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/70 backdrop-blur-sm overflow-y-auto"
      role="dialog"
      aria-modal="true"
    >
      <div className="relative w-full max-w-2xl my-auto">
        <button
          onClick={() => setIsOpen(false)}
          className="absolute -top-3 -right-3 sm:-top-4 sm:-right-4 z-10 w-9 h-9 rounded-full bg-slate-900 text-white flex items-center justify-center shadow-md hover:bg-slate-800 transition cursor-pointer"
          aria-label="Close booking modal"
        >
          <X size={18} />
        </button>
        <BookingFlow preselectedDoctorId={doctorId} />
      </div>
    </div>
  );
}
