'use client';

import { useLanguage } from '@/components/providers/LanguageProvider';
import ScrollReveal from '@/components/ui/ScrollReveal';
import SectionHeading from '@/components/ui/SectionHeading';
import GlassCard from '@/components/ui/GlassCard';
import { MessageSquare, Search, FlaskConical, CalendarCheck } from 'lucide-react';

const steps = [
  { titleKey: 'step1Title' as const, descKey: 'step1Desc' as const, Icon: MessageSquare },
  { titleKey: 'step2Title' as const, descKey: 'step2Desc' as const, Icon: Search },
  { titleKey: 'step3Title' as const, descKey: 'step3Desc' as const, Icon: FlaskConical },
  { titleKey: 'step4Title' as const, descKey: 'step4Desc' as const, Icon: CalendarCheck },
];

export default function HowItWorks() {
  const { t } = useLanguage();

  return (
    <section
      id="how-it-works"
      className="py-20 bg-mint dark:bg-slate-900/60"
      aria-label="How homeopathy works"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <SectionHeading titleKey="howItWorksTitle" subtitleKey="howItWorksSubtitle" />

        <div className="relative max-w-5xl mx-auto">
          {/* Subtle horizontal connecting bar on desktop */}
          <div
            className="hidden md:block absolute top-7 left-[10%] right-[10%] h-0.5 bg-teal-200 dark:bg-teal-900"
            aria-hidden="true"
          />

          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 relative z-10">
            {steps.map((step, i) => (
              <ScrollReveal key={step.titleKey} delay={i * 0.1}>
                <div className="flex flex-col items-center">
                  {/* Step Number Circle */}
                  <div className="w-12 h-12 rounded-full bg-primary text-white flex items-center justify-center font-heading font-bold text-base shadow-sm ring-4 ring-white dark:ring-slate-900 mb-5">
                    0{i + 1}
                  </div>

                  <GlassCard className="text-center w-full h-full flex flex-col items-center">
                    <div className="w-11 h-11 rounded-xl bg-teal-50 dark:bg-teal-950/70 text-primary dark:text-teal-400 flex items-center justify-center mb-3">
                      <step.Icon size={20} />
                    </div>
                    <h3 className="font-heading text-lg font-bold text-slate-dark dark:text-slate-100">
                      {t(step.titleKey)}
                    </h3>
                    <p className="mt-2 text-xs sm:text-sm text-slate-muted dark:text-slate-300 leading-relaxed">
                      {t(step.descKey)}
                    </p>
                  </GlassCard>
                </div>
              </ScrollReveal>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
