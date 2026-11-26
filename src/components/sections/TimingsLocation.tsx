'use client';

import { useLanguage } from '@/components/providers/LanguageProvider';
import ScrollReveal from '@/components/ui/ScrollReveal';
import SectionHeading from '@/components/ui/SectionHeading';
import GlassCard from '@/components/ui/GlassCard';
import Button from '@/components/ui/Button';
import { MapPin, Phone, Clock, ExternalLink } from 'lucide-react';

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

  return (
    <section id="timings" className="py-20 bg-white/50 dark:bg-charcoal/80" aria-label="Timings and Location">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <SectionHeading titleKey="timingsTitle" subtitleKey="timingsSubtitle" />

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Timings table */}
          <ScrollReveal direction="left">
            <GlassCard>
              <div className="flex items-center gap-2 mb-5">
                <Clock size={20} className="text-sage" />
                <h3 className="font-heading text-lg font-semibold text-charcoal dark:text-cream">
                  Clinic Hours
                </h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm" aria-label="Clinic hours by day">
                  <thead>
                    <tr className="border-b border-sage/10">
                      <th className="text-left pb-3 text-charcoal/50 dark:text-cream/50 font-medium">Day</th>
                      <th className="text-center pb-3 text-charcoal/50 dark:text-cream/50 font-medium">{t('morning')}</th>
                      <th className="text-center pb-3 text-charcoal/50 dark:text-cream/50 font-medium">{t('afternoon')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-sage/5">
                    {days.map(d => (
                      <tr key={d.dayKey} className={d.isHoliday ? 'bg-red-50/50 dark:bg-red-900/10' : ''}>
                        <td className="py-3 font-medium text-charcoal dark:text-cream">
                          {t(d.dayKey)}
                        </td>
                        <td className="py-3 text-center text-charcoal/70 dark:text-cream/70">
                          {d.isHoliday ? (
                            <span className="inline-flex items-center gap-1 text-red-500 dark:text-red-400 text-xs font-medium">
                              🔴 {t('holiday')}
                            </span>
                          ) : d.morning}
                        </td>
                        <td className="py-3 text-center text-charcoal/70 dark:text-cream/70">
                          {d.isHoliday ? '—' : d.afternoon}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Token booking */}
              <div className="mt-6 pt-5 border-t border-sage/10">
                <p className="text-sm text-charcoal/60 dark:text-cream/60 mb-3">
                  {t('tokenBooking')}:
                </p>
                <Button variant="primary" href="tel:04672201129" aria-label="Call for token booking">
                  <Phone size={16} />
                  0467 2201129
                </Button>
              </div>
            </GlassCard>
          </ScrollReveal>

          {/* Map + address */}
          <ScrollReveal direction="right">
            <div className="space-y-5">
              {/* Address card */}
              <GlassCard>
                <div className="flex items-start gap-3">
                  <MapPin size={20} className="text-sage shrink-0 mt-0.5" />
                  <div>
                    <h3 className="font-heading text-lg font-semibold text-charcoal dark:text-cream mb-1">
                      Our Location
                    </h3>
                    <p className="text-sm text-charcoal/70 dark:text-cream/70 leading-relaxed">
                      Ground Floor, Fort Vihar Tourist Home,<br />
                      Puthiyatta, PO Kanhangad,<br />
                      Kerala, India
                    </p>
                    <div className="mt-4 flex flex-wrap gap-3">
                      <Button variant="primary" size="sm" href={MAPS_LINK} aria-label="Get directions on Google Maps">
                        <ExternalLink size={14} />
                        {t('getDirections')}
                      </Button>
                      <Button variant="outline" size="sm" href="tel:04672201129" aria-label="Call clinic">
                        <Phone size={14} />
                        {t('callForToken')}
                      </Button>
                    </div>
                  </div>
                </div>
              </GlassCard>

              {/* Embedded map */}
              <div className="rounded-2xl overflow-hidden border border-sage/15 shadow-sm aspect-video">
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
