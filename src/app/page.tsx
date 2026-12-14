import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import MobileBottomBar from '@/components/layout/MobileBottomBar';
import Hero from '@/components/sections/Hero';
import Doctors from '@/components/sections/Doctors';
import Conditions from '@/components/sections/Conditions';
import HowItWorks from '@/components/sections/HowItWorks';
import SymptomChecker from '@/components/sections/SymptomChecker';
import TimingsLocation from '@/components/sections/TimingsLocation';
import ChatWidget from '@/components/sections/ChatWidget';
import BookingModal from '@/components/tokens/BookingModal';

export default function Home() {
  return (
    <>
      <Navbar />
      <main>
        <Hero />
        <Doctors />
        <Conditions />
        <HowItWorks />
        <SymptomChecker />
        <TimingsLocation />
      </main>
      <Footer />
      <MobileBottomBar />
      <ChatWidget />
      <BookingModal />
    </>
  );
}
