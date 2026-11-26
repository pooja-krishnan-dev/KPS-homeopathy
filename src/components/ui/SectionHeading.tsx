'use client';

import { useLanguage } from '@/components/providers/LanguageProvider';
import { TranslationKey } from '@/lib/translations';

interface SectionHeadingProps {
  titleKey: TranslationKey;
  subtitleKey?: TranslationKey;
}

export default function SectionHeading({ titleKey, subtitleKey }: SectionHeadingProps) {
  const { t } = useLanguage();

  return (
    <div className="text-center mb-12">
      {/* Decorative botanical divider */}
      <div className="flex items-center justify-center gap-3 mb-4">
        <div className="h-px w-12 bg-sage/30" />
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" className="text-sage opacity-50">
          <path
            d="M12 2C8 6 4 10 4 14c0 4.4 3.6 8 8 8s8-3.6 8-8c0-4-4-8-8-12z"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
          <path d="M12 8v10M9 12c1.5 1 4.5 1 6 0" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
        <div className="h-px w-12 bg-sage/30" />
      </div>

      <h2 className="font-heading text-3xl md:text-4xl text-charcoal dark:text-cream font-semibold">
        {t(titleKey)}
      </h2>
      {subtitleKey && (
        <p className="mt-3 text-charcoal/60 dark:text-cream/60 max-w-2xl mx-auto text-lg">
          {t(subtitleKey)}
        </p>
      )}
    </div>
  );
}
