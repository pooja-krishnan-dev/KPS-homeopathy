'use client';

import { useState } from 'react';
import { useLanguage } from '@/components/providers/LanguageProvider';
import ScrollReveal from '@/components/ui/ScrollReveal';
import SectionHeading from '@/components/ui/SectionHeading';
import GlassCard from '@/components/ui/GlassCard';
import Button from '@/components/ui/Button';
import { AlertTriangle, CheckCircle } from 'lucide-react';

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
        return { ...prev, symptoms: current.replace(chip, '').replace(/,\s*,/g, ',').replace(/^,\s*|,\s*$/g, '').trim() };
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
      <section id="symptom-checker" className="py-20 bg-cream dark:bg-charcoal">
        <div className="max-w-2xl mx-auto px-4">
          <GlassCard className="text-center py-12">
            <CheckCircle size={56} className="mx-auto text-sage mb-4" />
            <h3 className="font-heading text-2xl font-semibold text-charcoal dark:text-cream mb-3">
              Submitted Successfully!
            </h3>
            <p className="text-charcoal/70 dark:text-cream/70">{t('successMessage')}</p>
            <Button className="mt-6" onClick={() => setSubmitted(false)}>Submit Another</Button>
          </GlassCard>
        </div>
      </section>
    );
  }

  return (
    <section id="symptom-checker" className="py-20 bg-cream dark:bg-charcoal" aria-label="Symptom Checker">
      <div className="max-w-3xl mx-auto px-4 sm:px-6">
        <SectionHeading titleKey="symptomTitle" subtitleKey="symptomSubtitle" />

        {/* Emergency disclaimer */}
        <ScrollReveal>
          <div className="mb-6 flex items-start gap-3 p-4 rounded-xl bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800">
            <AlertTriangle size={20} className="text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            <p className="text-sm text-amber-800 dark:text-amber-300">{t('notEmergency')}</p>
          </div>
        </ScrollReveal>

        <ScrollReveal>
          <GlassCard>
            <form onSubmit={handleSubmit} noValidate className="space-y-6">
              {/* Name + Age row */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="sm:col-span-2">
                  <label htmlFor="name" className="block text-sm font-medium text-charcoal/80 dark:text-cream/80 mb-1.5">
                    {t('fieldName')} *
                  </label>
                  <input
                    id="name"
                    type="text"
                    value={form.name}
                    onChange={e => setForm(p => ({ ...p, name: e.target.value }))}
                    className="w-full px-4 py-2.5 rounded-xl border border-sage/20 bg-white/50 dark:bg-charcoal/50 text-charcoal dark:text-cream placeholder-charcoal/30 dark:placeholder-cream/30 focus:outline-none focus:border-sage/60 focus:ring-2 focus:ring-sage/15 transition"
                    placeholder="Your full name"
                    aria-required="true"
                    aria-describedby={errors.name ? 'name-err' : undefined}
                  />
                  {errors.name && <p id="name-err" className="mt-1 text-xs text-red-500">{errors.name}</p>}
                </div>
                <div>
                  <label htmlFor="age" className="block text-sm font-medium text-charcoal/80 dark:text-cream/80 mb-1.5">
                    {t('fieldAge')} *
                  </label>
                  <input
                    id="age"
                    type="number"
                    min="1"
                    max="120"
                    value={form.age}
                    onChange={e => setForm(p => ({ ...p, age: e.target.value }))}
                    className="w-full px-4 py-2.5 rounded-xl border border-sage/20 bg-white/50 dark:bg-charcoal/50 text-charcoal dark:text-cream placeholder-charcoal/30 focus:outline-none focus:border-sage/60 focus:ring-2 focus:ring-sage/15 transition"
                    placeholder="Age"
                    aria-required="true"
                  />
                  {errors.age && <p className="mt-1 text-xs text-red-500">{errors.age}</p>}
                </div>
              </div>

              {/* Phone */}
              <div>
                <label htmlFor="phone" className="block text-sm font-medium text-charcoal/80 dark:text-cream/80 mb-1.5">
                  {t('fieldPhone')} *
                </label>
                <input
                  id="phone"
                  type="tel"
                  value={form.phone}
                  onChange={e => setForm(p => ({ ...p, phone: e.target.value }))}
                  className="w-full px-4 py-2.5 rounded-xl border border-sage/20 bg-white/50 dark:bg-charcoal/50 text-charcoal dark:text-cream placeholder-charcoal/30 focus:outline-none focus:border-sage/60 focus:ring-2 focus:ring-sage/15 transition"
                  placeholder="+91 9xxxxxxxx"
                  aria-required="true"
                />
                {errors.phone && <p className="mt-1 text-xs text-red-500">{errors.phone}</p>}
              </div>

              {/* Condition */}
              <div>
                <label htmlFor="condition" className="block text-sm font-medium text-charcoal/80 dark:text-cream/80 mb-1.5">
                  {t('fieldCondition')} *
                </label>
                <input
                  id="condition"
                  type="text"
                  value={form.condition}
                  onChange={e => setForm(p => ({ ...p, condition: e.target.value }))}
                  className="w-full px-4 py-2.5 rounded-xl border border-sage/20 bg-white/50 dark:bg-charcoal/50 text-charcoal dark:text-cream placeholder-charcoal/30 focus:outline-none focus:border-sage/60 focus:ring-2 focus:ring-sage/15 transition"
                  placeholder="e.g. Eczema, Migraine, Arthritis…"
                  aria-required="true"
                />
                {errors.condition && <p className="mt-1 text-xs text-red-500">{errors.condition}</p>}
              </div>

              {/* Symptoms */}
              <div>
                <label htmlFor="symptoms" className="block text-sm font-medium text-charcoal/80 dark:text-cream/80 mb-1.5">
                  {t('fieldSymptoms')} *
                </label>
                {/* Chips */}
                <div className="flex flex-wrap gap-2 mb-3" role="group" aria-label="Quick symptom suggestions">
                  {symptomChips.map(chip => (
                    <button
                      key={chip}
                      type="button"
                      onClick={() => toggleChip(chip)}
                      className={`px-3 py-1 text-xs rounded-full border transition cursor-pointer ${
                        form.symptoms.includes(chip)
                          ? 'bg-sage text-white border-sage'
                          : 'bg-white/60 dark:bg-charcoal/60 text-charcoal/70 dark:text-cream/70 border-sage/20 hover:border-sage/50'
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
                  className="w-full px-4 py-2.5 rounded-xl border border-sage/20 bg-white/50 dark:bg-charcoal/50 text-charcoal dark:text-cream placeholder-charcoal/30 focus:outline-none focus:border-sage/60 focus:ring-2 focus:ring-sage/15 transition resize-none"
                  placeholder="Describe your symptoms in detail…"
                  aria-required="true"
                />
                {errors.symptoms && <p className="mt-1 text-xs text-red-500">{errors.symptoms}</p>}
              </div>

              {/* Duration + Doctor + Time */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label htmlFor="duration" className="block text-sm font-medium text-charcoal/80 dark:text-cream/80 mb-1.5">
                    {t('fieldDuration')} *
                  </label>
                  <select
                    id="duration"
                    value={form.duration}
                    onChange={e => setForm(p => ({ ...p, duration: e.target.value }))}
                    className="w-full px-4 py-2.5 rounded-xl border border-sage/20 bg-white/50 dark:bg-charcoal/50 text-charcoal dark:text-cream focus:outline-none focus:border-sage/60 focus:ring-2 focus:ring-sage/15 transition"
                    aria-required="true"
                  >
                    <option value="">Select…</option>
                    {durationOptions.map(opt => (
                      <option key={opt.value} value={opt.value}>{t(opt.labelKey)}</option>
                    ))}
                  </select>
                  {errors.duration && <p className="mt-1 text-xs text-red-500">{errors.duration}</p>}
                </div>
                <div>
                  <label htmlFor="preferred_doctor" className="block text-sm font-medium text-charcoal/80 dark:text-cream/80 mb-1.5">
                    {t('fieldDoctor')}
                  </label>
                  <select
                    id="preferred_doctor"
                    value={form.preferred_doctor}
                    onChange={e => setForm(p => ({ ...p, preferred_doctor: e.target.value }))}
                    className="w-full px-4 py-2.5 rounded-xl border border-sage/20 bg-white/50 dark:bg-charcoal/50 text-charcoal dark:text-cream focus:outline-none focus:border-sage/60 focus:ring-2 focus:ring-sage/15 transition"
                  >
                    <option value="">Any Doctor</option>
                    {doctors.map(d => <option key={d} value={d}>{d}</option>)}
                  </select>
                </div>
                <div>
                  <label htmlFor="preferred_time" className="block text-sm font-medium text-charcoal/80 dark:text-cream/80 mb-1.5">
                    {t('fieldTime')}
                  </label>
                  <select
                    id="preferred_time"
                    value={form.preferred_time}
                    onChange={e => setForm(p => ({ ...p, preferred_time: e.target.value }))}
                    className="w-full px-4 py-2.5 rounded-xl border border-sage/20 bg-white/50 dark:bg-charcoal/50 text-charcoal dark:text-cream focus:outline-none focus:border-sage/60 focus:ring-2 focus:ring-sage/15 transition"
                  >
                    <option value="">Any Time</option>
                    {visitTimes.map(t => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
              </div>

              {/* Consent */}
              <div className="flex items-start gap-3">
                <input
                  id="consent"
                  type="checkbox"
                  checked={form.consent}
                  onChange={e => setForm(p => ({ ...p, consent: e.target.checked }))}
                  className="mt-0.5 w-4 h-4 accent-sage cursor-pointer"
                  aria-required="true"
                />
                <label htmlFor="consent" className="text-sm text-charcoal/70 dark:text-cream/70 cursor-pointer">
                  {t('fieldConsent')}
                </label>
              </div>
              {errors.consent && <p className="mt-1 text-xs text-red-500">{errors.consent}</p>}

              {/* Submit */}
              <Button
                type="submit"
                variant="primary"
                size="lg"
                className="w-full"
                disabled={submitting}
              >
                {submitting ? 'Submitting…' : t('submitBtn')}
              </Button>
            </form>
          </GlassCard>
        </ScrollReveal>
      </div>
    </section>
  );
}
