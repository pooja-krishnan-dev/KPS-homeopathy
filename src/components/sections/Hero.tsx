'use client';

import { motion } from 'framer-motion';
import { useLanguage } from '@/components/providers/LanguageProvider';
import LiveStatus from './LiveStatus';
import LeafSVG from '@/components/botanical/LeafSVG';
import HerbSprigSVG from '@/components/botanical/HerbSprigSVG';
import MortarPestleSVG from '@/components/botanical/MortarPestleSVG';
import VialSVG from '@/components/botanical/VialSVG';
import Button from '@/components/ui/Button';
import { Phone } from 'lucide-react';

export default function Hero() {
  const { t } = useLanguage();

  return (
    <section
      id="hero"
      className="relative min-h-screen flex items-center justify-center overflow-hidden bg-cream dark:bg-charcoal pt-20"
      aria-label="Welcome"
    >
      {/* Botanical background decorations */}
      <div className="absolute inset-0 pointer-events-none" aria-hidden="true">
        <LeafSVG className="absolute top-20 left-[5%] opacity-20" />
        <HerbSprigSVG className="absolute top-32 right-[8%] opacity-15" />
        <MortarPestleSVG className="absolute bottom-32 left-[12%] opacity-15" />
        <VialSVG className="absolute bottom-24 right-[15%] opacity-15" />
        <LeafSVG className="absolute top-[40%] right-[3%] opacity-10 scale-75 rotate-45" />
        <HerbSprigSVG className="absolute bottom-[20%] left-[40%] opacity-10 scale-50" />

        {/* Soft radial glow */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-sage/5 rounded-full blur-3xl" />
      </div>

      {/* Content */}
      <div className="relative z-10 text-center px-4 max-w-4xl mx-auto">
        {/* Decorative botanical flourish */}
        <motion.div
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 1, ease: 'easeOut' }}
          className="mb-6"
        >
          <svg width="60" height="40" viewBox="0 0 60 40" fill="none" className="mx-auto text-sage/40">
            <path d="M30 35C20 25 5 20 5 10C5 5 10 2 15 5C20 8 25 20 30 35Z" stroke="currentColor" strokeWidth="1" />
            <path d="M30 35C40 25 55 20 55 10C55 5 50 2 45 5C40 8 35 20 30 35Z" stroke="currentColor" strokeWidth="1" />
          </svg>
        </motion.div>

        {/* Clinic name */}
        <motion.h1
          className="font-heading text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-bold text-charcoal dark:text-cream leading-tight"
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.2 }}
        >
          <span className="text-sage">Multi Speciality</span>
          <br />
          Homeopathic Clinic
        </motion.h1>

        {/* Tagline */}
        <motion.p
          className="mt-6 text-lg sm:text-xl text-charcoal/60 dark:text-cream/60 max-w-2xl mx-auto"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.4 }}
        >
          {t('tagline')}
        </motion.p>

        {/* CTA Buttons */}
        <motion.div
          className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.6 }}
        >
          <Button variant="primary" size="lg" href="tel:04672201129" aria-label="Call to book a token">
            <Phone size={20} />
            {t('bookToken')}
          </Button>
          <Button variant="outline" size="lg" href="#symptom-checker" aria-label="Go to symptom checker">
            {t('describeSymptoms')}
          </Button>
        </motion.div>

        {/* Live status badge */}
        <motion.div
          className="mt-8"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.8, delay: 0.9 }}
        >
          <LiveStatus />
        </motion.div>
      </div>

      {/* Bottom fade */}
      <div className="absolute bottom-0 left-0 right-0 h-32 bg-gradient-to-t from-cream dark:from-charcoal to-transparent pointer-events-none" />
    </section>
  );
}
