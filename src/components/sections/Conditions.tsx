'use client';

import { useLanguage } from '@/components/providers/LanguageProvider';
import ScrollReveal from '@/components/ui/ScrollReveal';
import SectionHeading from '@/components/ui/SectionHeading';
import {
  Droplets, Wind, Flame, Stethoscope, Bone,
  Heart, Baby, Brain, Activity, Leaf, Sun, Eye
} from 'lucide-react';

const conditions = [
  { name: 'Skin Conditions', nameML: 'ത്വക് രോഗങ്ങൾ', Icon: Droplets },
  { name: 'Allergies', nameML: 'അലർജി', Icon: Wind },
  { name: 'Asthma & Respiratory', nameML: 'ആസ്ത്മ & ശ്വാസകോശ രോഗങ്ങൾ', Icon: Flame },
  { name: 'Digestive Issues', nameML: 'ദഹന പ്രശ്നങ്ങൾ', Icon: Stethoscope },
  { name: 'Joint Pain & Arthritis', nameML: 'സന്ധി വേദന & ആർത്രൈറ്റിസ്', Icon: Bone },
  { name: "Women's Health", nameML: 'സ്ത്രീ ആരോഗ്യം', Icon: Heart },
  { name: "Children's Health", nameML: 'കുട്ടികളുടെ ആരോഗ്യം', Icon: Baby },
  { name: 'Migraine & Headaches', nameML: 'മൈഗ്രേൻ & തലവേദന', Icon: Brain },
  { name: 'Thyroid Disorders', nameML: 'തൈറോയ്ഡ് രോഗങ്ങൾ', Icon: Activity },
  { name: 'Lifestyle Disorders', nameML: 'ജീവിതശൈലി രോഗങ്ങൾ', Icon: Leaf },
  { name: 'Hair & Scalp Issues', nameML: 'മുടി & തലയോട്ടി പ്രശ്നങ്ങൾ', Icon: Sun },
  { name: 'Eye Complaints', nameML: 'കണ്ണ് സംബന്ധമായ പ്രശ്നങ്ങൾ', Icon: Eye },
];

export default function Conditions() {
  const { t, language } = useLanguage();

  return (
    <section id="conditions" className="py-20 bg-cream dark:bg-charcoal" aria-label="Conditions we consult for">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <SectionHeading titleKey="conditionsTitle" subtitleKey="conditionsSubtitle" />

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {conditions.map((cond, i) => (
            <ScrollReveal key={cond.name} delay={i * 0.05}>
              <div className="group relative p-5 rounded-2xl bg-white/60 dark:bg-charcoal/40 backdrop-blur-sm border border-sage/10 hover:border-sage/30 transition-all duration-300 hover:shadow-lg hover:shadow-sage/5 hover:-translate-y-1 cursor-default">
                <div className="w-10 h-10 rounded-xl bg-sage/10 group-hover:bg-sage/20 flex items-center justify-center transition-colors mb-3">
                  <cond.Icon size={20} className="text-sage" />
                </div>
                <h3 className="text-sm font-medium text-charcoal dark:text-cream">
                  {language === 'ml' ? cond.nameML : cond.name}
                </h3>
              </div>
            </ScrollReveal>
          ))}
        </div>

        {/* Disclaimer */}
        <p className="mt-8 text-center text-xs text-charcoal/40 dark:text-cream/40 max-w-2xl mx-auto">
          {t('conditionsDisclaimer')}
        </p>
      </div>
    </section>
  );
}
