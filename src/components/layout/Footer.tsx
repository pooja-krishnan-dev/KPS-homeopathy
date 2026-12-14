'use client';

import { useLanguage } from '@/components/providers/LanguageProvider';
import { Phone, Mail, Clock, MapPin, Heart } from 'lucide-react';

const footerLinks = [
  { key: 'navDoctors' as const, href: '#doctors' },
  { key: 'navConditions' as const, href: '#conditions' },
  { key: 'navHowItWorks' as const, href: '#how-it-works' },
  { key: 'navSymptoms' as const, href: '#symptom-checker' },
  { key: 'navTimings' as const, href: '#timings' },
];

export default function Footer() {
  const { t } = useLanguage();

  return (
    <footer className="bg-primary-dark dark:bg-slate-950 text-slate-200 pt-16 pb-24 lg:pb-10" role="contentinfo">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
          {/* Clinic info */}
          <div>
            <h3 className="font-heading text-xl font-bold text-white mb-4">
              {t('clinicName')}
            </h3>
            <div className="space-y-3 text-sm text-slate-300">
              <div className="flex items-start gap-2.5">
                <MapPin size={16} className="mt-0.5 shrink-0 text-amber-400" />
                <span>{t('address')}</span>
              </div>
              <div className="flex items-center gap-2.5">
                <Phone size={16} className="shrink-0 text-amber-400" />
                <a href="tel:04672201129" className="hover:text-white transition-colors">
                  0467 2201129
                </a>
              </div>
              <div className="flex items-center gap-2.5">
                <Mail size={16} className="shrink-0 text-amber-400" />
                <a href="mailto:drviveknambiar@gmail.com" className="hover:text-white transition-colors">
                  drviveknambiar@gmail.com
                </a>
              </div>
            </div>
          </div>

          {/* Quick links */}
          <div>
            <h4 className="font-heading text-lg font-semibold text-white mb-4">{t('footerQuickLinks')}</h4>
            <ul className="space-y-2 text-sm text-slate-300">
              {footerLinks.map(link => (
                <li key={link.key}>
                  <a href={link.href} className="hover:text-amber-300 transition-colors">
                    {t(link.key)}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Clinic hours */}
          <div>
            <h4 className="font-heading text-lg font-semibold text-white mb-4">{t('footerTimings')}</h4>
            <div className="space-y-2.5 text-sm text-slate-300">
              <div className="flex items-center gap-2">
                <Clock size={14} className="text-amber-400 shrink-0" />
                <span>{t('morning')}: 9:30 AM – 1:30 PM</span>
              </div>
              <div className="flex items-center gap-2">
                <Clock size={14} className="text-amber-400 shrink-0" />
                <span>{t('afternoon')}: 3:30 PM – 7:30 PM</span>
              </div>
              <p className="text-amber-200/80 text-xs mt-2 font-medium">{t('sunday')}: {t('holiday')}</p>
            </div>
          </div>

          {/* Contact */}
          <div>
            <h4 className="font-heading text-lg font-semibold text-white mb-4">{t('footerContact')}</h4>
            <div className="space-y-3">
              <a
                href="https://wa.me/919447855492"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 text-sm text-slate-200 hover:text-white transition-colors"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" className="text-emerald-400" aria-hidden="true">
                  <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z"/>
                  <path d="M12 0C5.373 0 0 5.373 0 12c0 2.625.846 5.059 2.284 7.034L.789 23.492a.5.5 0 00.611.611l4.458-1.495A11.952 11.952 0 0012 24c6.627 0 12-5.373 12-12S18.627 0 12 0zm0 22c-2.37 0-4.567-.817-6.3-2.183l-.44-.352-3.202 1.073 1.073-3.202-.352-.44A9.95 9.95 0 012 12C2 6.477 6.477 2 12 2s10 4.477 10 10-4.477 10-10 10z"/>
                </svg>
                WhatsApp
              </a>
              <div>
                <a
                  href="tel:04672201129"
                  className="inline-flex items-center gap-2 text-sm text-slate-200 hover:text-white transition-colors"
                >
                  <Phone size={16} className="text-amber-400" />
                  {t('tokenBooking')}: 0467 2201129
                </a>
              </div>
            </div>
          </div>
        </div>

        {/* Disclaimer */}
        <div className="mt-12 pt-8 border-t border-white/10">
          <p className="text-xs text-slate-300/80 max-w-3xl leading-relaxed">
            {t('footerDisclaimer')}
          </p>
          <div className="mt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <p className="text-xs text-slate-400">
              © 2026 Multi Speciality Homeopathic Clinic. All rights reserved.
            </p>
            <p className="text-xs text-slate-400 flex items-center gap-1">
              {t('madeWith')} <Heart size={12} className="text-amber-400" fill="currentColor" />
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
}
