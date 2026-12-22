'use client';

import { TokenBooking } from '@/lib/types';
import { Printer, X } from 'lucide-react';

export default function TokenSlipModal({
  token,
  onClose,
}: {
  token: TokenBooking | null;
  onClose: () => void;
}) {
  if (!token) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-sm w-full border border-subtle dark:border-slate-800 shadow-2xl overflow-hidden print:shadow-none print:border-black">
        <div className="p-4 border-b border-subtle dark:border-slate-800 flex items-center justify-between print:hidden">
          <h3 className="font-heading font-bold text-base text-slate-dark dark:text-slate-100">
            Printable Token Slip
          </h3>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 cursor-pointer"
            aria-label="Close slip"
          >
            <X size={18} />
          </button>
        </div>

        {/* Printable Slip Body */}
        <div className="p-6 text-center space-y-3 text-slate-900 bg-white">
          <p className="font-heading font-bold text-base uppercase tracking-wide">
            Multi Speciality Homeopathic Clinic
          </p>
          <p className="text-[11px] text-slate-600">
            Puthiyatta, PO Kanhangad, Kerala · Tel: 0467 2201129
          </p>

          <div className="my-3 py-4 border-y-2 border-dashed border-slate-300">
            <p className="text-xs uppercase font-bold tracking-widest text-slate-500">
              Token Number
            </p>
            <p className="text-5xl font-extrabold text-teal-800 mt-1">
              #{token.token_number}
            </p>
            <p className="text-xs font-semibold text-slate-600 mt-1 uppercase">
              {token.patient_type === 'new' ? 'New Patient' : 'Follow-Up'} · {token.booking_source}
            </p>
          </div>

          <div className="text-left text-xs space-y-1.5 bg-slate-50 p-3 rounded-xl border border-slate-200">
            <div className="flex justify-between">
              <span className="text-slate-500">Patient:</span>
              <span className="font-bold">{token.patient_name} ({token.age}y)</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Doctor:</span>
              <span className="font-bold">{token.doctor_name}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Date:</span>
              <span className="font-bold">{token.date}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Session:</span>
              <span className="font-bold capitalize">
                {token.session} ({token.session === 'morning' ? '9:30 AM – 1:30 PM' : '3:30 PM – 7:30 PM'})
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Est. Time:</span>
              <span className="font-bold">{token.estimated_time}</span>
            </div>
          </div>

          <p className="text-[10px] text-slate-500 pt-2">
            Please arrive 10 mins before estimated time. Tokens are held for 15 mins if missed.
          </p>
        </div>

        <div className="p-4 border-t border-subtle dark:border-slate-800 flex gap-2 print:hidden">
          <button
            onClick={() => window.print()}
            className="flex-1 flex items-center justify-center gap-2 py-2.5 bg-primary text-white text-sm font-bold rounded-xl hover:bg-primary-dark cursor-pointer"
          >
            <Printer size={16} /> Print Slip
          </button>
          <button
            onClick={onClose}
            className="px-4 py-2.5 border border-subtle dark:border-slate-700 text-sm font-semibold rounded-xl cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
