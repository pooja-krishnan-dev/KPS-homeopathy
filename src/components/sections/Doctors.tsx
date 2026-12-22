'use client';

import { useEffect, useState } from 'react';
import { useLanguage } from '@/components/providers/LanguageProvider';
import ScrollReveal from '@/components/ui/ScrollReveal';
import SectionHeading from '@/components/ui/SectionHeading';
import GlassCard from '@/components/ui/GlassCard';
import Button from '@/components/ui/Button';
import { User, CheckCircle2, GraduationCap, Ticket } from 'lucide-react';

interface PublicDoctor {
  id: string;
  name: string;
  qualifications: string;
  nameML: string;
  isLead: boolean;
  experience: string;
  photo_url?: string;
}

const DEFAULT_DOCTORS: PublicDoctor[] = [
  {
    id: 'dr-vivek',
    name: 'Dr. Vivek Sudhakaran',
    qualifications: 'BHMS, MD, MF (London), FNR',
    nameML: 'ഡോ. വിവേക് സുധാകരൻ',
    isLead: true,
    experience: 'Lead Consultant Specialist',
    photo_url: '',
  },
  {
    id: 'dr-sandiptha',
    name: 'Dr. Sandiptha Rag P',
    qualifications: 'BHMS',
    nameML: 'ഡോ. സന്ദിപ്ത രാഗ് P',
    isLead: false,
    experience: 'Consultant Homeopath',
    photo_url: '',
  },
  {
    id: 'dr-goutham',
    name: 'Dr. Goutham P',
    qualifications: 'BHMS',
    nameML: 'ഡോ. ഗൗതം P',
    isLead: false,
    experience: 'Consultant Homeopath',
    photo_url: '',
  },
];

export default function Doctors() {
  const { t, language } = useLanguage();
  const [doctors, setDoctors] = useState<PublicDoctor[]>(DEFAULT_DOCTORS);

  useEffect(() => {
    fetch('/api/doctors')
      .then(r => (r.ok ? r.json() : null))
      .then(data => {
        if (data?.doctors && data.doctors.length > 0) {
          setDoctors(data.doctors);
        }
      })
      .catch(() => {});
  }, []);

  const openDoctorBooking = (doctorId: string) => {
    window.dispatchEvent(new CustomEvent('open-booking', { detail: { doctorId } }));
  };

  return (
    <section id="doctors" className="py-20 bg-mint dark:bg-slate-900/60" aria-label="Our Doctors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <SectionHeading titleKey="ourDoctors" subtitleKey="ourDoctorsSubtitle" />

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-8 max-w-5xl mx-auto items-stretch">
          {doctors.map((doc, i) => (
            <ScrollReveal key={doc.name} delay={i * 0.1} className="h-full">
              <GlassCard
                highlight={doc.isLead}
                className={`text-center flex flex-col h-full relative ${
                  doc.isLead ? 'border-primary dark:border-teal-500 shadow-md ring-2 ring-primary/10' : ''
                }`}
              >
                {/* Lead Consultant Tag */}
                {doc.isLead && (
                  <div className="mb-3">
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-bold text-white bg-primary rounded-full shadow-xs">
                      <CheckCircle2 size={13} />
                      {t('leadConsultant')}
                    </span>
                  </div>
                )}

                {/* Professional Doctor Photo / Placeholder */}
                <div
                  className={`mx-auto w-24 h-24 rounded-full flex items-center justify-center mb-4 border-2 overflow-hidden transition-transform duration-200 group-hover:scale-105 ${
                    doc.isLead
                      ? 'bg-teal-50 dark:bg-teal-950/60 border-primary text-primary dark:text-teal-300'
                      : 'bg-slate-100 dark:bg-slate-800 border-subtle dark:border-slate-700 text-slate-500'
                  }`}
                  aria-hidden={!doc.photo_url}
                >
                  {doc.photo_url ? (
                    <img src={doc.photo_url} alt={doc.name} className="w-full h-full object-cover" />
                  ) : (
                    <User size={42} />
                  )}
                </div>

                {/* Name */}
                <h3 className="font-heading text-xl font-bold text-slate-dark dark:text-slate-50">
                  {language === 'ml' ? doc.nameML : doc.name}
                </h3>

                {/* Qualifications */}
                <div className="mt-2 flex items-center justify-center gap-1 text-xs sm:text-sm font-semibold text-primary dark:text-teal-400">
                  <GraduationCap size={15} />
                  <span>{doc.qualifications}</span>
                </div>

                {/* Experience role */}
                <p className="mt-1 text-xs text-slate-muted dark:text-slate-400">
                  {doc.experience}
                </p>

                {/* Action CTA */}
                <div className="mt-6 pt-5 border-t border-subtle dark:border-slate-700/60 mt-auto">
                  <Button
                    variant={doc.isLead ? 'accent' : 'outline'}
                    size="sm"
                    onClick={() => openDoctorBooking(doc.id)}
                    className="w-full font-semibold cursor-pointer"
                    aria-label={`Book token consultation with ${doc.name}`}
                  >
                    <Ticket size={14} />
                    <span>{t('bookToken')}</span>
                  </Button>
                </div>
              </GlassCard>
            </ScrollReveal>
          ))}
        </div>
      </div>
    </section>
  );
}
