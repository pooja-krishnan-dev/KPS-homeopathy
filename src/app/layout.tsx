import type { Metadata } from 'next';
import { Fraunces, DM_Sans } from 'next/font/google';
import './globals.css';
import { LanguageProvider } from '@/components/providers/LanguageProvider';
import { ThemeProvider } from '@/components/providers/ThemeProvider';

// Serif heading font
const fraunces = Fraunces({
  subsets: ['latin'],
  variable: '--font-heading',
  display: 'swap',
});

// Clean body font
const dmSans = DM_Sans({
  subsets: ['latin'],
  variable: '--font-body',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Multi Speciality Homeopathic Clinic | Kanhangad, Kerala',
  description:
    'Expert homeopathic consultations in Kanhangad, Kerala. Dr. Vivek Sudhakaran (BHMS, MD, MF London) and team. Gentle, holistic healing. Call 0467 2201129 for token booking.',
  keywords: 'homeopathic clinic, Kanhangad, Kerala, homeopathy, Dr. Vivek Sudhakaran, BHMS, holistic healing, natural medicine',
  openGraph: {
    title: 'Multi Speciality Homeopathic Clinic | Kanhangad, Kerala',
    description: 'Expert homeopathic consultations in Kanhangad, Kerala. Gentle, holistic healing rooted in nature.',
    type: 'website',
    locale: 'en_IN',
  },
};

// JSON-LD schema for Local Business / Medical Clinic
const jsonLdString = JSON.stringify({
  '@context': 'https://schema.org',
  '@type': ['LocalBusiness', 'MedicalClinic'],
  name: 'Multi Speciality Homeopathic Clinic',
  description: 'Expert homeopathic consultations in Kanhangad, Kerala',
  url: 'https://kpshomeopathy.com',
  telephone: '+914672201129',
  email: 'drviveknambiar@gmail.com',
  address: {
    '@type': 'PostalAddress',
    streetAddress: 'Ground Floor, Fort Vihar Tourist Home, Puthiyatta',
    addressLocality: 'Kanhangad',
    addressRegion: 'Kerala',
    addressCountry: 'IN',
  },
  openingHoursSpecification: [
    { '@type': 'OpeningHoursSpecification', dayOfWeek: ['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'], opens: '09:30', closes: '13:30' },
    { '@type': 'OpeningHoursSpecification', dayOfWeek: ['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'], opens: '15:30', closes: '19:30' },
  ],
  medicalSpecialty: 'Homeopathic Medicine',
});

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${fraunces.variable} ${dmSans.variable} scroll-smooth`} suppressHydrationWarning>
      <head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: jsonLdString }}
        />
      </head>
      <body className="font-body bg-cream text-charcoal dark:bg-charcoal dark:text-cream antialiased">
        <ThemeProvider>
          <LanguageProvider>
            {children}
          </LanguageProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
