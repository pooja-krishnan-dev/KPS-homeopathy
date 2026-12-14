'use client';

import { useState, useEffect } from 'react';
import { useLanguage } from '@/components/providers/LanguageProvider';
import { useTheme } from '@/components/providers/ThemeProvider';
import { Menu, X, Sun, Moon, Globe, Phone, Ticket } from 'lucide-react';
import Link from 'next/link';
import clsx from 'clsx';

const navLinks = [
  { key: 'navDoctors' as const, href: '#doctors' },
  { key: 'navConditions' as const, href: '#conditions' },
  { key: 'navHowItWorks' as const, href: '#how-it-works' },
  { key: 'navSymptoms' as const, href: '#symptom-checker' },
  { key: 'navTimings' as const, href: '#timings' },
];

export default function Navbar() {
  const { t, language, setLanguage } = useLanguage();
  const { isDark, toggleTheme } = useTheme();
  const [isOpen, setIsOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const openBooking = (doctorId = 'any') => {
    window.dispatchEvent(new CustomEvent('open-booking', { detail: { doctorId } }));
  };

  return (
    <header
      className={clsx(
        'sticky top-0 left-0 right-0 z-50 transition-all duration-200',
        'bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b',
        scrolled
          ? 'border-subtle dark:border-slate-800 shadow-sm'
          : 'border-subtle/60 dark:border-slate-800/60'
      )}
    >
      <nav
        className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8"
        role="navigation"
        aria-label="Main navigation"
      >
        <div className="flex items-center justify-between h-16 md:h-[72px] gap-4">
          {/* Logo / Clinic Name */}
          <Link
            href="/"
            className="flex items-center gap-2.5 min-w-0"
            aria-label="Multi Speciality Homeopathic Clinic Home"
          >
            <span
              className="w-9 h-9 rounded-xl bg-primary text-white flex items-center justify-center font-heading font-bold text-base shrink-0 shadow-xs"
              aria-hidden="true"
            >
              M
            </span>
            <span className="font-heading text-base md:text-lg font-bold text-slate-dark dark:text-slate-50 truncate">
              <span className="text-primary dark:text-teal-400">Multi Speciality</span>{' '}
              <span className="hidden sm:inline">Homeopathic Clinic</span>
              <span className="sm:hidden">Clinic</span>
            </span>
          </Link>

          {/* Centered Desktop Nav Links */}
          <div className="hidden lg:flex items-center gap-1">
            {navLinks.map(link => (
              <a
                key={link.key}
                href={link.href}
                className="px-3 py-2 text-sm font-medium text-slate-muted dark:text-slate-300 hover:text-primary dark:hover:text-teal-300 transition-colors rounded-lg hover:bg-mint dark:hover:bg-slate-800"
              >
                {t(link.key)}
              </a>
            ))}
            <Link
              href="/token"
              className="px-3 py-2 text-sm font-semibold text-primary dark:text-teal-400 hover:underline transition-colors"
            >
              Track Queue
            </Link>
          </div>

          {/* Right Controls: Language, Theme, Book Token CTA */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => setLanguage(language === 'en' ? 'ml' : 'en')}
              className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs sm:text-sm font-medium rounded-lg border border-subtle dark:border-slate-700 text-slate-dark dark:text-slate-200 hover:bg-mint dark:hover:bg-slate-800 transition-colors cursor-pointer"
              aria-label={`Switch to ${language === 'en' ? 'Malayalam' : 'English'}`}
            >
              <Globe size={15} className="text-primary dark:text-teal-400" />
              <span>{t('language')}</span>
            </button>

            <button
              onClick={toggleTheme}
              className="p-2 rounded-lg border border-subtle dark:border-slate-700 text-slate-muted dark:text-slate-300 hover:bg-mint dark:hover:bg-slate-800 transition-colors cursor-pointer"
              aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            >
              {isDark ? <Sun size={17} /> : <Moon size={17} />}
            </button>

            <button
              onClick={() => openBooking('any')}
              className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2 text-sm font-bold rounded-xl bg-accent text-slate-dark hover:bg-accent-hover shadow-xs transition-all duration-200 cursor-pointer"
              aria-label="Book a token online"
            >
              <Ticket size={15} />
              <span>{t('bookToken')}</span>
            </button>

            {/* Mobile menu button */}
            <button
              onClick={() => setIsOpen(!isOpen)}
              className="lg:hidden p-2 rounded-lg border border-subtle dark:border-slate-700 text-slate-dark dark:text-slate-200 hover:bg-mint dark:hover:bg-slate-800 transition-colors cursor-pointer"
              aria-label="Toggle menu"
              aria-expanded={isOpen}
            >
              {isOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>

        {/* Mobile menu */}
        {isOpen && (
          <div className="lg:hidden pb-4 border-t border-subtle dark:border-slate-800">
            <div className="pt-3 space-y-1">
              {navLinks.map(link => (
                <a
                  key={link.key}
                  href={link.href}
                  onClick={() => setIsOpen(false)}
                  className="block px-4 py-2.5 text-base font-medium text-slate-dark dark:text-slate-200 hover:text-primary dark:hover:text-teal-300 hover:bg-mint dark:hover:bg-slate-800 rounded-xl transition-colors"
                >
                  {t(link.key)}
                </a>
              ))}
              <Link
                href="/token"
                onClick={() => setIsOpen(false)}
                className="block px-4 py-2.5 text-base font-semibold text-primary dark:text-teal-400"
              >
                Track Live Queue
              </Link>
              <div className="pt-2 px-1 space-y-2">
                <button
                  onClick={() => {
                    setIsOpen(false);
                    openBooking('any');
                  }}
                  className="flex items-center justify-center gap-2 w-full py-2.5 text-sm font-bold rounded-xl bg-accent text-slate-dark hover:bg-accent-hover transition-colors cursor-pointer"
                >
                  <Ticket size={16} />
                  <span>{t('tokenBookOnline')}</span>
                </button>
                <a
                  href="tel:04672201129"
                  className="flex items-center justify-center gap-1.5 w-full py-2 text-xs font-semibold text-slate-muted dark:text-slate-400 hover:text-primary"
                >
                  <Phone size={13} />
                  <span>Prefer to call? 0467 2201129</span>
                </a>
              </div>
            </div>
          </div>
        )}
      </nav>
    </header>
  );
}
