'use client';

import { motion } from 'framer-motion';
import { useLanguage } from '@/components/providers/LanguageProvider';
import LiveStatus from './LiveStatus';
import Button from '@/components/ui/Button';
import { Phone, Clock, MapPin, ShieldCheck, Award, Stethoscope, Ticket } from 'lucide-react';

export default function Hero() {
  const { t } = useLanguage();

  const handleOpenBooking = () => {
    window.dispatchEvent(new CustomEvent('open-booking', { detail: { doctorId: 'any' } }));
  };

  return (
    <section
      id="hero"
      className="relative overflow-hidden bg-white dark:bg-slate-900 pt-10 pb-16 lg:pt-16 lg:pb-24 border-b border-subtle dark:border-slate-800"
      aria-label="Welcome"
    >
      {/* Soft background glow accents */}
      <div className="absolute top-0 right-0 -translate-y-1/4 translate-x-1/4 w-[600px] h-[600px] bg-emerald-500/5 dark:bg-teal-500/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-0 left-0 translate-y-1/4 -translate-x-1/4 w-[500px] h-[500px] bg-amber-500/5 dark:bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        {/* Split Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-8 items-center">
          {/* Left Column: Headings & CTAs */}
          <div className="lg:col-span-7 text-left">
            {/* Trust badge */}
            <motion.div
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4 }}
              className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-50 dark:bg-teal-950/60 border border-teal-200 dark:border-teal-800 text-primary dark:text-teal-300 text-xs sm:text-sm font-semibold mb-6"
            >
              <ShieldCheck size={16} className="text-primary dark:text-teal-400" />
              <span>Trusted Homeopathic Healthcare in Puthiyatta, Kanhangad</span>
            </motion.div>

            {/* Main Clinic Heading */}
            <motion.h1
              className="font-heading text-4xl sm:text-5xl lg:text-6xl font-extrabold text-slate-dark dark:text-slate-50 leading-[1.15] tracking-tight"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.1 }}
            >
              <span className="text-primary dark:text-teal-400">Multi Speciality</span>
              <br />
              Homeopathic Clinic
            </motion.h1>

            {/* Tagline */}
            <motion.p
              className="mt-5 text-lg sm:text-xl text-slate-muted dark:text-slate-300 max-w-xl leading-relaxed"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.2 }}
            >
              {t('tagline')}. Dedicated, individualized consultations by qualified doctors for lasting health and wellness.
            </motion.p>

            {/* CTA Buttons */}
            <motion.div
              className="mt-8 flex flex-wrap items-center gap-4"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.3 }}
            >
              <Button
                variant="accent"
                size="lg"
                onClick={handleOpenBooking}
                aria-label="Book a token online"
                className="shadow-sm hover:shadow-md cursor-pointer"
              >
                <Ticket size={18} />
                <span>{t('bookToken')}</span>
              </Button>
              <Button
                variant="outline"
                size="lg"
                href="#symptom-checker"
                aria-label="Go to symptom checker"
              >
                <Stethoscope size={18} />
                <span>{t('describeSymptoms')}</span>
              </Button>
            </motion.div>

            {/* Trust Highlights */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.5, delay: 0.4 }}
              className="mt-8 pt-6 border-t border-subtle dark:border-slate-800 flex flex-wrap items-center gap-6 text-xs sm:text-sm text-slate-muted dark:text-slate-400 font-medium"
            >
              <div className="flex items-center gap-2">
                <Award size={16} className="text-primary dark:text-teal-400" />
                <span>Qualified MD & BHMS Specialists</span>
              </div>
              <div className="flex items-center gap-2">
                <Clock size={16} className="text-primary dark:text-teal-400" />
                <span>Digital Token Queue System</span>
              </div>
            </motion.div>
          </div>

          {/* Right Column: Hero Visual Card / Placeholder Photo Area */}
          <motion.div
            className="lg:col-span-5"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, delay: 0.2 }}
          >
            <div className="relative rounded-3xl p-6 sm:p-8 bg-gradient-to-br from-mint via-white to-emerald-50/50 dark:from-slate-800 dark:via-slate-800 dark:to-teal-950/40 border border-teal-100 dark:border-teal-900/50 shadow-lg">
              {/* Decorative top badge */}
              <div className="flex items-center justify-between pb-6 border-b border-subtle dark:border-slate-700">
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-primary dark:text-teal-400">
                    Consultation Centre
                  </span>
                  <h3 className="font-heading text-lg font-bold text-slate-dark dark:text-slate-100">
                    Puthiyatta, Kanhangad
                  </h3>
                </div>
                <div className="w-12 h-12 rounded-2xl bg-primary/10 dark:bg-teal-900/40 flex items-center justify-center text-primary dark:text-teal-300">
                  <Stethoscope size={24} />
                </div>
              </div>

              {/* Clinic Representation Placeholder Area */}
              <div className="my-6 rounded-2xl overflow-hidden bg-slate-100 dark:bg-slate-700/50 border border-subtle dark:border-slate-700 aspect-[4/3] flex flex-col items-center justify-center p-6 text-center">
                <div className="w-16 h-16 rounded-full bg-white dark:bg-slate-800 shadow-sm flex items-center justify-center text-primary dark:text-teal-400 mb-3">
                  <MapPin size={28} />
                </div>
                <p className="font-heading font-semibold text-slate-dark dark:text-slate-100 text-base">
                  Ground Floor, Fort Vihar Tourist Home
                </p>
                <p className="text-xs text-slate-muted dark:text-slate-400 mt-1">
                  Puthiyatta, PO Kanhangad, Kerala
                </p>
                <button
                  onClick={handleOpenBooking}
                  className="mt-3 inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-xs font-bold bg-emerald-100 dark:bg-teal-950 text-emerald-800 dark:text-teal-300 border border-emerald-200 dark:border-teal-800 hover:bg-emerald-200 cursor-pointer transition"
                >
                  <Ticket size={13} />
                  <span>Digital Token Booking Active</span>
                </button>
              </div>

              {/* Doctors Quick Overview in Card */}
              <div className="space-y-2 text-xs text-slate-muted dark:text-slate-300">
                <div className="flex justify-between items-center py-1.5 border-b border-subtle/60 dark:border-slate-700/60">
                  <span className="font-medium text-slate-dark dark:text-slate-100">Lead Consultant</span>
                  <span>Dr. Vivek Sudhakaran (MD, London)</span>
                </div>
                <div className="flex justify-between items-center py-1.5 border-b border-subtle/60 dark:border-slate-700/60">
                  <span className="font-medium text-slate-dark dark:text-slate-100">Consultants</span>
                  <span>Dr. Sandiptha Rag P & Dr. Goutham P</span>
                </div>
                <div className="flex justify-between items-center py-1.5">
                  <span className="font-medium text-slate-dark dark:text-slate-100">Booking Desk Helpline</span>
                  <a href="tel:04672201129" className="font-bold text-primary dark:text-teal-300 hover:underline">
                    0467 2201129
                  </a>
                </div>
              </div>
            </div>
          </motion.div>
        </div>

        {/* Quick-Info Strip Beneath Hero */}
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.45 }}
          className="mt-12 rounded-2xl bg-mint dark:bg-slate-800/90 border border-teal-100 dark:border-slate-700 p-4 sm:p-5 shadow-xs"
        >
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 md:divide-x md:divide-subtle dark:md:divide-slate-700 items-center">
            {/* Live Status Badge */}
            <div className="flex items-center justify-start md:justify-center">
              <LiveStatus />
            </div>

            {/* Timings summary */}
            <div className="flex items-center justify-start md:justify-center gap-3 px-0 md:px-4 text-xs sm:text-sm">
              <Clock size={18} className="text-primary dark:text-teal-400 shrink-0" />
              <div>
                <span className="font-semibold text-slate-dark dark:text-slate-100 block">
                  9:30 AM – 1:30 PM & 3:30 PM – 7:30 PM
                </span>
                <span className="text-slate-muted dark:text-slate-400 text-xs">
                  Monday – Saturday · Sunday Holiday
                </span>
              </div>
            </div>

            {/* Direct Phone Booking */}
            <div className="flex items-center justify-start md:justify-center gap-3 px-0 md:px-4 text-xs sm:text-sm">
              <Phone size={18} className="text-accent shrink-0" />
              <div>
                <span className="text-slate-muted dark:text-slate-400 text-xs block">
                  Token Booking Helpline
                </span>
                <a
                  href="tel:04672201129"
                  className="font-bold text-slate-dark dark:text-slate-100 hover:text-primary dark:hover:text-teal-300 transition-colors"
                >
                  0467 2201129
                </a>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
