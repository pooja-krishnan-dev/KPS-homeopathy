import type { Metadata } from 'next';
import './globals.css';
import { LanguageProvider } from '@/components/providers/LanguageProvider';
import { ThemeProvider } from '@/components/providers/ThemeProvider';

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
    <html
      lang="en"
      className="scroll-smooth"
      suppressHydrationWarning
    >
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Noto+Sans+Malayalam:wght@400;500;600;700&family=Playfair+Display:ital,wght@0,500;0,600;0,700;1,400&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap"
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: jsonLdString }}
        />
      </head>
      <body className="font-body bg-white text-slate-dark dark:bg-slate-900 dark:text-slate-50 antialiased">
        <ThemeProvider>
          <LanguageProvider>
            {children}
          </LanguageProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
