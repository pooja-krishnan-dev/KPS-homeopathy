'use client';

import { useLanguage } from '@/components/providers/LanguageProvider';
import { Phone, MessageCircle } from 'lucide-react';

export default function MobileBottomBar() {
  const { t } = useLanguage();

  return (
    <div className="fixed bottom-0 left-0 right-0 z-40 lg:hidden bg-cream/90 dark:bg-charcoal/90 backdrop-blur-lg border-t border-sage/15 safe-area-pb">
      <div className="flex">
        {/* Call for Token */}
        <a
          href="tel:04672201129"
          className="flex-1 flex items-center justify-center gap-2 py-3.5 text-sm font-semibold text-white bg-sage hover:bg-sage/90 transition-colors"
          aria-label="Call for token booking"
        >
          <Phone size={18} />
          {t('callToken')}
        </a>
        {/* Chat button */}
        <button
          onClick={() => {
            const event = new CustomEvent('open-chat');
            window.dispatchEvent(event);
          }}
          className="flex-1 flex items-center justify-center gap-2 py-3.5 text-sm font-semibold text-sage bg-transparent hover:bg-sage/10 transition-colors cursor-pointer"
          aria-label="Open chat"
        >
          <MessageCircle size={18} />
          {t('chat')}
        </button>
      </div>
    </div>
  );
}
