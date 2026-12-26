import { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import {
  CABIN_AMBIENT_MODES,
  CABIN_HOTSPOTS,
  CAR_ASSETS,
  SCROLL_CHAPTERS,
  type AmbientMode,
  type CabinHotspot,
} from '../data/carData';
import { extractHorizonForegroundMask } from '../utils/horizonMask';

interface ScrollCinemaProps {
  sectionRef: React.RefObject<HTMLElement | null>;
}

function clamp(v: number, min = 0, max = 1): number {
  return Math.min(max, Math.max(min, v));
}

function remap(v: number, inMin: number, inMax: number): number {
  return clamp((v - inMin) / (inMax - inMin), 0, 1);
}

function smoothstep(t: number): number {
  const c = clamp(t);
  return c * c * (3 - 2 * c);
}

function easeInOutCubic(t: number): number {
  const c = clamp(t);
  return c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2;
}

export function ScrollCinema({ sectionRef }: ScrollCinemaProps) {
  const [horizonMaskUrl, setHorizonMaskUrl] = useState<string | null>(null);
  const [activeChapterIdx, setActiveChapterIdx] = useState(0);
  const [isInCabin, setIsInCabin] = useState(false);
  const [selectedHotspot, setSelectedHotspot] = useState<CabinHotspot | null>(null);
  const [ambientMode, setAmbientMode] = useState<AmbientMode>(CABIN_AMBIENT_MODES[0]);

  // Direct DOM refs for 60fps compositor-only scroll scrubbing without React re-render jank
  const mobileDayBackdropRef = useRef<HTMLDivElement | null>(null);
  const mobileNightBackdropRef = useRef<HTMLDivElement | null>(null);
  const mobileLowerMaskRef = useRef<HTMLDivElement | null>(null);
  const heroDayBgRef = useRef<HTMLImageElement | null>(null);
  const heroDayFgRef = useRef<HTMLImageElement | null>(null);
  const headlineWrapRef = useRef<HTMLDivElement | null>(null);
  const heroTaglineRef = useRef<HTMLDivElement | null>(null);
  const heroNightRef = useRef<HTMLImageElement | null>(null);
  const doorsOpenRef = useRef<HTMLImageElement | null>(null);
  const cabinEntryRef = useRef<HTMLImageElement | null>(null);
  const cabinCockpitWrapRef = useRef<HTMLDivElement | null>(null);
  const cabinOverlayRef = useRef<HTMLDivElement | null>(null);
  const chapterCardRef = useRef<HTMLDivElement | null>(null);

  const smoothProgressRef = useRef(0);
  const targetProgressRef = useRef(0);
  const pointerRef = useRef({ targetX: 0, targetY: 0, curX: 0, curY: 0 });
  const chapterIdxRef = useRef(0);
  const inCabinRef = useRef(false);

  // Extract pixel-accurate horizon + mountain + car silhouette mask once from the golden-hour hero image
  useEffect(() => {
    let cancelled = false;
    extractHorizonForegroundMask(CAR_ASSETS.heroDay)
      .then((result) => {
        if (!cancelled) {
          setHorizonMaskUrl(result.maskDataUrl);
        }
      })
      .catch(() => {
        // Fallback safely without blocking rendering
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Preload all cinema frames so crossfades and dolly-zooms into the cabin never flash
  useEffect(() => {
    Object.values(CAR_ASSETS).forEach((src) => {
      const img = new Image();
      img.src = src;
    });
  }, []);

  // Pointer parallax inside the driver cockpit
  useEffect(() => {
    const handlePointerMove = (e: PointerEvent) => {
      const nx = (e.clientX / window.innerWidth - 0.5) * 2;
      const ny = (e.clientY / window.innerHeight - 0.5) * 2;
      pointerRef.current.targetX = nx;
      pointerRef.current.targetY = ny;
    };
    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    return () => window.removeEventListener('pointermove', handlePointerMove);
  }, []);

  // Main requestAnimationFrame damped scroll choreography engine
  useEffect(() => {
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let rafId = 0;
    let lastTime = performance.now();

    const computeScrollTarget = () => {
      const el = sectionRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const maxScroll = Math.max(1, rect.height - window.innerHeight);
      targetProgressRef.current = clamp(-rect.top / maxScroll, 0, 1);
    };

    const applyFrame = (p: number, px: number, py: number) => {
      const isPortraitMobile = window.matchMedia(
        '(max-width: 767px) and (orientation: portrait)'
      ).matches;

      // ------------------------------------------------------------------
      // UNIFIED PIXEL-LOCKED EXTERIOR SCALE (0.00 -> 0.56):
      // Locks heroDay, heroNight, AND doorsOpen 1:1 in the exact same position!
      // ------------------------------------------------------------------
      const exteriorScale = 1.0 + smoothstep(remap(p, 0.0, 0.56)) * 0.07;
      const exteriorTransform = `scale(${exteriorScale.toFixed(4)})`;

      // ------------------------------------------------------------------
      // ACT 1 (0.00 -> 0.39): Golden Hour Day + Headline Sinking Behind Horizon
      // ------------------------------------------------------------------
      const dayFadeOut = smoothstep(remap(p, 0.22, 0.39));
      const dayOpacity = 1 - dayFadeOut;

      if (mobileDayBackdropRef.current) {
        mobileDayBackdropRef.current.style.opacity = dayOpacity.toFixed(4);
      }
      if (mobileLowerMaskRef.current) {
        mobileLowerMaskRef.current.style.opacity = dayOpacity.toFixed(4);
      }
      if (heroDayBgRef.current) {
        heroDayBgRef.current.style.opacity = dayOpacity.toFixed(4);
        heroDayBgRef.current.style.transform = exteriorTransform;
      }
      if (heroDayFgRef.current) {
        heroDayFgRef.current.style.opacity = dayOpacity.toFixed(4);
        heroDayFgRef.current.style.transform = exteriorTransform;
      }

      // Monumental display headline sits BETWEEN sky (z-10) and horizon/mountain mask (z-30).
      // As the user scrolls 0.00 -> 0.27, it physically sinks downward behind the mountain ridge & ocean horizon!
      if (headlineWrapRef.current) {
        const sinkT = easeInOutCubic(remap(p, 0.0, 0.27));
        const translateVh = sinkT * (isPortraitMobile ? 28 : 36);
        const titleScale = 1 - sinkT * 0.13;
        const titleOpacity = 1 - smoothstep(remap(p, 0.22, 0.29));
        headlineWrapRef.current.style.transform = `translate3d(0, ${translateVh.toFixed(2)}vh, 0) scale(${titleScale.toFixed(4)})`;
        headlineWrapRef.current.style.opacity = titleOpacity.toFixed(4);
      }

      // Inspiring opening tagline over the dark asphalt foreground: crisp on load, fades cleanly as scroll begins
      if (heroTaglineRef.current) {
        const taglineFade = smoothstep(remap(p, 0.01, 0.13));
        const taglineOpacity = 1 - taglineFade;
        const taglineY = taglineFade * 22;
        heroTaglineRef.current.style.opacity = taglineOpacity.toFixed(4);
        heroTaglineRef.current.style.transform = `translate3d(0, ${taglineY.toFixed(2)}px, 0)`;
      }

      // ------------------------------------------------------------------
      // ACT 2 (0.20 -> 0.56): Pixel-Locked Seamless Day -> Deep Indigo Night
      // Same exact car facing RIGHT; headlights & red taillight ignite in place.
      // ------------------------------------------------------------------
      const nightSceneIn = smoothstep(remap(p, 0.20, 0.39));
      const nightSceneOut = smoothstep(remap(p, 0.70, 0.78));
      if (mobileNightBackdropRef.current) {
        mobileNightBackdropRef.current.style.opacity = (
          nightSceneIn *
          (1 - nightSceneOut)
        ).toFixed(4);
      }

      if (heroNightRef.current) {
        const nightOut = smoothstep(remap(p, 0.42, 0.56));
        const nightOpacity = nightSceneIn * (1 - nightOut);
        heroNightRef.current.style.opacity = nightOpacity.toFixed(4);
        heroNightRef.current.style.transform = exteriorTransform;
      }

      // ------------------------------------------------------------------
      // ACT 3 (0.41 -> 0.78): Pixel-Locked Same Car Facing RIGHT, Doors Open Upward,
      // Then Dolly Zoom Straight Into the Glowing Open Doorway (47.5%, 60.5%)
      // ------------------------------------------------------------------
      if (doorsOpenRef.current) {
        const doorsIn = smoothstep(remap(p, 0.41, 0.55));
        const doorsOut = smoothstep(remap(p, 0.70, 0.78));
        const doorsOpacity = doorsIn * (1 - doorsOut);

        const pushInT = easeInOutCubic(remap(p, 0.56, 0.78));
        const doorsScale = exteriorScale + pushInT * (isPortraitMobile ? 3.2 : 2.15);

        doorsOpenRef.current.style.opacity = doorsOpacity.toFixed(4);
        doorsOpenRef.current.style.transform = `scale(${doorsScale.toFixed(4)})`;

        // Remove vertical soft-edge mask once zooming deep into the open doorway on portrait phones
        if (isPortraitMobile && pushInT > 0.25) {
          doorsOpenRef.current.style.maskImage = 'none';
          doorsOpenRef.current.style.setProperty('-webkit-mask-image', 'none');
        } else {
          doorsOpenRef.current.style.maskImage = '';
          doorsOpenRef.current.style.setProperty('-webkit-mask-image', '');
        }
      }

      // ------------------------------------------------------------------
      // ACT 4A (0.68 -> 0.90): Crossing the Carbon Door Sill Into the Night Cockpit
      // Deep indigo night coastal sea & mountains outside; steering wheel target (50%, 49%).
      // ------------------------------------------------------------------
      if (cabinEntryRef.current) {
        const entryIn = smoothstep(remap(p, 0.68, 0.76));
        const entryOut = smoothstep(remap(p, 0.83, 0.91));
        const entryOpacity = entryIn * (1 - entryOut);

        const entryPushT = easeInOutCubic(remap(p, 0.68, 0.91));
        const entryScale = 0.94 + entryPushT * 1.06;

        cabinEntryRef.current.style.opacity = entryOpacity.toFixed(4);
        cabinEntryRef.current.style.transform = `scale(${entryScale.toFixed(4)})`;
      }

      // ------------------------------------------------------------------
      // ACT 4B (0.81 -> 1.00): Seated Inside the Empty Driver Cockpit at Night
      // Subtle settling zoom + interactive pointer look-around parallax
      // ------------------------------------------------------------------
      if (cabinCockpitWrapRef.current) {
        const cockpitIn = smoothstep(remap(p, 0.81, 0.91));
        const settleT = smoothstep(remap(p, 0.81, 0.96));
        const cockpitScale = 1.16 - settleT * 0.13;
        const parallaxStrength = smoothstep(remap(p, 0.88, 0.96));
        const tx = -px * 12 * parallaxStrength;
        const ty = -py * 7 * parallaxStrength;

        cabinCockpitWrapRef.current.style.opacity = cockpitIn.toFixed(4);
        cabinCockpitWrapRef.current.style.transform = `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0) scale(${cockpitScale.toFixed(4)})`;
      }

      if (cabinOverlayRef.current) {
        const hudIn = smoothstep(remap(p, 0.89, 0.95));
        cabinOverlayRef.current.style.opacity = hudIn.toFixed(4);
      }

      // Chapter editorial caption visibility (appears cleanly once headline has begun sinking behind horizon)
      if (chapterCardRef.current) {
        const cardOpacity = smoothstep(remap(p, 0.16, 0.25));
        chapterCardRef.current.style.opacity = cardOpacity.toFixed(4);
      }

      // Sync discrete React UI states only when crossing boundaries
      const nextChapter =
        p < 0.27 ? 0 : p < 0.50 ? 1 : p < 0.74 ? 2 : 3;
      if (nextChapter !== chapterIdxRef.current) {
        chapterIdxRef.current = nextChapter;
        setActiveChapterIdx(nextChapter);
      }

      const nextInCabin = p >= 0.88;
      if (nextInCabin !== inCabinRef.current) {
        inCabinRef.current = nextInCabin;
        setIsInCabin(nextInCabin);
        if (!nextInCabin) {
          setSelectedHotspot(null);
        }
      }
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      computeScrollTarget();

      const dampFactor = prefersReducedMotion ? 1 : 1 - Math.exp(-9.5 * dt);
      smoothProgressRef.current +=
        (targetProgressRef.current - smoothProgressRef.current) * dampFactor;

      const ptrDamp = prefersReducedMotion ? 1 : 1 - Math.exp(-5.5 * dt);
      pointerRef.current.curX +=
        (pointerRef.current.targetX - pointerRef.current.curX) * ptrDamp;
      pointerRef.current.curY +=
        (pointerRef.current.targetY - pointerRef.current.curY) * ptrDamp;

      applyFrame(
        smoothProgressRef.current,
        pointerRef.current.curX,
        pointerRef.current.curY
      );

      rafId = requestAnimationFrame(tick);
    };

    computeScrollTarget();
    smoothProgressRef.current = targetProgressRef.current;
    applyFrame(smoothProgressRef.current, 0, 0);
    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
    };
  }, [sectionRef]);

  const activeChapter = SCROLL_CHAPTERS[activeChapterIdx];

  return (
    <section
      id="top"
      ref={sectionRef}
      aria-label="Интерактивная презентация VALEN GT"
      className="relative h-[560vh] w-full bg-[#07080A]"
    >
      <div className="sticky top-0 h-screen w-full overflow-hidden bg-[#07080A]">
        {/* Portrait-mobile seamless Day & Night sky/asphalt vertical extensions */}
        <div
          ref={mobileDayBackdropRef}
          aria-hidden="true"
          className="mobile-portrait-only pointer-events-none absolute inset-0 z-[5]"
          style={{
            background:
              'linear-gradient(to bottom, #B6C5CC 0%, #D9D8CF 24%, #E8D9C1 39%, #232428 66%, #141518 82%, #07080A 100%)',
          }}
        />
        <div
          ref={mobileNightBackdropRef}
          aria-hidden="true"
          style={{
            opacity: 0,
            background:
              'linear-gradient(to bottom, #07172C 0%, #0E223E 28%, #162E4D 45%, #11161E 68%, #0A0D12 85%, #07080A 100%)',
          }}
          className="mobile-portrait-only pointer-events-none absolute inset-0 z-[32]"
        />

        {/* ============================================================
            ACT 1 BACK LAYER: Full Golden-Hour Sky + Horizon + Car (z-10)
           ============================================================ */}
        <img
          ref={heroDayBgRef}
          src={CAR_ASSETS.heroDay}
          alt="Гиперкар VALEN GT на прибрежном серпантине на закате"
          referrerPolicy="no-referrer"
          style={{ transformOrigin: '47.5% 60.5%' }}
          className="cinema-exterior-layer absolute inset-0 z-10 h-full w-full object-cover object-center will-change-transform select-none"
        />

        {/* ============================================================
            ACT 1 MIDDLE LAYER: Monumental Display Headline (z-20)
            Literally positioned BEHIND the Canvas-extracted mountain horizon & car!
           ============================================================ */}
        <div
          ref={headlineWrapRef}
          className="cinema-headline-wrap pointer-events-none absolute inset-x-0 top-[11vh] md:top-[10.5vh] z-20 flex flex-col items-center px-6 text-center will-change-transform select-none"
        >
          <p className="mb-2 font-mono text-[11px] sm:text-xs md:text-sm tracking-[0.24em] md:tracking-[0.28em] text-[#14171D]/85">
            V12 · 780 Л.С. · ЛИМИТИРОВАННАЯ СЕРИЯ
          </p>
          <h1 className="font-display text-[clamp(3.6rem,16vw,13rem)] font-bold leading-[0.86] tracking-[0.04em] text-[#11141A] drop-shadow-[0_6px_28px_rgba(255,244,225,0.35)]">
            VALEN GT
          </h1>
        </div>

        {/* ============================================================
            ACT 1 FRONT OCCLUSION LAYER: Canvas-Extracted Mountains, Sea, Road & Car (z-30)
            Pixel-locked to heroDayBg so the headline slides cleanly behind the horizon peaks!
           ============================================================ */}
        {horizonMaskUrl && (
          <img
            ref={heroDayFgRef}
            src={horizonMaskUrl}
            alt=""
            aria-hidden="true"
            style={{ transformOrigin: '47.5% 60.5%' }}
            className="cinema-exterior-layer pointer-events-none absolute inset-0 z-30 h-full w-full object-cover object-center will-change-transform select-none"
          />
        )}

        {/* Portrait-mobile lower asphalt curtain keeps the sinking headline hidden below the 16:9 frame */}
        <div
          ref={mobileLowerMaskRef}
          aria-hidden="true"
          className="mobile-portrait-only pointer-events-none absolute inset-x-0 bottom-0 z-[29] h-[34vh]"
          style={{
            background:
              'linear-gradient(to bottom, transparent 0%, #1F2024 18%, #121317 55%, #07080A 100%)',
          }}
        />

        {/* ============================================================
            ACT 2: Deep Indigo Twilight / Night with LED Headlights (z-35)
            Pixel-locked to Act 1 (same exact car facing right and coastal ridge).
           ============================================================ */}
        <img
          ref={heroNightRef}
          src={CAR_ASSETS.heroNight}
          alt="Ночной силуэт VALEN GT с включённой матричной оптикой"
          referrerPolicy="no-referrer"
          style={{ opacity: 0, transformOrigin: '47.5% 60.5%' }}
          className="cinema-exterior-layer pointer-events-none absolute inset-0 z-[35] h-full w-full object-cover object-center will-change-transform select-none"
        />

        {/* ============================================================
            ACT 3: Pixel-Locked Same Car Facing Right + Dihedral Doors Raised (z-40)
           ============================================================ */}
        <img
          ref={doorsOpenRef}
          src={CAR_ASSETS.doorsOpen}
          alt="VALEN GT с открытыми вверх дверями-бабочками и тёплой подсветкой салона"
          referrerPolicy="no-referrer"
          style={{ opacity: 0, transformOrigin: '47.5% 60.5%' }}
          className="cinema-exterior-layer pointer-events-none absolute inset-0 z-40 h-full w-full object-cover object-center will-change-transform select-none"
        />

        {/* ============================================================
            ACT 4A: Stepping Over the Carbon Sill Into the Night Cabin (z-45)
           ============================================================ */}
        <img
          ref={cabinEntryRef}
          src={CAR_ASSETS.cabinEntry}
          alt="Вход камеры через открытую дверь в ночной карбоновый кокпит с кожей Nappa"
          referrerPolicy="no-referrer"
          style={{ opacity: 0, transformOrigin: '50% 49%' }}
          className="pointer-events-none absolute inset-0 z-[45] h-full w-full object-cover object-center will-change-transform select-none"
        />

        {/* ============================================================
            ACT 4B: Full First-Person Driver Cockpit POV (z-50)
           ============================================================ */}
        <div
          ref={cabinCockpitWrapRef}
          style={{ opacity: 0 }}
          className="absolute inset-0 z-50 h-full w-full will-change-transform"
        >
          <img
            src={CAR_ASSETS.cabinCockpit}
            alt="Вид от первого лица из салона VALEN GT: карбоновый руль, OLED-панель и вечерний серпантин"
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover object-center select-none"
          />

          {/* Ambient cabin lighting tint layer */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 transition-all duration-500 mix-blend-screen"
            style={{
              background: ambientMode.overlayStyle,
              opacity: ambientMode.tintOpacity,
            }}
          />

          {/* Interactive Cockpit Hotspots (active once seated inside the cabin) */}
          <div
            ref={cabinOverlayRef}
            style={{ opacity: 0 }}
            className={`absolute inset-0 ${isInCabin ? 'pointer-events-auto' : 'pointer-events-none'}`}
          >
            {CABIN_HOTSPOTS.map((spot) => {
              const isSelected = selectedHotspot?.id === spot.id;
              return (
                <button
                  key={spot.id}
                  type="button"
                  onClick={() => setSelectedHotspot(isSelected ? null : spot)}
                  aria-label={`Подробнее: ${spot.title}`}
                  style={{
                    left: `${spot.xPercent}%`,
                    top: `${spot.yPercent}%`,
                  }}
                  className={`group absolute -translate-x-1/2 -translate-y-1/2 flex h-11 w-11 items-center justify-center rounded-full border transition-all duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D99B52] ${
                    isSelected
                      ? 'border-[#D99B52] bg-[#D99B52]/25 scale-110'
                      : 'border-white/55 bg-[#07080A]/55 hover:border-[#D99B52] hover:bg-[#07080A]/80'
                  }`}
                >
                  <span
                    className={`h-2.5 w-2.5 rounded-full transition-colors ${
                      isSelected ? 'bg-[#D99B52]' : 'bg-[#F8F5EE] group-hover:bg-[#D99B52]'
                    }`}
                  />
                </button>
              );
            })}
          </div>
        </div>

        {/* ============================================================
            MEASURED BOTTOM SCRIM FOR EDITORIAL LEGIBILITY (z-[55])
           ============================================================ */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 z-[55] h-56 bg-gradient-to-t from-[#07080A]/92 via-[#07080A]/45 to-transparent"
        />

        {/* ============================================================
            INTERACTIVE HOTSPOT DETAIL DRAWER (ONLY WHEN CLICKED IN CABIN)
           ============================================================ */}
        {isInCabin && selectedHotspot && (
          <div
            role="dialog"
            aria-label={selectedHotspot.title}
            className="absolute right-6 top-24 z-[65] w-[min(360px,calc(100vw-3rem))] rounded-lg border border-white/15 bg-[#0B0D11]/92 p-5 text-[#F3F1EC] shadow-2xl"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="font-mono text-xs text-[#D99B52]">
                  {selectedHotspot.subtitle}
                </p>
                <h3 className="mt-1 font-display text-xl font-semibold tracking-wide text-white">
                  {selectedHotspot.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedHotspot(null)}
                aria-label="Закрыть описание элемента салона"
                className="flex h-8 w-8 items-center justify-center rounded-md text-[#B8B4AC] hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-[#D4D0C8]">
              {selectedHotspot.detail}
            </p>
          </div>
        )}

        {/* ============================================================
            INSPIRING OPENING HERO PHRASE (VISIBLE ON LOAD, FADES ON SCROLL)
           ============================================================ */}
        <div
          ref={heroTaglineRef}
          className="pointer-events-none absolute inset-x-0 bottom-8 md:bottom-11 z-[60] flex flex-col items-center px-6 text-center will-change-transform select-none"
        >
          <span aria-hidden="true" className="mb-3.5 h-px w-10 bg-[#D99B52]/80" />
          <p className="max-w-2xl font-display text-xl sm:text-2xl md:text-3xl font-medium tracking-[0.06em] text-[#F8F5EE] drop-shadow-[0_2px_18px_rgba(0,0,0,0.8)]">
            Там, где заканчивается дорога — начинается горизонт
          </p>
          <p className="mt-2 text-xs md:text-sm tracking-[0.14em] text-[#D8D4CC]/80">
            Создан опережать закат · Ручная сборка из карбона и титана
          </p>
        </div>

        {/* ============================================================
            EDITORIAL CHAPTER CAPTION & CABIN AMBIENT CONTROLS (z-[60])
           ============================================================ */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-[60] mx-auto max-w-[1440px] px-6 pb-6 md:px-10 md:pb-8">
          <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
            {/* Active Chapter Prose */}
            <div
              ref={chapterCardRef}
              style={{ opacity: 0 }}
              className="max-w-md transition-opacity duration-200"
            >
              <div className="flex items-center gap-2 font-mono text-xs text-[#D99B52]">
                <span>{activeChapter.index}.</span>
                <span>{activeChapter.label}</span>
                <span aria-hidden="true" className="text-white/30">
                  ·
                </span>
                <span className="text-[#C9C5BC] tabular-nums">
                  {activeChapter.specs.map((s) => `${s.label}: ${s.value}`).join(' / ')}
                </span>
              </div>
              <h2 className="mt-1.5 font-display text-2xl md:text-3xl font-semibold tracking-wide text-white">
                {activeChapter.title}
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-[#D0CCC3]">
                {activeChapter.description}
              </p>
            </div>

            {/* Ambient Cabin Light Switcher (appears smoothly inside the cabin) */}
            {isInCabin && (
              <div className="pointer-events-auto flex items-center gap-3 rounded-lg border border-white/12 bg-[#0B0D11]/90 px-4 py-2.5">
                <span className="text-xs text-[#B8B4AC] whitespace-nowrap shrink-0">
                  Подсветка салона
                </span>
                <div className="flex items-center gap-1.5">
                  {CABIN_AMBIENT_MODES.map((mode) => {
                    const active = ambientMode.id === mode.id;
                    return (
                      <button
                        key={mode.id}
                        type="button"
                        onClick={() => setAmbientMode(mode)}
                        className={`flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          active
                            ? 'bg-white/14 text-white'
                            : 'text-[#A8A49B] hover:text-white'
                        }`}
                      >
                        <span
                          className="h-2.5 w-2.5 rounded-full border border-white/25"
                          style={{ backgroundColor: mode.swatch }}
                        />
                        <span>{mode.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
