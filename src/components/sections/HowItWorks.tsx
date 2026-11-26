'use client';

import { useLanguage } from '@/components/providers/LanguageProvider';
import ScrollReveal from '@/components/ui/ScrollReveal';
import SectionHeading from '@/components/ui/SectionHeading';
import GlassCard from '@/components/ui/GlassCard';
import { MessageSquare, Search, FlaskConical, CalendarCheck } from 'lucide-react';

const steps = [
  { titleKey: 'step1Title' as const, descKey: 'step1Desc' as const, Icon: MessageSquare, color: 'bg-sage/15' },
  { titleKey: 'step2Title' as const, descKey: 'step2Desc' as const, Icon: Search, color: 'bg-gold/15' },
  { titleKey: 'step3Title' as const, descKey: 'step3Desc' as const, Icon: FlaskConical, color: 'bg-sage/15' },
  { titleKey: 'step4Title' as const, descKey: 'step4Desc' as const, Icon: CalendarCheck, color: 'bg-gold/15' },
];

export default function HowItWorks() {
  const { t } = useLanguage();

  return (
    <section
      id="how-it-works"
      className="py-20 bg-white/50 dark:bg-charcoal/80"
      aria-label="How homeopathy works"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <SectionHeading titleKey="howItWorksTitle" subtitleKey="howItWorksSubtitle" />

        <div className="relative max-w-4xl mx-auto">
          {/* Connecting line (desktop) */}
          <div
            className="hidden md:block absolute top-1/2 left-0 right-0 h-px bg-sage/20"
            aria-hidden="true"
          />

          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            {steps.map((step, i) => (
              <ScrollReveal key={step.titleKey} delay={i * 0.15}>
                <div className="relative">
                  {/* Step number */}
                  <div className="flex justify-center mb-4">
                    <div className="relative z-10 w-10 h-10 rounded-full bg-sage text-white flex items-center justify-center font-heading font-bold text-sm shadow-md">
                      {i + 1}
                    </div>
                  </div>

                  <GlassCard className="text-center">
                    <div className={`mx-auto w-12 h-12 rounded-xl ${step.color} flex items-center justify-center mb-3`}>
                      <step.Icon size={22} className="text-sage" />
                    </div>
                    <h3 className="font-heading text-lg font-semibold text-charcoal dark:text-cream">
                      {t(step.titleKey)}
                    </h3>
                    <p className="mt-2 text-sm text-charcoal/60 dark:text-cream/60">
                      {t(step.descKey)}
                    </p>
                  </GlassCard>

                  {/* Vertical connecting line (mobile) */}
                  {i < steps.length - 1 && (
                    <div className="md:hidden flex justify-center my-2" aria-hidden="true">
                      <div className="w-px h-6 bg-sage/20" />
                    </div>
                  )}
                </div>
              </ScrollReveal>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
