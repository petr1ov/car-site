import { useEffect, useRef, useState } from 'react';

interface FooterProps {
  onJumpToCinemaProgress: (progress: number) => void;
  onJumpToSection: (sectionId: string) => void;
}

export function Footer({ onJumpToCinemaProgress, onJumpToSection }: FooterProps) {
  const footerRef = useRef<HTMLElement | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = footerRef.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setVisible(true);
        }
      },
      { threshold: 0.15 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <footer
      ref={footerRef}
      className={`border-t border-white/8 bg-[#050608] py-12 transition-all duration-700 ease-out ${
        visible ? 'translate-y-0 opacity-100' : 'translate-y-6 opacity-0'
      }`}
    >
      <div className="mx-auto flex max-w-[1280px] flex-col gap-8 px-6 md:flex-row md:items-center md:justify-between md:px-10">
        <div>
          <span className="font-display text-xl font-semibold tracking-[0.18em] text-[#F8F5EE]">
            VALEN
          </span>
          <p className="mt-2 text-xs text-[#7E7A72]">
            Ателье спортивных автомобилей VALEN Automobili · Серия GT
          </p>
        </div>

        <nav
          aria-label="Навигация в подвале"
          className="flex flex-wrap items-center gap-6 text-xs text-[#A8A49B]"
        >
          <button
            type="button"
            onClick={() => onJumpToCinemaProgress(0)}
            className="hover:text-white transition-colors cursor-pointer"
          >
            Горизонт
          </button>
          <button
            type="button"
            onClick={() => onJumpToCinemaProgress(0.95)}
            className="hover:text-white transition-colors cursor-pointer"
          >
            Салон
          </button>
          <button
            type="button"
            onClick={() => onJumpToSection('engineering')}
            className="hover:text-white transition-colors cursor-pointer"
          >
            Инженерия
          </button>
          <button
            type="button"
            onClick={() => onJumpToSection('configurator')}
            className="hover:text-white transition-colors cursor-pointer"
          >
            Конфигуратор
          </button>
          <button
            type="button"
            onClick={() => onJumpToSection('booking')}
            className="hover:text-white transition-colors cursor-pointer"
          >
            Закрытый показ
          </button>
        </nav>

        <p className="text-xs text-[#6E6A63] tabular-nums">
          © 2026 VALEN Automobili
        </p>
      </div>
    </footer>
  );
}
