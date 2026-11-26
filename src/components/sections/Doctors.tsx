'use client';

import { useLanguage } from '@/components/providers/LanguageProvider';
import ScrollReveal from '@/components/ui/ScrollReveal';
import SectionHeading from '@/components/ui/SectionHeading';
import GlassCard from '@/components/ui/GlassCard';
import { User } from 'lucide-react';

const doctors = [
  {
    name: 'Dr. Vivek Sudhakaran',
    qualifications: 'BHMS, MD, MF (London), FNR',
    nameML: 'ഡോ. വിവേക് സുധാകരൻ',
    isLead: true,
  },
  {
    name: 'Dr. Sandiptha Rag P',
    qualifications: 'BHMS',
    nameML: 'ഡോ. സന്ദിപ്ത രാഗ് P',
    isLead: false,
  },
  {
    name: 'Dr. Goutham P',
    qualifications: 'BHMS',
    nameML: 'ഡോ. ഗൗതം P',
    isLead: false,
  },
];

export default function Doctors() {
  const { t, language } = useLanguage();

  return (
    <section id="doctors" className="py-20 bg-white/50 dark:bg-charcoal/80" aria-label="Our Doctors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <SectionHeading titleKey="ourDoctors" subtitleKey="ourDoctorsSubtitle" />

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-8 max-w-5xl mx-auto">
          {doctors.map((doc, i) => (
            <ScrollReveal key={doc.name} delay={i * 0.15}>
              <GlassCard
                highlight={doc.isLead}
                className={`text-center ${doc.isLead ? 'md:-mt-4 md:scale-105' : ''}`}
              >
                {/* Lead badge */}
                {doc.isLead && (
                  <div className="mb-3">
                    <span className="inline-block px-3 py-1 text-xs font-semibold text-gold bg-gold/10 rounded-full border border-gold/20">
                      {t('leadConsultant')}
                    </span>
                  </div>
                )}

                {/* Placeholder avatar */}
                <div
                  className={`mx-auto w-24 h-24 rounded-full flex items-center justify-center mb-4 ${
                    doc.isLead
                      ? 'bg-sage/15 ring-2 ring-gold/30'
                      : 'bg-sage/10'
                  }`}
                  aria-hidden="true"
                >
                  <User size={36} className="text-sage/60" />
                </div>

                {/* Name */}
                <h3 className="font-heading text-xl font-semibold text-charcoal dark:text-cream">
                  {language === 'ml' ? doc.nameML : doc.name}
                </h3>

                {/* Qualifications */}
                <p className="mt-1 text-sm text-charcoal/50 dark:text-cream/50">
                  {doc.qualifications}
                </p>

                {/* Decorative leaf */}
                <div className="mt-4 flex justify-center" aria-hidden="true">
                  <svg width="30" height="20" viewBox="0 0 30 20" fill="none" className="text-sage/30">
                    <path
                      d="M15 18C10 12 2 10 2 5C2 2 5 1 8 3C11 5 13 12 15 18Z"
                      stroke="currentColor"
                      strokeWidth="0.8"
                    />
                    <path
                      d="M15 18C20 12 28 10 28 5C28 2 25 1 22 3C19 5 17 12 15 18Z"
                      stroke="currentColor"
                      strokeWidth="0.8"
                    />
                  </svg>
                </div>
              </GlassCard>
            </ScrollReveal>
          ))}
        </div>
      </div>
    </section>
  );
}
