import { useEffect, useState } from 'react';

interface NavbarProps {
  onJumpToCinemaProgress: (progress: number) => void;
  onJumpToSection: (sectionId: string) => void;
}

export function Navbar({ onJumpToCinemaProgress, onJumpToSection }: NavbarProps) {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 80);
    };
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <header
      aria-hidden={!scrolled}
      className={`fixed top-0 left-0 right-0 z-50 border-b border-white/10 bg-[#07080A]/90 transition-all duration-300 ease-out will-change-transform ${
        scrolled
          ? 'translate-y-0 opacity-100 pointer-events-auto'
          : '-translate-y-full opacity-0 pointer-events-none'
      }`}
    >
      <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-8 px-6 py-4 md:px-10">
        {/* Zone 1: Single text wordmark */}
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            onJumpToCinemaProgress(0);
          }}
          className="font-display text-2xl font-semibold tracking-[0.18em] text-[#F8F5EE] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D99B52]"
        >
          VALEN
        </a>

        {/* Zone 2: 4 concise single-line nav links */}
        <nav
          aria-label="Основная навигация"
          className="hidden md:flex items-center gap-8 text-sm font-medium text-[#E7E4DC]/85"
        >
          <button
            type="button"
            onClick={() => onJumpToCinemaProgress(0.0)}
            className="hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer py-1 border-b border-transparent hover:border-[#D99B52] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D99B52]"
          >
            Горизонт
          </button>
          <button
            type="button"
            onClick={() => onJumpToCinemaProgress(0.95)}
            className="hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer py-1 border-b border-transparent hover:border-[#D99B52] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D99B52]"
          >
            Салон
          </button>
          <button
            type="button"
            onClick={() => onJumpToSection('engineering')}
            className="hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer py-1 border-b border-transparent hover:border-[#D99B52] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D99B52]"
          >
            Инженерия
          </button>
          <button
            type="button"
            onClick={() => onJumpToSection('configurator')}
            className="hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer py-1 border-b border-transparent hover:border-[#D99B52] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D99B52]"
          >
            Конфигуратор
          </button>
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={() => onJumpToSection('booking')}
            className="rounded-md bg-[#D99B52] px-5 py-2.5 text-xs font-semibold tracking-wide text-[#0A0B0E] transition-colors duration-200 hover:bg-[#E5AA63] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            Записаться на показ
          </button>
        </div>
      </div>
    </header>
  );
}
