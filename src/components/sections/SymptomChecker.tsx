'use client';

import { useState } from 'react';
import { useLanguage } from '@/components/providers/LanguageProvider';
import ScrollReveal from '@/components/ui/ScrollReveal';
import SectionHeading from '@/components/ui/SectionHeading';
import GlassCard from '@/components/ui/GlassCard';
import Button from '@/components/ui/Button';
import { AlertTriangle, CheckCircle2, ShieldCheck, Stethoscope } from 'lucide-react';

const symptomChips = [
  'Fever', 'Cough', 'Skin Rash', 'Joint Pain',
  'Headache', 'Acidity', 'Fatigue', 'Hair Loss',
  'Allergy', 'Asthma', 'Anxiety', 'Back Pain',
];

const durationOptions = [
  { value: 'less1w', labelKey: 'durationLess1' as const },
  { value: '1to4w', labelKey: 'duration1to4' as const },
  { value: '1to6m', labelKey: 'duration1to6m' as const },
  { value: '6to12m', labelKey: 'duration6to12m' as const },
  { value: 'over1y', labelKey: 'durationOver1y' as const },
];

const doctors = [
  'Dr. Vivek Sudhakaran',
  'Dr. Sandiptha Rag P',
  'Dr. Goutham P',
];

const visitTimes = [
  '9:30 AM – 1:30 PM',
  '3:30 PM – 7:30 PM',
];

interface FormData {
  name: string;
  age: string;
  phone: string;
  condition: string;
  symptoms: string;
  duration: string;
  preferred_doctor: string;
  preferred_time: string;
  consent: boolean;
}

interface FormErrors {
  [key: string]: string;
}

export default function SymptomChecker() {
  const { t } = useLanguage();
  const [form, setForm] = useState<FormData>({
    name: '', age: '', phone: '', condition: '',
    symptoms: '', duration: '', preferred_doctor: '',
    preferred_time: '', consent: false,
  });
  const [errors, setErrors] = useState<FormErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const toggleChip = (chip: string) => {
    setForm(prev => {
      const current = prev.symptoms;
      if (current.includes(chip)) {
        return {
          ...prev,
          symptoms: current
            .replace(chip, '')
            .replace(/,\s*,/g, ',')
            .replace(/^,\s*|,\s*$/g, '')
            .trim(),
        };
      }
      return { ...prev, symptoms: current ? `${current}, ${chip}` : chip };
    });
  };

  const validate = (): boolean => {
    const newErrors: FormErrors = {};
    if (!form.name.trim()) newErrors.name = t('required');
    if (!form.age || isNaN(Number(form.age)) || Number(form.age) < 1 || Number(form.age) > 120)
      newErrors.age = t('required');
    if (!form.phone.trim() || !/^[\d\s\-+()]{7,15}$/.test(form.phone))
      newErrors.phone = t('invalidPhone');
    if (!form.condition.trim()) newErrors.condition = t('required');
    if (!form.symptoms.trim()) newErrors.symptoms = t('required');
    if (!form.duration) newErrors.duration = t('required');
    if (!form.consent) newErrors.consent = t('required');
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    setSubmitting(true);
    try {
      const res = await fetch('/api/symptoms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, age: Number(form.age) }),
      });
      if (res.ok) setSubmitted(true);
    } catch {
      // silent
    } finally {
      setSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <section id="symptom-checker" className="py-20 bg-white dark:bg-slate-900">
        <div className="max-w-2xl mx-auto px-4">
          <GlassCard className="text-center py-12 border-teal-200 dark:border-teal-800">
            <CheckCircle2 size={56} className="mx-auto text-primary dark:text-teal-400 mb-4" />
            <h3 className="font-heading text-2xl font-bold text-slate-dark dark:text-slate-50 mb-3">
              Submitted Successfully!
            </h3>
            <p className="text-slate-muted dark:text-slate-300 max-w-md mx-auto">{t('successMessage')}</p>
            <Button
              variant="accent"
              className="mt-6"
              onClick={() => setSubmitted(false)}
            >
              Submit Another
            </Button>
          </GlassCard>
        </div>
      </section>
    );
  }

  return (
    <section id="symptom-checker" className="py-20 bg-white dark:bg-slate-900" aria-label="Symptom Checker">
      <div className="max-w-3xl mx-auto px-4 sm:px-6">
        <SectionHeading titleKey="symptomTitle" subtitleKey="symptomSubtitle" />

        {/* Emergency disclaimer banner */}
        <ScrollReveal>
          <div className="mb-6 flex items-start gap-3 p-4 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60">
            <AlertTriangle size={20} className="text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            <p className="text-xs sm:text-sm text-amber-900 dark:text-amber-200 leading-relaxed font-medium">
              {t('notEmergency')}
            </p>
          </div>
        </ScrollReveal>

        <ScrollReveal>
          <GlassCard className="shadow-md border-subtle dark:border-slate-700">
            <form onSubmit={handleSubmit} noValidate className="space-y-6">
              {/* Name + Age row */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="sm:col-span-2">
                  <label htmlFor="name" className="block text-xs sm:text-sm font-semibold text-slate-dark dark:text-slate-200 mb-1.5">
                    {t('fieldName')} *
                  </label>
                  <input
                    id="name"
                    type="text"
                    value={form.name}
                    onChange={e => setForm(p => ({ ...p, name: e.target.value }))}
                    className="w-full px-4 py-2.5 rounded-xl border border-subtle dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-dark dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition text-sm"
                    placeholder="Your full name"
                    aria-required="true"
                    aria-describedby={errors.name ? 'name-err' : undefined}
                  />
                  {errors.name && <p id="name-err" className="mt-1 text-xs text-rose-500">{errors.name}</p>}
                </div>
                <div>
                  <label htmlFor="age" className="block text-xs sm:text-sm font-semibold text-slate-dark dark:text-slate-200 mb-1.5">
                    {t('fieldAge')} *
                  </label>
                  <input
                    id="age"
                    type="number"
                    min="1"
                    max="120"
                    value={form.age}
                    onChange={e => setForm(p => ({ ...p, age: e.target.value }))}
                    className="w-full px-4 py-2.5 rounded-xl border border-subtle dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-dark dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition text-sm"
                    placeholder="Age"
                    aria-required="true"
                  />
                  {errors.age && <p className="mt-1 text-xs text-rose-500">{errors.age}</p>}
                </div>
              </div>

              {/* Phone */}
              <div>
                <label htmlFor="phone" className="block text-xs sm:text-sm font-semibold text-slate-dark dark:text-slate-200 mb-1.5">
                  {t('fieldPhone')} *
                </label>
                <input
                  id="phone"
                  type="tel"
                  value={form.phone}
                  onChange={e => setForm(p => ({ ...p, phone: e.target.value }))}
                  className="w-full px-4 py-2.5 rounded-xl border border-subtle dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-dark dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition text-sm"
                  placeholder="+91 9xxxxxxxx"
                  aria-required="true"
                />
                {errors.phone && <p className="mt-1 text-xs text-rose-500">{errors.phone}</p>}
              </div>

              {/* Condition */}
              <div>
                <label htmlFor="condition" className="block text-xs sm:text-sm font-semibold text-slate-dark dark:text-slate-200 mb-1.5">
                  {t('fieldCondition')} *
                </label>
                <input
                  id="condition"
                  type="text"
                  value={form.condition}
                  onChange={e => setForm(p => ({ ...p, condition: e.target.value }))}
                  className="w-full px-4 py-2.5 rounded-xl border border-subtle dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-dark dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition text-sm"
                  placeholder="e.g. Skin allergy, Migraine, Joint discomfort…"
                  aria-required="true"
                />
                {errors.condition && <p className="mt-1 text-xs text-rose-500">{errors.condition}</p>}
              </div>

              {/* Symptoms */}
              <div>
                <label htmlFor="symptoms" className="block text-xs sm:text-sm font-semibold text-slate-dark dark:text-slate-200 mb-1.5">
                  {t('fieldSymptoms')} *
                </label>
                {/* Tappable chips */}
                <div className="flex flex-wrap gap-2 mb-3" role="group" aria-label="Quick symptom suggestions">
                  {symptomChips.map(chip => (
                    <button
                      key={chip}
                      type="button"
                      onClick={() => toggleChip(chip)}
                      className={`px-3 py-1 text-xs font-medium rounded-full border transition-all cursor-pointer ${
                        form.symptoms.includes(chip)
                          ? 'bg-primary text-white border-primary shadow-2xs'
                          : 'bg-slate-50 dark:bg-slate-800 text-slate-dark dark:text-slate-300 border-subtle dark:border-slate-700 hover:border-primary'
                      }`}
                    >
                      {chip}
                    </button>
                  ))}
                </div>
                <textarea
                  id="symptoms"
                  rows={4}
                  value={form.symptoms}
                  onChange={e => setForm(p => ({ ...p, symptoms: e.target.value }))}
                  className="w-full px-4 py-2.5 rounded-xl border border-subtle dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-dark dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition text-sm resize-none"
                  placeholder="Describe your health symptoms in detail…"
                  aria-required="true"
                />
                {errors.symptoms && <p className="mt-1 text-xs text-rose-500">{errors.symptoms}</p>}
              </div>

              {/* Duration + Doctor + Time */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label htmlFor="duration" className="block text-xs sm:text-sm font-semibold text-slate-dark dark:text-slate-200 mb-1.5">
                    {t('fieldDuration')} *
                  </label>
                  <select
                    id="duration"
                    value={form.duration}
                    onChange={e => setForm(p => ({ ...p, duration: e.target.value }))}
                    className="w-full px-3 py-2.5 rounded-xl border border-subtle dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-dark dark:text-slate-100 focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition text-sm"
                    aria-required="true"
                  >
                    <option value="">Select…</option>
                    {durationOptions.map(opt => (
                      <option key={opt.value} value={opt.value}>{t(opt.labelKey)}</option>
                    ))}
                  </select>
                  {errors.duration && <p className="mt-1 text-xs text-rose-500">{errors.duration}</p>}
                </div>
                <div>
                  <label htmlFor="preferred_doctor" className="block text-xs sm:text-sm font-semibold text-slate-dark dark:text-slate-200 mb-1.5">
                    {t('fieldDoctor')}
                  </label>
                  <select
                    id="preferred_doctor"
                    value={form.preferred_doctor}
                    onChange={e => setForm(p => ({ ...p, preferred_doctor: e.target.value }))}
                    className="w-full px-3 py-2.5 rounded-xl border border-subtle dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-dark dark:text-slate-100 focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition text-sm"
                  >
                    <option value="">Any Doctor</option>
                    {doctors.map(d => <option key={d} value={d}>{d}</option>)}
                  </select>
                </div>
                <div>
                  <label htmlFor="preferred_time" className="block text-xs sm:text-sm font-semibold text-slate-dark dark:text-slate-200 mb-1.5">
                    {t('fieldTime')}
                  </label>
                  <select
                    id="preferred_time"
                    value={form.preferred_time}
                    onChange={e => setForm(p => ({ ...p, preferred_time: e.target.value }))}
                    className="w-full px-3 py-2.5 rounded-xl border border-subtle dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-dark dark:text-slate-100 focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition text-sm"
                  >
                    <option value="">Any Time</option>
                    {visitTimes.map(t => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
              </div>

              {/* Consent checkbox */}
              <div className="flex items-start gap-3 pt-1">
                <input
                  id="consent"
                  type="checkbox"
                  checked={form.consent}
                  onChange={e => setForm(p => ({ ...p, consent: e.target.checked }))}
                  className="mt-1 w-4 h-4 rounded text-primary focus:ring-primary cursor-pointer"
                  aria-required="true"
                />
                <label htmlFor="consent" className="text-xs sm:text-sm text-slate-muted dark:text-slate-300 cursor-pointer leading-normal">
                  {t('fieldConsent')}
                </label>
              </div>
              {errors.consent && <p className="text-xs text-rose-500">{errors.consent}</p>}

              {/* Submit CTA */}
              <Button
                type="submit"
                variant="accent"
                size="lg"
                className="w-full font-bold shadow-sm"
                disabled={submitting}
              >
                <Stethoscope size={18} />
                <span>{submitting ? 'Submitting…' : t('submitBtn')}</span>
              </Button>
            </form>
          </GlassCard>
        </ScrollReveal>
      </div>
    </section>
  );
}
