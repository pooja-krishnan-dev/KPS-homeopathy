'use client';

import { useLanguage } from '@/components/providers/LanguageProvider';
import ScrollReveal from '@/components/ui/ScrollReveal';
import SectionHeading from '@/components/ui/SectionHeading';
import GlassCard from '@/components/ui/GlassCard';
import Button from '@/components/ui/Button';
import { MapPin, Phone, Clock, ExternalLink, Ticket } from 'lucide-react';

const days = [
  { dayKey: 'monday' as const,    morning: '9:30 AM – 1:30 PM', afternoon: '3:30 PM – 7:30 PM', isHoliday: false },
  { dayKey: 'tuesday' as const,   morning: '9:30 AM – 1:30 PM', afternoon: '3:30 PM – 7:30 PM', isHoliday: false },
  { dayKey: 'wednesday' as const, morning: '9:30 AM – 1:30 PM', afternoon: '3:30 PM – 7:30 PM', isHoliday: false },
  { dayKey: 'thursday' as const,  morning: '9:30 AM – 1:30 PM', afternoon: '3:30 PM – 7:30 PM', isHoliday: false },
  { dayKey: 'friday' as const,    morning: '9:30 AM – 1:30 PM', afternoon: '3:30 PM – 7:30 PM', isHoliday: false },
  { dayKey: 'saturday' as const,  morning: '9:30 AM – 1:30 PM', afternoon: '3:30 PM – 7:30 PM', isHoliday: false },
  { dayKey: 'sunday' as const,    morning: '—', afternoon: '—', isHoliday: true },
];

const MAPS_EMBED = 'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3889.019!2d75.0983!3d12.5078!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3ba4a4a09c43b3c3%3A0x0!2sFort+Vihar+Tourist+Home%2C+Puthiyatta%2C+Kanhangad%2C+Kerala!5e0!3m2!1sen!2sin!4v1700000000000';
const MAPS_LINK = 'https://maps.google.com/?q=Fort+Vihar+Tourist+Home+Puthiyatta+Kanhangad+Kerala';

export default function TimingsLocation() {
  const { t } = useLanguage();

  const handleOpenBooking = () => {
    window.dispatchEvent(new CustomEvent('open-booking', { detail: { doctorId: 'any' } }));
  };

  return (
    <section id="timings" className="py-20 bg-mint dark:bg-slate-900/60" aria-label="Timings and Location">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <SectionHeading titleKey="timingsTitle" subtitleKey="timingsSubtitle" />

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
          {/* Timings table */}
          <ScrollReveal direction="left">
            <GlassCard className="h-full">
              <div className="flex items-center gap-2.5 mb-5 pb-3 border-b border-subtle dark:border-slate-700">
                <Clock size={20} className="text-primary dark:text-teal-400" />
                <h3 className="font-heading text-lg font-bold text-slate-dark dark:text-slate-100">
                  Weekly Consultation Hours
                </h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs sm:text-sm" aria-label="Clinic hours by day">
                  <thead>
                    <tr className="border-b border-subtle dark:border-slate-700 text-slate-muted dark:text-slate-400">
                      <th className="text-left pb-3 font-semibold">Day</th>
                      <th className="text-center pb-3 font-semibold">{t('morning')}</th>
                      <th className="text-center pb-3 font-semibold">{t('afternoon')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-subtle/60 dark:divide-slate-800">
                    {days.map(d => (
                      <tr key={d.dayKey} className={d.isHoliday ? 'bg-rose-50/60 dark:bg-rose-950/20' : ''}>
                        <td className="py-3 font-medium text-slate-dark dark:text-slate-200">
                          {t(d.dayKey)}
                        </td>
                        <td className="py-3 text-center text-slate-muted dark:text-slate-300">
                          {d.isHoliday ? (
                            <span className="inline-flex items-center gap-1 text-rose-600 dark:text-rose-400 font-bold text-xs">
                              🔴 {t('holiday')}
                            </span>
                          ) : d.morning}
                        </td>
                        <td className="py-3 text-center text-slate-muted dark:text-slate-300">
                          {d.isHoliday ? '—' : d.afternoon}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Direct Token booking actions */}
              <div className="mt-6 pt-5 border-t border-subtle dark:border-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <Button variant="accent" size="sm" onClick={handleOpenBooking} aria-label="Book Token Online">
                  <Ticket size={15} />
                  <span>{t('tokenBookOnline')}</span>
                </Button>
                <a
                  href="tel:04672201129"
                  className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-primary dark:text-teal-400 hover:underline"
                >
                  <Phone size={14} />
                  <span>Call Desk: 0467 2201129</span>
                </a>
              </div>
            </GlassCard>
          </ScrollReveal>

          {/* Map + address */}
          <ScrollReveal direction="right">
            <div className="space-y-6">
              {/* Address card */}
              <GlassCard>
                <div className="flex items-start gap-3.5">
                  <div className="w-10 h-10 rounded-xl bg-teal-50 dark:bg-teal-950/70 text-primary dark:text-teal-400 flex items-center justify-center shrink-0">
                    <MapPin size={22} />
                  </div>
                  <div className="flex-1">
                    <h3 className="font-heading text-lg font-bold text-slate-dark dark:text-slate-100 mb-1">
                      Clinic Address
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-muted dark:text-slate-300 leading-relaxed">
                      Ground Floor, Fort Vihar Tourist Home,<br />
                      Puthiyatta, PO Kanhangad, Kerala
                    </p>
                    <div className="mt-4 flex flex-wrap gap-3">
                      <Button variant="primary" size="sm" href={MAPS_LINK} aria-label="Get directions on Google Maps">
                        <ExternalLink size={14} />
                        <span>{t('getDirections')}</span>
                      </Button>
                      <Button variant="outline" size="sm" href="tel:04672201129" aria-label="Call clinic">
                        <Phone size={14} />
                        <span>{t('callForToken')}</span>
                      </Button>
                    </div>
                  </div>
                </div>
              </GlassCard>

              {/* Embedded map */}
              <div className="rounded-2xl overflow-hidden border border-subtle dark:border-slate-700 shadow-sm aspect-video">
                <iframe
                  src={MAPS_EMBED}
                  width="100%"
                  height="100%"
                  style={{ border: 0 }}
                  allowFullScreen
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                  title="Map of Multi Speciality Homeopathic Clinic, Kanhangad"
                  aria-label="Google Maps showing clinic location"
                />
              </div>
            </div>
          </ScrollReveal>
        </div>
      </div>
    </section>
  );
}
