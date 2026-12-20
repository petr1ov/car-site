import { useCallback, useRef, useState } from 'react';
import { BookingSection } from './components/BookingSection';
import { ConfiguratorSection } from './components/ConfiguratorSection';
import { EngineeringSection } from './components/EngineeringSection';
import { Footer } from './components/Footer';
import { Navbar } from './components/Navbar';
import { ScrollCinema } from './components/ScrollCinema';
import { EXTERIOR_PAINTS, INTERIOR_TRIMS } from './data/carData';

const BASE_PRICE_RUB = 42500000;

export default function App() {
  const cinemaRef = useRef<HTMLElement | null>(null);
  const [selectedPaint, setSelectedPaint] = useState(EXTERIOR_PAINTS[0]);
  const [selectedTrim, setSelectedTrim] = useState(INTERIOR_TRIMS[0]);

  const totalPrice = BASE_PRICE_RUB + selectedPaint.priceDelta + selectedTrim.priceDelta;

  const jumpToCinemaProgress = useCallback((progress: number) => {
    const el = cinemaRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const sectionTop = window.scrollY + rect.top;
    const maxScroll = Math.max(0, rect.height - window.innerHeight);
    const targetY = sectionTop + maxScroll * Math.min(1, Math.max(0, progress));
    window.scrollTo({ top: targetY, behavior: 'smooth' });
  }, []);

  const jumpToSection = useCallback((sectionId: string) => {
    const target = document.getElementById(sectionId);
    if (!target) return;
    target.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, []);

  return (
    <div className="min-h-screen bg-[#07080A] text-[#F3F1EC]">
      <Navbar
        onJumpToCinemaProgress={jumpToCinemaProgress}
        onJumpToSection={jumpToSection}
      />

      <main>
        <ScrollCinema
          sectionRef={cinemaRef}
          onJumpToProgress={jumpToCinemaProgress}
        />

        <EngineeringSection
          onExploreCabin={() => jumpToCinemaProgress(0.95)}
        />

        <ConfiguratorSection
          selectedPaint={selectedPaint}
          selectedTrim={selectedTrim}
          onSelectPaint={setSelectedPaint}
          onSelectTrim={setSelectedTrim}
          onProceedToBooking={() => jumpToSection('booking')}
        />

        <BookingSection
          selectedPaint={selectedPaint}
          selectedTrim={selectedTrim}
          totalPrice={totalPrice}
        />
      </main>

      <Footer
        onJumpToCinemaProgress={jumpToCinemaProgress}
        onJumpToSection={jumpToSection}
      />
    </div>
  );
}
