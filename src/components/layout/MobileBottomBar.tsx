'use client';

import { useLanguage } from '@/components/providers/LanguageProvider';
import { Ticket, MessageCircle, Phone } from 'lucide-react';

export default function MobileBottomBar() {
  const { t } = useLanguage();

  const handleOpenBooking = () => {
    window.dispatchEvent(new CustomEvent('open-booking', { detail: { doctorId: 'any' } }));
  };

  const handleOpenChat = () => {
    window.dispatchEvent(new CustomEvent('open-chat'));
  };

  return (
    <div className="fixed bottom-0 left-0 right-0 z-40 lg:hidden bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-subtle dark:border-slate-800 shadow-[0_-4px_12px_rgba(15,23,42,0.08)] safe-area-pb">
      <div className="flex items-center">
        {/* Book Token Online */}
        <button
          onClick={handleOpenBooking}
          className="flex-1 flex items-center justify-center gap-1.5 py-3.5 text-xs sm:text-sm font-bold text-slate-dark bg-accent hover:bg-accent-hover transition-colors cursor-pointer"
          aria-label="Book a token online"
        >
          <Ticket size={16} />
          <span>{t('bookToken')}</span>
        </button>

        {/* Call Helpline */}
        <a
          href="tel:04672201129"
          className="px-3.5 py-3.5 flex items-center justify-center text-slate-muted dark:text-slate-300 border-l border-subtle/80 dark:border-slate-800 hover:text-primary transition-colors"
          title="Call clinic helpline"
          aria-label="Call clinic directly"
        >
          <Phone size={17} />
        </a>

        {/* Chat */}
        <button
          onClick={handleOpenChat}
          className="flex-1 flex items-center justify-center gap-1.5 py-3.5 text-xs sm:text-sm font-semibold text-white bg-primary hover:bg-primary-dark transition-colors cursor-pointer"
          aria-label="Open chat"
        >
          <MessageCircle size={16} />
          <span>{t('chat')}</span>
        </button>
      </div>
    </div>
  );
}
