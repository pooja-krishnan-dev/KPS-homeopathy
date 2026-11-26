'use client';

import { useState, useEffect } from 'react';
import { useLanguage } from '@/components/providers/LanguageProvider';
import { useTheme } from '@/components/providers/ThemeProvider';
import { Menu, X, Sun, Moon, Globe } from 'lucide-react';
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
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <nav
      className={clsx(
        'fixed top-0 left-0 right-0 z-50 transition-all duration-300',
        scrolled
          ? 'bg-cream/80 dark:bg-charcoal/80 backdrop-blur-lg shadow-sm border-b border-sage/10'
          : 'bg-transparent'
      )}
      role="navigation"
      aria-label="Main navigation"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 md:h-20">
          {/* Logo */}
          <a
            href="#"
            className="font-heading text-lg md:text-xl font-semibold text-charcoal dark:text-cream truncate max-w-[200px] md:max-w-none"
            aria-label="Home"
          >
            <span className="text-sage">Multi Speciality</span>{' '}
            <span className="hidden sm:inline">Homeopathic Clinic</span>
            <span className="sm:hidden">Clinic</span>
          </a>

          {/* Desktop nav links */}
          <div className="hidden lg:flex items-center gap-1">
            {navLinks.map(link => (
              <a
                key={link.key}
                href={link.href}
                className="px-3 py-2 text-sm font-medium text-charcoal/70 dark:text-cream/70 hover:text-sage dark:hover:text-sage transition-colors rounded-lg hover:bg-sage/5"
              >
                {t(link.key)}
              </a>
            ))}
          </div>

          {/* Right controls */}
          <div className="flex items-center gap-2">
            {/* Language toggle */}
            <button
              onClick={() => setLanguage(language === 'en' ? 'ml' : 'en')}
              className="flex items-center gap-1.5 px-3 py-1.5 text-sm rounded-lg text-charcoal/70 dark:text-cream/70 hover:bg-sage/10 transition-colors cursor-pointer"
              aria-label={`Switch to ${language === 'en' ? 'Malayalam' : 'English'}`}
            >
              <Globe size={16} />
              <span className="hidden sm:inline">{t('language')}</span>
            </button>

            {/* Theme toggle */}
            <button
              onClick={toggleTheme}
              className="p-2 rounded-lg text-charcoal/70 dark:text-cream/70 hover:bg-sage/10 transition-colors cursor-pointer"
              aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            >
              {isDark ? <Sun size={18} /> : <Moon size={18} />}
            </button>

            {/* Mobile menu button */}
            <button
              onClick={() => setIsOpen(!isOpen)}
              className="lg:hidden p-2 rounded-lg text-charcoal/70 dark:text-cream/70 hover:bg-sage/10 transition-colors cursor-pointer"
              aria-label="Toggle menu"
              aria-expanded={isOpen}
            >
              {isOpen ? <X size={22} /> : <Menu size={22} />}
            </button>
          </div>
        </div>

        {/* Mobile menu */}
        {isOpen && (
          <div className="lg:hidden pb-4 border-t border-sage/10">
            <div className="pt-3 space-y-1">
              {navLinks.map(link => (
                <a
                  key={link.key}
                  href={link.href}
                  onClick={() => setIsOpen(false)}
                  className="block px-4 py-2.5 text-base font-medium text-charcoal/80 dark:text-cream/80 hover:text-sage hover:bg-sage/5 rounded-lg transition-colors"
                >
                  {t(link.key)}
                </a>
              ))}
            </div>
          </div>
        )}
      </div>
    </nav>
  );
}
