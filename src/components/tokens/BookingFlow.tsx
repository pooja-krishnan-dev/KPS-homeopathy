'use client';

import { useState, useEffect } from 'react';
import { useLanguage } from '@/components/providers/LanguageProvider';
import { Doctor, SessionType, PatientType, TokenBooking } from '@/lib/types';
import Button from '@/components/ui/Button';
import {
  Calendar,
  Clock,
  User,
  Phone,
  CheckCircle2,
  AlertTriangle,
  QrCode,
  Share2,
  CalendarPlus,
  MapPin,
  ArrowRight,
  ArrowLeft,
  Shield,
  Stethoscope,
} from 'lucide-react';
import Link from 'next/link';

interface BookingDateItem {
  dateString: string;
  displayDate: string;
  dayName: string;
  isSunday: boolean;
  isToday: boolean;
}

interface SessionSlotInfo {
  remaining: number;
  total: number;
  isFull: boolean;
  isClosed: boolean;
  closedReason?: string;
}

export default function BookingFlow({
  preselectedDoctorId = 'any',
  onSuccess,
}: {
  preselectedDoctorId?: string;
  onSuccess?: (booking: TokenBooking) => void;
}) {
  const { t, language } = useLanguage();

  // Wizard steps: 1: Doctor, 2: Date, 3: Session, 4: Details, 5: Confirmation
  const [step, setStep] = useState<1 | 2 | 3 | 4 | 5>(1);

  // Form State
  const [doctorId, setDoctorId] = useState<string>(preselectedDoctorId);
  const [date, setDate] = useState<string>('');
  const [session, setSession] = useState<SessionType>('morning');
  const [patientName, setPatientName] = useState('');
  const [phone, setPhone] = useState('');
  const [age, setAge] = useState('');
  const [patientType, setPatientType] = useState<PatientType>('new');
  const [reason, setReason] = useState('');

  // Data from API
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [bookingDates, setBookingDates] = useState<BookingDateItem[]>([]);
  const [morningSlot, setMorningSlot] = useState<SessionSlotInfo | null>(null);
  const [eveningSlot, setEveningSlot] = useState<SessionSlotInfo | null>(null);
  const [loadingSlots, setLoadingSlots] = useState(false);

  // Submission State
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmedBooking, setConfirmedBooking] = useState<TokenBooking | null>(null);

  // Fetch doctors and dates on mount
  useEffect(() => {
    fetch('/api/tokens?doctors=1')
      .then(r => r.json())
      .then(d => {
        if (d.doctors) setDoctors(d.doctors);
      })
      .catch(() => {});

    fetch('/api/tokens?dates=1')
      .then(r => r.json())
      .then(d => {
        if (d.dates) {
          setBookingDates(d.dates);
          // Auto select first non-Sunday date
          const validDate = d.dates.find((item: BookingDateItem) => !item.isSunday);
          if (validDate) setDate(validDate.dateString);
        }
      })
      .catch(() => {});
  }, []);

  // Fetch slot availability whenever doctor or date changes
  useEffect(() => {
    if (!date) return;
    setLoadingSlots(true);

    Promise.all([
      fetch(`/api/tokens?doctor_id=${doctorId}&date=${date}&session=morning`).then(r => r.json()),
      fetch(`/api/tokens?doctor_id=${doctorId}&date=${date}&session=evening`).then(r => r.json()),
    ])
      .then(([m, e]) => {
        setMorningSlot(m);
        setEveningSlot(e);
      })
      .catch(() => {})
      .finally(() => setLoadingSlots(false));
  }, [doctorId, date]);

  // Validation
  const validateDetails = (): boolean => {
    setErrorMsg(null);
    if (!patientName.trim()) {
      setErrorMsg('Please enter patient name.');
      return false;
    }
    const cleanPhone = phone.replace(/\D/g, '').slice(-10);
    if (!/^[6-9]\d{9}$/.test(cleanPhone)) {
      setErrorMsg('Please enter a valid 10-digit Indian mobile number.');
      return false;
    }
    const ageNum = Number(age);
    if (!age || isNaN(ageNum) || ageNum < 1 || ageNum > 120) {
      setErrorMsg('Please enter a valid age (1-120).');
      return false;
    }
    return true;
  };

  const handleBookingSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateDetails()) return;

    setSubmitting(true);
    setErrorMsg(null);

    try {
      const res = await fetch('/api/tokens', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          doctorId,
          date,
          session,
          patientName,
          phone,
          age: Number(age),
          patientType,
          reason,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to book token.');
      }

      setConfirmedBooking(data.booking);
      setStep(5);
      if (onSuccess) onSuccess(data.booking);
    } catch (err: any) {
      setErrorMsg(err.message || 'Something went wrong. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  // Generate .ics calendar download
  const handleAddToCalendar = () => {
    if (!confirmedBooking) return;
    const [y, m, d] = confirmedBooking.date.split('-').map(Number);
    const isMorning = confirmedBooking.session === 'morning';
    const startHour = isMorning ? 9 : 15;
    const startMin = 30;

    const startDate = `${y}${String(m).padStart(2, '0')}${String(d).padStart(2, '0')}T${String(startHour).padStart(2, '0')}${String(startMin).padStart(2, '0')}00`;
    const endDate = `${y}${String(m).padStart(2, '0')}${String(d).padStart(2, '0')}T${String(startHour + 2).padStart(2, '0')}0000`;

    const icsContent = `BEGIN:VCALENDAR
VERSION:2.0
PRODID:-//Multi Speciality Homeopathic Clinic//Token Booking//EN
BEGIN:VEVENT
UID:${confirmedBooking.id}@kpshomeopathy.com
DTSTAMP:${new Date().toISOString().replace(/[-:]/g, '').split('.')[0]}Z
DTSTART:${startDate}
DTEND:${endDate}
SUMMARY:Homeopathic Doctor Consultation - Token #${confirmedBooking.token_number}
DESCRIPTION:Token #${confirmedBooking.token_number} for ${confirmedBooking.patient_name} with ${confirmedBooking.doctor_name}. Estimated Time: ${confirmedBooking.estimated_time}. Multi Speciality Homeopathic Clinic, Puthiyatta, Kanhangad.
LOCATION:Ground Floor, Fort Vihar Tourist Home, Puthiyatta, PO Kanhangad, Kerala
STATUS:CONFIRMED
END:VEVENT
END:VCALENDAR`;

    const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Token-${confirmedBooking.token_number}-KPS-Clinic.ics`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  const getWhatsAppShareUrl = () => {
    if (!confirmedBooking) return '#';
    const text = encodeURIComponent(
      `🌿 *Multi Speciality Homeopathic Clinic Token Booking*\n\n` +
      `👤 *Patient:* ${confirmedBooking.patient_name}\n` +
      `🎟️ *Token Number:* #${confirmedBooking.token_number}\n` +
      `👨‍⚕️ *Doctor:* ${confirmedBooking.doctor_name}\n` +
      `📅 *Date:* ${confirmedBooking.date}\n` +
      `⏰ *Session:* ${confirmedBooking.session === 'morning' ? 'Morning (9:30 AM - 1:30 PM)' : 'Evening (3:30 PM - 7:30 PM)'}\n` +
      `⌛ *Estimated Time:* ${confirmedBooking.estimated_time}\n\n` +
      `📍 *Location:* Ground Floor, Fort Vihar Tourist Home, Puthiyatta, Kanhangad\n` +
      `📞 *Helpline:* 0467 2201129\n` +
      `🔗 Track Live Queue: https://kpshomeopathy.com/token/${confirmedBooking.id}`
    );
    return `https://wa.me/?text=${text}`;
  };

  return (
    <div className="w-full max-w-2xl mx-auto bg-white dark:bg-slate-900 rounded-3xl border border-subtle dark:border-slate-800 shadow-md p-5 sm:p-8">
      {/* Step Progress Header */}
      {step < 5 && (
        <div className="mb-8">
          <div className="flex items-center justify-between text-xs font-bold text-slate-muted dark:text-slate-400 uppercase tracking-wider mb-2">
            <span>Step {step} of 4</span>
            <span>
              {step === 1 && t('tokenStepDoctor')}
              {step === 2 && t('tokenStepDate')}
              {step === 3 && t('tokenStepSession')}
              {step === 4 && t('tokenStepDetails')}
            </span>
          </div>
          <div className="w-full bg-slate-100 dark:bg-slate-800 h-2 rounded-full overflow-hidden">
            <div
              className="bg-primary h-full transition-all duration-300"
              style={{ width: `${(step / 4) * 100}%` }}
            />
          </div>
        </div>
      )}

      {/* Error alert banner */}
      {errorMsg && (
        <div className="mb-6 p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 flex items-start gap-3">
          <AlertTriangle size={18} className="text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
          <p className="text-xs sm:text-sm text-rose-800 dark:text-rose-200">{errorMsg}</p>
        </div>
      )}

      {/* ─── STEP 1: CHOOSE DOCTOR ────────────────────────────────────────── */}
      {step === 1 && (
        <div className="space-y-4">
          <h2 className="font-heading text-xl sm:text-2xl font-bold text-slate-dark dark:text-slate-100">
            {t('tokenStepDoctor')}
          </h2>
          <p className="text-xs sm:text-sm text-slate-muted dark:text-slate-400">
            Choose your preferred homeopathic consultant or select &ldquo;Any available doctor&rdquo; for the earliest slot.
          </p>

          <div className="grid grid-cols-1 gap-3 pt-2">
            {/* Any Doctor option */}
            <button
              type="button"
              onClick={() => setDoctorId('any')}
              className={`w-full text-left p-4 rounded-2xl border-2 transition-all cursor-pointer ${
                doctorId === 'any'
                  ? 'border-primary bg-teal-50/60 dark:bg-teal-950/40 shadow-xs'
                  : 'border-subtle dark:border-slate-800 hover:border-primary/40'
              }`}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-primary text-white flex items-center justify-center font-bold text-sm">
                    ANY
                  </div>
                  <div>
                    <h3 className="font-bold text-sm sm:text-base text-slate-dark dark:text-slate-100">
                      {t('anyDoctor')}
                    </h3>
                    <p className="text-xs text-slate-muted dark:text-slate-400">
                      Auto-assigns doctor with the earliest available consultation token
                    </p>
                  </div>
                </div>
                {doctorId === 'any' && <CheckCircle2 size={20} className="text-primary" />}
              </div>
            </button>

            {/* Individual doctors */}
            {doctors.map(doc => (
              <button
                key={doc.id}
                type="button"
                onClick={() => setDoctorId(doc.id)}
                className={`w-full text-left p-4 rounded-2xl border-2 transition-all cursor-pointer ${
                  doctorId === doc.id
                    ? 'border-primary bg-teal-50/60 dark:bg-teal-950/40 shadow-xs'
                    : 'border-subtle dark:border-slate-800 hover:border-primary/40'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 text-primary dark:text-teal-400 flex items-center justify-center">
                      <Stethoscope size={20} />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="font-bold text-sm sm:text-base text-slate-dark dark:text-slate-100">
                          {language === 'ml' ? doc.nameML : doc.name}
                        </h3>
                        {doc.isLead && (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 dark:bg-teal-950 dark:text-teal-300">
                            Lead
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-muted dark:text-slate-400">
                        {doc.qualifications}
                      </p>
                    </div>
                  </div>
                  {doctorId === doc.id && <CheckCircle2 size={20} className="text-primary" />}
                </div>
              </button>
            ))}
          </div>

          <div className="pt-6 flex justify-end">
            <Button variant="accent" size="md" onClick={() => setStep(2)}>
              <span>Next: Select Date</span>
              <ArrowRight size={16} />
            </Button>
          </div>
        </div>
      )}

      {/* ─── STEP 2: CHOOSE DATE ──────────────────────────────────────────── */}
      {step === 2 && (
        <div className="space-y-4">
          <h2 className="font-heading text-xl sm:text-2xl font-bold text-slate-dark dark:text-slate-100">
            {t('tokenStepDate')}
          </h2>
          <p className="text-xs sm:text-sm text-slate-muted dark:text-slate-400">
            Booking available for today and the next 7 days. Sunday is a clinic holiday.
          </p>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
            {bookingDates.map(item => {
              const isSelected = date === item.dateString;
              const disabled = item.isSunday;

              return (
                <button
                  key={item.dateString}
                  type="button"
                  disabled={disabled}
                  onClick={() => setDate(item.dateString)}
                  className={`p-3.5 rounded-2xl border-2 text-center transition-all flex flex-col items-center justify-center ${
                    disabled
                      ? 'opacity-40 bg-slate-50 dark:bg-slate-800/40 border-subtle dark:border-slate-800 cursor-not-allowed'
                      : isSelected
                      ? 'border-primary bg-teal-50 dark:bg-teal-950/40 shadow-xs cursor-pointer'
                      : 'border-subtle dark:border-slate-800 hover:border-primary/50 cursor-pointer bg-white dark:bg-slate-800'
                  }`}
                >
                  <span className="text-xs font-semibold text-slate-muted dark:text-slate-400">
                    {item.dayName}
                  </span>
                  <span className="text-base sm:text-lg font-bold text-slate-dark dark:text-slate-100 my-0.5">
                    {item.displayDate}
                  </span>
                  {item.isSunday ? (
                    <span className="text-[10px] font-bold text-rose-500">Holiday</span>
                  ) : item.isToday ? (
                    <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400">Today</span>
                  ) : (
                    <span className="text-[10px] text-slate-400">Available</span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="pt-6 flex items-center justify-between">
            <Button variant="ghost" size="md" onClick={() => setStep(1)}>
              <ArrowLeft size={16} />
              <span>Back</span>
            </Button>
            <Button
              variant="accent"
              size="md"
              disabled={!date}
              onClick={() => setStep(3)}
            >
              <span>Next: Select Session</span>
              <ArrowRight size={16} />
            </Button>
          </div>
        </div>
      )}

      {/* ─── STEP 3: CHOOSE SESSION ───────────────────────────────────────── */}
      {step === 3 && (
        <div className="space-y-4">
          <h2 className="font-heading text-xl sm:text-2xl font-bold text-slate-dark dark:text-slate-100">
            {t('tokenStepSession')}
          </h2>
          <p className="text-xs sm:text-sm text-slate-muted dark:text-slate-400">
            Choose Morning or Evening consultation hours. Online booking closes 1 hour before session ends.
          </p>

          {loadingSlots ? (
            <div className="py-12 flex justify-center">
              <div className="animate-spin w-8 h-8 border-2 border-primary border-t-transparent rounded-full" />
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              {/* Morning Session */}
              {(() => {
                const disabled = morningSlot?.isClosed || morningSlot?.isFull;
                const isSelected = session === 'morning';

                return (
                  <button
                    type="button"
                    disabled={disabled}
                    onClick={() => setSession('morning')}
                    className={`p-5 rounded-2xl border-2 text-left transition-all ${
                      disabled
                        ? 'opacity-40 bg-slate-50 dark:bg-slate-800/40 border-subtle dark:border-slate-800 cursor-not-allowed'
                        : isSelected
                        ? 'border-primary bg-teal-50 dark:bg-teal-950/40 shadow-xs cursor-pointer'
                        : 'border-subtle dark:border-slate-800 hover:border-primary/50 cursor-pointer bg-white dark:bg-slate-800'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span className="font-bold text-base text-slate-dark dark:text-slate-100 flex items-center gap-2">
                        <Clock size={16} className="text-primary" />
                        Morning Session
                      </span>
                      {isSelected && !disabled && (
                        <CheckCircle2 size={18} className="text-primary" />
                      )}
                    </div>
                    <p className="text-xs text-slate-muted dark:text-slate-400 mb-3">
                      9:30 AM – 1:30 PM
                    </p>
                    <div className="pt-2 border-t border-subtle/80 dark:border-slate-700 flex justify-between text-xs">
                      {morningSlot?.isClosed ? (
                        <span className="text-rose-600 font-semibold">{morningSlot.closedReason || 'Closed'}</span>
                      ) : morningSlot?.isFull ? (
                        <span className="text-rose-600 font-semibold">Session Full</span>
                      ) : (
                        <span className="text-emerald-700 dark:text-emerald-400 font-bold">
                          {morningSlot?.remaining} of {morningSlot?.total} tokens left
                        </span>
                      )}
                    </div>
                  </button>
                );
              })()}

              {/* Evening Session */}
              {(() => {
                const disabled = eveningSlot?.isClosed || eveningSlot?.isFull;
                const isSelected = session === 'evening';

                return (
                  <button
                    type="button"
                    disabled={disabled}
                    onClick={() => setSession('evening')}
                    className={`p-5 rounded-2xl border-2 text-left transition-all ${
                      disabled
                        ? 'opacity-40 bg-slate-50 dark:bg-slate-800/40 border-subtle dark:border-slate-800 cursor-not-allowed'
                        : isSelected
                        ? 'border-primary bg-teal-50 dark:bg-teal-950/40 shadow-xs cursor-pointer'
                        : 'border-subtle dark:border-slate-800 hover:border-primary/50 cursor-pointer bg-white dark:bg-slate-800'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span className="font-bold text-base text-slate-dark dark:text-slate-100 flex items-center gap-2">
                        <Clock size={16} className="text-primary" />
                        Evening Session
                      </span>
                      {isSelected && !disabled && (
                        <CheckCircle2 size={18} className="text-primary" />
                      )}
                    </div>
                    <p className="text-xs text-slate-muted dark:text-slate-400 mb-3">
                      3:30 PM – 7:30 PM
                    </p>
                    <div className="pt-2 border-t border-subtle/80 dark:border-slate-700 flex justify-between text-xs">
                      {eveningSlot?.isClosed ? (
                        <span className="text-rose-600 font-semibold">{eveningSlot.closedReason || 'Closed'}</span>
                      ) : eveningSlot?.isFull ? (
                        <span className="text-rose-600 font-semibold">Session Full</span>
                      ) : (
                        <span className="text-emerald-700 dark:text-emerald-400 font-bold">
                          {eveningSlot?.remaining} of {eveningSlot?.total} tokens left
                        </span>
                      )}
                    </div>
                  </button>
                );
              })()}
            </div>
          )}

          <div className="pt-6 flex items-center justify-between">
            <Button variant="ghost" size="md" onClick={() => setStep(2)}>
              <ArrowLeft size={16} />
              <span>Back</span>
            </Button>
            <Button
              variant="accent"
              size="md"
              disabled={
                loadingSlots ||
                (session === 'morning' && (morningSlot?.isClosed || morningSlot?.isFull)) ||
                (session === 'evening' && (eveningSlot?.isClosed || eveningSlot?.isFull))
              }
              onClick={() => setStep(4)}
            >
              <span>Next: Patient Details</span>
              <ArrowRight size={16} />
            </Button>
          </div>
        </div>
      )}

      {/* ─── STEP 4: PATIENT DETAILS ──────────────────────────────────────── */}
      {step === 4 && (
        <form onSubmit={handleBookingSubmit} className="space-y-4">
          <h2 className="font-heading text-xl sm:text-2xl font-bold text-slate-dark dark:text-slate-100">
            {t('tokenStepDetails')}
          </h2>
          <p className="text-xs sm:text-sm text-slate-muted dark:text-slate-400">
            Enter the patient details. Maximum 2 active token bookings allowed per mobile number.
          </p>

          <div className="space-y-4 pt-2">
            <div>
              <label className="block text-xs sm:text-sm font-semibold text-slate-dark dark:text-slate-200 mb-1">
                Patient Full Name *
              </label>
              <input
                type="text"
                required
                value={patientName}
                onChange={e => setPatientName(e.target.value)}
                placeholder="Patient's name"
                className="w-full px-4 py-2.5 rounded-xl border border-subtle dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-dark dark:text-slate-100 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs sm:text-sm font-semibold text-slate-dark dark:text-slate-200 mb-1">
                  10-Digit Mobile Number *
                </label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={e => setPhone(e.target.value)}
                  placeholder="e.g. 9876543210"
                  maxLength={10}
                  className="w-full px-4 py-2.5 rounded-xl border border-subtle dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-dark dark:text-slate-100 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                />
              </div>

              <div>
                <label className="block text-xs sm:text-sm font-semibold text-slate-dark dark:text-slate-200 mb-1">
                  Age (Years) *
                </label>
                <input
                  type="number"
                  required
                  min={1}
                  max={120}
                  value={age}
                  onChange={e => setAge(e.target.value)}
                  placeholder="e.g. 35"
                  className="w-full px-4 py-2.5 rounded-xl border border-subtle dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-dark dark:text-slate-100 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                />
              </div>
            </div>

            {/* Patient Type */}
            <div>
              <label className="block text-xs sm:text-sm font-semibold text-slate-dark dark:text-slate-200 mb-1.5">
                Consultation Type
              </label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setPatientType('new')}
                  className={`p-3 rounded-xl border-2 text-xs sm:text-sm font-semibold text-center cursor-pointer transition ${
                    patientType === 'new'
                      ? 'border-primary bg-teal-50 dark:bg-teal-950/40 text-primary dark:text-teal-300'
                      : 'border-subtle dark:border-slate-700 text-slate-muted dark:text-slate-400'
                  }`}
                >
                  {t('patientTypeNew')}
                </button>
                <button
                  type="button"
                  onClick={() => setPatientType('followup')}
                  className={`p-3 rounded-xl border-2 text-xs sm:text-sm font-semibold text-center cursor-pointer transition ${
                    patientType === 'followup'
                      ? 'border-primary bg-teal-50 dark:bg-teal-950/40 text-primary dark:text-teal-300'
                      : 'border-subtle dark:border-slate-700 text-slate-muted dark:text-slate-400'
                  }`}
                >
                  {t('patientTypeFollowup')}
                </button>
              </div>
            </div>

            {/* Optional Reason */}
            <div>
              <label className="block text-xs sm:text-sm font-semibold text-slate-dark dark:text-slate-200 mb-1">
                Primary Complaint / Reason for Visit (Optional)
              </label>
              <input
                type="text"
                value={reason}
                onChange={e => setReason(e.target.value)}
                placeholder="e.g. Skin allergy, Cough, Joint pain"
                className="w-full px-4 py-2 rounded-xl border border-subtle dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-dark dark:text-slate-100 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
              />
            </div>

            {/* Privacy note */}
            <div className="flex items-center gap-2 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 text-xs text-slate-muted dark:text-slate-400">
              <Shield size={16} className="text-primary shrink-0" />
              <span>{t('privacyNote')}</span>
            </div>
          </div>

          <div className="pt-6 flex items-center justify-between">
            <Button variant="ghost" size="md" type="button" onClick={() => setStep(3)}>
              <ArrowLeft size={16} />
              <span>Back</span>
            </Button>
            <Button variant="accent" size="lg" type="submit" disabled={submitting}>
              <span>{submitting ? 'Generating Token…' : 'Confirm & Generate Token'}</span>
              <CheckCircle2 size={18} />
            </Button>
          </div>
        </form>
      )}

      {/* ─── STEP 5: CONFIRMATION CARD ────────────────────────────────────── */}
      {step === 5 && confirmedBooking && (
        <div className="space-y-6 text-center">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-emerald-100 dark:bg-teal-950/80 text-emerald-700 dark:text-emerald-400 mx-auto">
            <CheckCircle2 size={36} />
          </div>

          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-primary dark:text-teal-400">
              {t('tokenStepConfirm')}
            </span>
            <h2 className="font-heading text-2xl sm:text-3xl font-bold text-slate-dark dark:text-slate-50 mt-1">
              Your Consultation Token is Ready
            </h2>
          </div>

          {/* Ticket Card */}
          <div className="bg-gradient-to-b from-mint to-white dark:from-slate-800 dark:to-slate-800/90 rounded-3xl border-2 border-primary/30 p-6 text-left shadow-md space-y-4">
            <div className="flex justify-between items-start pb-4 border-b border-subtle dark:border-slate-700">
              <div>
                <span className="text-xs text-slate-muted dark:text-slate-400 block">Token Number</span>
                <span className="font-heading text-4xl sm:text-5xl font-extrabold text-primary dark:text-teal-400">
                  #{confirmedBooking.token_number}
                </span>
              </div>
              <div className="text-right">
                <span className="text-xs text-slate-muted dark:text-slate-400 block">Estimated Time</span>
                <span className="font-bold text-base sm:text-lg text-slate-dark dark:text-slate-100">
                  {confirmedBooking.estimated_time}
                </span>
                <span className="text-[11px] text-slate-400 block">(approximate)</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 text-xs sm:text-sm">
              <div>
                <span className="text-slate-muted dark:text-slate-400 block text-xs">Patient</span>
                <span className="font-bold text-slate-dark dark:text-slate-100">
                  {confirmedBooking.patient_name} ({confirmedBooking.age} yrs)
                </span>
              </div>
              <div>
                <span className="text-slate-muted dark:text-slate-400 block text-xs">Doctor</span>
                <span className="font-bold text-slate-dark dark:text-slate-100">
                  {confirmedBooking.doctor_name}
                </span>
              </div>
              <div>
                <span className="text-slate-muted dark:text-slate-400 block text-xs">Date</span>
                <span className="font-bold text-slate-dark dark:text-slate-100">
                  {confirmedBooking.date}
                </span>
              </div>
              <div>
                <span className="text-slate-muted dark:text-slate-400 block text-xs">Session</span>
                <span className="font-bold text-slate-dark dark:text-slate-100">
                  {confirmedBooking.session === 'morning' ? 'Morning (9:30 AM - 1:30 PM)' : 'Evening (3:30 PM - 7:30 PM)'}
                </span>
              </div>
            </div>

            {/* Stylized QR Code placeholder representation */}
            <div className="pt-3 border-t border-subtle dark:border-slate-700 flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs text-slate-muted dark:text-slate-400">
                <QrCode size={36} className="text-primary dark:text-teal-400" />
                <span>Show this digital token at reception on arrival</span>
              </div>
              <span className="text-[11px] font-mono bg-white dark:bg-slate-900 px-2 py-1 rounded border border-subtle dark:border-slate-700 text-slate-500">
                ID: {confirmedBooking.id.slice(0, 8)}
              </span>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-2">
            <Link
              href={`/token/${confirmedBooking.id}`}
              className="w-full inline-flex items-center justify-center gap-1.5 py-3 px-4 rounded-xl bg-primary text-white text-xs sm:text-sm font-bold hover:bg-primary-dark transition shadow-xs"
            >
              <Clock size={16} />
              <span>{t('trackQueueBtn')}</span>
            </Link>

            <button
              onClick={handleAddToCalendar}
              className="w-full inline-flex items-center justify-center gap-1.5 py-3 px-4 rounded-xl border border-subtle dark:border-slate-700 bg-white dark:bg-slate-800 text-xs sm:text-sm font-semibold hover:bg-mint dark:hover:bg-slate-700 transition cursor-pointer text-slate-dark dark:text-slate-200"
            >
              <CalendarPlus size={16} className="text-primary" />
              <span>Add to Calendar</span>
            </button>

            <a
              href={getWhatsAppShareUrl()}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full inline-flex items-center justify-center gap-1.5 py-3 px-4 rounded-xl border border-emerald-500 text-emerald-700 dark:text-emerald-400 text-xs sm:text-sm font-semibold hover:bg-emerald-50 dark:hover:bg-emerald-950/20 transition"
            >
              <Share2 size={16} />
              <span>Share on WhatsApp</span>
            </a>
          </div>

          {/* Directions & Prefer to call fallback */}
          <div className="pt-4 border-t border-subtle dark:border-slate-800 space-y-2 text-xs text-slate-muted dark:text-slate-400">
            <div className="flex items-center justify-center gap-1.5">
              <MapPin size={14} className="text-primary" />
              <span>Ground Floor, Fort Vihar Tourist Home, Puthiyatta, Kanhangad</span>
            </div>
            <p className="font-semibold text-slate-dark dark:text-slate-200">
              {t('preferToCall')}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
