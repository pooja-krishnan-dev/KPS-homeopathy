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
      <div className="flex items-center justify-center gap-2.5 mb-3" aria-hidden="true">
        <span className="h-0.5 w-8 rounded-full bg-primary/30 dark:bg-teal-400/30" />
        <span className="h-2 w-2 rounded-full bg-primary dark:bg-teal-400" />
        <span className="h-0.5 w-8 rounded-full bg-primary/30 dark:bg-teal-400/30" />
      </div>

      <h2 className="font-heading text-3xl md:text-4xl font-bold text-slate-dark dark:text-slate-50 tracking-tight">
        {t(titleKey)}
      </h2>
      {subtitleKey && (
        <p className="mt-3 text-slate-muted dark:text-slate-300 max-w-2xl mx-auto text-base sm:text-lg">
          {t(subtitleKey)}
        </p>
      )}
    </div>
  );
}
