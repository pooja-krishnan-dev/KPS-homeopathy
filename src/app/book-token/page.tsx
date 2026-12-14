import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import MobileBottomBar from '@/components/layout/MobileBottomBar';
import BookingFlow from '@/components/tokens/BookingFlow';

export const metadata = {
  title: 'Book a Digital Token | Multi Speciality Homeopathic Clinic',
  description: 'Book your consultation token online for Dr. Vivek Sudhakaran and team in Kanhangad, Kerala. Real-time slot availability, instant token confirmation.',
};

export default function BookTokenPage() {
  return (
    <>
      <Navbar />
      <main className="min-h-screen bg-mint dark:bg-slate-950 py-12 sm:py-16 px-4">
        <div className="max-w-2xl mx-auto mb-6 text-center">
          <h1 className="font-heading text-3xl sm:text-4xl font-extrabold text-slate-dark dark:text-slate-50 tracking-tight">
            Book Your Consultation Token
          </h1>
          <p className="mt-2 text-sm text-slate-muted dark:text-slate-400">
            Multi Speciality Homeopathic Clinic · Puthiyatta, Kanhangad
          </p>
        </div>

        <BookingFlow />
      </main>
      <Footer />
      <MobileBottomBar />
    </>
  );
}
