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

interface Point {
  x: number;
  y: number;
}

interface ContentMap {
  boxX: number;
  boxY: number;
  boxW: number;
  boxH: number;
  rx: number;
  ry: number;
  rw: number;
  rh: number;
}

const DOOR_OPENING_POLYGON: ReadonlyArray<readonly [number, number]> = [
  [0.414, 0.572],
  [0.432, 0.52],
  [0.47, 0.56],
  [0.532, 0.635],
  [0.515, 0.694],
  [0.44, 0.687],
  [0.417, 0.651],
];
const DOOR_OPENING_CENTER: readonly [number, number] = [0.46, 0.615];
const ENTRY_WHEEL_CENTER: readonly [number, number] = [0.502, 0.505];

const DOOR_ZOOM_START = 0.54;
const DOOR_ZOOM_END = 0.78;
const CABIN_PUSH_END = 0.875;
const CABIN_SWEEP_START = 0.858;
const CABIN_SWEEP_END = 0.912;

function getContentMap(
  boxX: number,
  boxY: number,
  boxW: number,
  boxH: number,
  fit: 'cover' | 'contain',
  imageWidth: number,
  imageHeight: number
): ContentMap {
  const scale =
    fit === 'cover'
      ? Math.max(boxW / imageWidth, boxH / imageHeight)
      : Math.min(boxW / imageWidth, boxH / imageHeight);
  const rw = imageWidth * scale;
  const rh = imageHeight * scale;
  return {
    boxX,
    boxY,
    boxW,
    boxH,
    rx: boxX + (boxW - rw) / 2,
    ry: boxY + (boxH - rh) / 2,
    rw,
    rh,
  };
}

function doorsContentMap(W: number, H: number, mobile: boolean): ContentMap {
  if (mobile) {
    return getContentMap(-0.125 * W, 0, 1.25 * W, H, 'contain', 1376, 768);
  }
  return getContentMap(0, 0, W, H, 'cover', 1376, 768);
}

function fullCoverMap(W: number, H: number): ContentMap {
  return getContentMap(0, 0, W, H, 'cover', 1376, 768);
}

function pointAt(map: ContentMap, u: number, v: number): Point {
  return {
    x: map.rx + u * map.rw,
    y: map.ry + v * map.rh,
  };
}

function pointInPolygon(x: number, y: number, polygon: Point[]): boolean {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const xi = polygon[i].x;
    const yi = polygon[i].y;
    const xj = polygon[j].x;
    const yj = polygon[j].y;
    const crosses = yi > y !== yj > y;
    if (crosses && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) {
      inside = !inside;
    }
  }
  return inside;
}

function requiredZoomForOpening(
  basePolygon: Point[],
  center: Point,
  W: number,
  H: number
): number {
  const relative = basePolygon.map((p) => ({
    x: p.x - center.x,
    y: p.y - center.y,
  }));
  const cx = W / 2;
  const cy = H / 2;
  const corners: ReadonlyArray<readonly [number, number]> = [
    [0, 0],
    [W, 0],
    [W, H],
    [0, H],
  ];

  const coversViewport = (scale: number): boolean => {
    const poly = relative.map((p) => ({
      x: cx + p.x * scale,
      y: cy + p.y * scale,
    }));
    return corners.every(([x, y]) => pointInPolygon(x, y, poly));
  };

  if (coversViewport(1)) return 1;
  let lo = 1;
  let hi = 2;
  while (!coversViewport(hi) && hi < 512) {
    lo = hi;
    hi *= 2;
  }
  for (let i = 0; i < 26; i++) {
    const mid = (lo + hi) / 2;
    if (coversViewport(mid)) hi = mid;
    else lo = mid;
  }
  return hi;
}

export function ScrollCinema({ sectionRef }: ScrollCinemaProps) {
  const [horizonMaskUrl, setHorizonMaskUrl] = useState<string | null>(null);
  const [activeChapterIdx, setActiveChapterIdx] = useState(0);
  const [isInCabin, setIsInCabin] = useState(false);
  const [selectedHotspot, setSelectedHotspot] = useState<CabinHotspot | null>(null);
  const [ambientMode, setAmbientMode] = useState<AmbientMode>(CABIN_AMBIENT_MODES[0]);

  // Direct DOM refs for 60fps compositor-only scroll scrubbing without React re-render jank
  const heroDayBgRef = useRef<HTMLImageElement | null>(null);
  const mobileBackdropRef = useRef<HTMLDivElement | null>(null);
  const heroDayFgRef = useRef<HTMLImageElement | null>(null);
  const headlineWrapRef = useRef<HTMLDivElement | null>(null);
  const heroTaglineRef = useRef<HTMLDivElement | null>(null);
  const heroNightRef = useRef<HTMLImageElement | null>(null);
  const mobileDoorBedRef = useRef<HTMLDivElement | null>(null);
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

    const applyFrame = (
      p: number,
      px: number,
      py: number,
      reducedMotion: boolean
    ) => {
      const W = window.innerWidth;
      const H = window.innerHeight;
      const mobileFrame = window.matchMedia('(max-width: 639px)').matches;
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

      if (mobileBackdropRef.current) {
        mobileBackdropRef.current.style.opacity = dayOpacity.toFixed(4);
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
        const translateVh = sinkT * 36;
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
      if (heroNightRef.current) {
        const nightIn = smoothstep(remap(p, 0.20, 0.39));
        const nightOut = smoothstep(remap(p, 0.42, 0.56));
        const nightOpacity = nightIn * (1 - nightOut);
        heroNightRef.current.style.opacity = nightOpacity.toFixed(4);
        heroNightRef.current.style.transform = exteriorTransform;
      }

      // ------------------------------------------------------------------
      // ACT 3 (0.41 -> 0.78): Doors open in place, then a continuous
      // through-door camera move scales around the projected opening and
      // pans its center to the viewport. The mobile 125vw contain frame is
      // projected from its actual object-fit content rect.
      // ------------------------------------------------------------------
      const doorMap = doorsContentMap(W, H, mobileFrame);
      const doorBoxOrigin: Point = { x: doorMap.boxX, y: doorMap.boxY };
      const doorOrigin: Point = {
        x: doorMap.boxX + 0.475 * doorMap.boxW,
        y: doorMap.boxY + 0.605 * doorMap.boxH,
      };
      const toDoorBase = (u: number, v: number): Point => {
        const p0 = pointAt(doorMap, u, v);
        return {
          x: doorOrigin.x + exteriorScale * (p0.x - doorOrigin.x),
          y: doorOrigin.y + exteriorScale * (p0.y - doorOrigin.y),
        };
      };
      const baseOpeningPolygon = DOOR_OPENING_POLYGON.map(([u, v]) => toDoorBase(u, v));
      const openingCenterBase = toDoorBase(
        DOOR_OPENING_CENTER[0],
        DOOR_OPENING_CENTER[1]
      );

      let cameraScale = 1;
      let cameraCenter = openingCenterBase;
      let projectedOpening = baseOpeningPolygon;
      const inDoorCamera = p >= DOOR_ZOOM_START && p <= DOOR_ZOOM_END + 0.03;

      if (inDoorCamera) {
        const requiredZoom = requiredZoomForOpening(
          baseOpeningPolygon,
          openingCenterBase,
          W,
          H
        );
        const zoomEase = easeInOutCubic(remap(p, DOOR_ZOOM_START, DOOR_ZOOM_END));
        cameraScale = 1 + (requiredZoom - 1) * zoomEase;
        const panEase = smoothstep(zoomEase);
        cameraCenter = {
          x: openingCenterBase.x + (W / 2 - openingCenterBase.x) * panEase,
          y: openingCenterBase.y + (H / 2 - openingCenterBase.y) * panEase,
        };
        projectedOpening = baseOpeningPolygon.map((pt) => ({
          x: cameraCenter.x + cameraScale * (pt.x - openingCenterBase.x),
          y: cameraCenter.y + cameraScale * (pt.y - openingCenterBase.y),
        }));
      }

      if (mobileDoorBedRef.current) {
        const bedOpacity =
          smoothstep(remap(p, DOOR_ZOOM_START, DOOR_ZOOM_START + 0.035)) *
          (1 - smoothstep(remap(p, DOOR_ZOOM_END, DOOR_ZOOM_END + 0.02)));
        mobileDoorBedRef.current.style.opacity = bedOpacity.toFixed(4);
      }

      if (doorsOpenRef.current) {
        const doorsIn = smoothstep(remap(p, 0.41, 0.55));
        const doorsOut = smoothstep(remap(p, DOOR_ZOOM_END, DOOR_ZOOM_END + 0.02));
        const doorsOpacity = doorsIn * (1 - doorsOut);

        const baseScale = cameraScale * exteriorScale;
        const offsetX =
          cameraCenter.x +
          cameraScale * ((1 - exteriorScale) * doorOrigin.x - openingCenterBase.x);
        const offsetY =
          cameraCenter.y +
          cameraScale * ((1 - exteriorScale) * doorOrigin.y - openingCenterBase.y);
        const translateX = offsetX + (baseScale - 1) * doorBoxOrigin.x;
        const translateY = offsetY + (baseScale - 1) * doorBoxOrigin.y;

        let doorMaskNone = false;
        if (mobileFrame && p >= DOOR_ZOOM_START) {
          if (!inDoorCamera) {
            doorMaskNone = true;
          } else {
            const contentCorners: Point[] = [
              { x: doorMap.rx, y: doorMap.ry },
              { x: doorMap.rx + doorMap.rw, y: doorMap.ry },
              { x: doorMap.rx + doorMap.rw, y: doorMap.ry + doorMap.rh },
              { x: doorMap.rx, y: doorMap.ry + doorMap.rh },
            ];
            const projectedCorners = contentCorners.map((corner) => {
              const base = {
                x: doorOrigin.x + exteriorScale * (corner.x - doorOrigin.x),
                y: doorOrigin.y + exteriorScale * (corner.y - doorOrigin.y),
              };
              return {
                x: cameraCenter.x + cameraScale * (base.x - openingCenterBase.x),
                y: cameraCenter.y + cameraScale * (base.y - openingCenterBase.y),
              };
            });
            const minX = Math.min(...projectedCorners.map((pt) => pt.x));
            const maxX = Math.max(...projectedCorners.map((pt) => pt.x));
            const minY = Math.min(...projectedCorners.map((pt) => pt.y));
            const maxY = Math.max(...projectedCorners.map((pt) => pt.y));
            doorMaskNone =
              minX <= 0.5 && maxX >= W - 0.5 && minY <= 0.5 && maxY >= H - 0.5;
          }
        }

        doorsOpenRef.current.style.opacity = doorsOpacity.toFixed(4);
        doorsOpenRef.current.style.transform = `translate(${translateX.toFixed(2)}px, ${translateY.toFixed(2)}px) scale(${baseScale.toFixed(5)})`;
        const maskValue = doorMaskNone ? 'none' : '';
        doorsOpenRef.current.style.maskImage = maskValue;
        doorsOpenRef.current.style.setProperty('-webkit-mask-image', maskValue);
      }

      // ------------------------------------------------------------------
      // ACT 4A (0.54 -> 0.91): Cabin entry opens INSIDE the projected door
      // polygon, expands with it until the polygon fills the viewport, then
      // pushes through the cabin entry toward the steering wheel while the
      // foreground doorway sweeps away.
      // ------------------------------------------------------------------
      if (cabinEntryRef.current) {
        const revealIn = smoothstep(remap(p, DOOR_ZOOM_START, DOOR_ZOOM_START + 0.03));
        const sweepOut =
          1 - smoothstep(remap(p, CABIN_SWEEP_START, CABIN_SWEEP_END));
        const entryOpacity = revealIn * (p < 0.906 ? 1 : sweepOut);
        cabinEntryRef.current.style.opacity = entryOpacity.toFixed(4);

        if (p < DOOR_ZOOM_START) {
          cabinEntryRef.current.style.clipPath = 'none';
          cabinEntryRef.current.style.transform = 'none';
        } else if (p <= DOOR_ZOOM_END) {
          cabinEntryRef.current.style.clipPath = `polygon(${projectedOpening
            .map((pt) => `${pt.x.toFixed(2)}px ${pt.y.toFixed(2)}px`)
            .join(', ')})`;
          cabinEntryRef.current.style.transform = 'none';
        } else {
          cabinEntryRef.current.style.clipPath = 'none';
          const entryMap = fullCoverMap(W, H);
          const wheelPoint = pointAt(
            entryMap,
            ENTRY_WHEEL_CENTER[0],
            ENTRY_WHEEL_CENTER[1]
          );
          const pushT = easeInOutCubic(remap(p, 0.675, CABIN_PUSH_END));
          const sweepT = smoothstep(
            remap(p, CABIN_SWEEP_START, CABIN_SWEEP_END)
          );
          const entryScale =
            1 +
            pushT * 1.35 +
            sweepT * (reducedMotion ? 0.2 : 0.5);
          const entryRotY = reducedMotion ? 0 : sweepT * 18;
          const sweepDx = reducedMotion ? 0 : -sweepT * W * 0.12;
          const sweepDy = reducedMotion ? 0 : -sweepT * H * 0.04;
          const panX = W / 2 - wheelPoint.x + sweepDx;
          const panY = H / 2 - wheelPoint.y + sweepDy;

          cabinEntryRef.current.style.transformOrigin = `${wheelPoint.x.toFixed(2)}px ${wheelPoint.y.toFixed(2)}px`;
          cabinEntryRef.current.style.transform = `translate(${panX.toFixed(2)}px, ${panY.toFixed(2)}px) perspective(1200px) rotateY(${entryRotY.toFixed(2)}deg) scale(${entryScale.toFixed(4)})`;
        }
      }

      // ------------------------------------------------------------------
      // ACT 4B (0.83 -> 1.00): Perspective turn into the cockpit as the
      // foreground frame sweeps away; cockpit settles and keeps subtle
      // pointer parallax (disabled for reduced motion).
      // ------------------------------------------------------------------
      if (cabinCockpitWrapRef.current) {
        const turnT = easeInOutCubic(remap(p, 0.85, 0.955));
        const settleT = smoothstep(remap(p, 0.85, 0.955));
        const cockpitScale = 1.17 - settleT * 0.17;
        const cockpitRotY = reducedMotion ? 0 : (1 - turnT) * 14;
        const entryShiftX = reducedMotion ? 0 : (1 - turnT) * W * 0.045;
        const parallaxStrength = reducedMotion
          ? 0
          : smoothstep(remap(p, 0.90, 0.97));
        const tx = entryShiftX - px * 12 * parallaxStrength;
        const ty = -py * 7 * parallaxStrength;
        const cockpitMaskIn = smoothstep(remap(p, 0.858, 0.906));
        const maskFeather = 12;
        const maskEdgeRaw = cockpitMaskIn * (100 + maskFeather);
        const maskSolid = Math.max(
          0,
          Math.min(100, maskEdgeRaw - maskFeather)
        );
        const maskEdge = Math.min(100, maskEdgeRaw);
        const cockpitMask = `linear-gradient(to right, #000 ${maskSolid.toFixed(2)}%, transparent ${maskEdge.toFixed(2)}%)`;

        cabinCockpitWrapRef.current.style.opacity = '1';
        cabinCockpitWrapRef.current.style.webkitMaskImage = cockpitMask;
        cabinCockpitWrapRef.current.style.maskImage = cockpitMask;
        cabinCockpitWrapRef.current.style.transform = `perspective(1400px) translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0) rotateY(${cockpitRotY.toFixed(2)}deg) scale(${cockpitScale.toFixed(4)})`;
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
        pointerRef.current.curY,
        prefersReducedMotion
      );

      rafId = requestAnimationFrame(tick);
    };

    computeScrollTarget();
    smoothProgressRef.current = targetProgressRef.current;
    applyFrame(smoothProgressRef.current, 0, 0, prefersReducedMotion);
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
        {/* Portrait backdrop extends the sky and road around the uncropped car. */}
        <div ref={mobileBackdropRef} aria-hidden="true" className="cinema-mobile-backdrop pointer-events-none absolute inset-0 z-[5]" />
        {/* ============================================================
            ACT 1 BACK LAYER: Full Golden-Hour Sky + Horizon + Car (z-10)
           ============================================================ */}
        <img
          ref={heroDayBgRef}
          src={CAR_ASSETS.heroDay}
          alt="Гиперкар VALEN GT на прибрежном серпантине на закате"
          referrerPolicy="no-referrer"
          style={{ transformOrigin: '47.5% 60.5%' }}
          className="cinema-mobile-frame absolute inset-0 z-10 h-full w-full object-cover object-center will-change-transform select-none"
        />

        {/* ============================================================
            ACT 1 MIDDLE LAYER: Monumental Display Headline (z-20)
            Literally positioned BEHIND the Canvas-extracted mountain horizon & car!
           ============================================================ */}
        <div
          ref={headlineWrapRef}
          className="pointer-events-none absolute inset-x-0 top-[11vh] md:top-[10.5vh] z-20 flex flex-col items-center px-6 text-center will-change-transform select-none"
        >
          <p className="mb-2 font-mono text-xs md:text-sm tracking-[0.28em] text-[#14171D]/85">
            V12 · 780 Л.С. · ЛИМИТИРОВАННАЯ СЕРИЯ
          </p>
          <h1 className="cinema-mobile-headline font-display text-[clamp(4.4rem,14.5vw,13rem)] font-bold leading-[0.86] tracking-[0.04em] text-[#11141A] drop-shadow-[0_6px_28px_rgba(255,244,225,0.35)]">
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
            className="cinema-mobile-frame pointer-events-none absolute inset-0 z-30 h-full w-full object-cover object-center will-change-transform select-none"
          />
        )}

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
          className="cinema-mobile-frame pointer-events-none absolute inset-0 z-[35] h-full w-full object-cover object-center will-change-transform select-none"
        />

        {/* Mobile-only full-frame bed prevents blank letterbox margins while zooming through the contained door frame. */}
        <div
          ref={mobileDoorBedRef}
          aria-hidden="true"
          style={{ opacity: 0 }}
          className="pointer-events-none absolute inset-0 z-[36] block overflow-hidden sm:hidden"
        >
          <img
            src={CAR_ASSETS.doorsOpen}
            alt=""
            referrerPolicy="no-referrer"
            className="h-full w-full scale-110 object-cover object-center opacity-70 blur-xl select-none"
          />
        </div>

        {/* ============================================================
            ACT 3: Pixel-Locked Same Car Facing Right + Dihedral Doors Raised (z-40)
           ============================================================ */}
        <img
          ref={doorsOpenRef}
          src={CAR_ASSETS.doorsOpen}
          alt="VALEN GT с открытыми вверх дверями-бабочками и тёплой подсветкой салона"
          referrerPolicy="no-referrer"
          style={{ opacity: 0, transformOrigin: '0 0' }}
          className="cinema-mobile-frame pointer-events-none absolute inset-0 z-40 h-full w-full object-cover object-center will-change-transform select-none"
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
          className="pointer-events-none absolute inset-x-0 bottom-0 z-[55] h-24 bg-gradient-to-t from-[#07080A]/55 to-transparent"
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
          className="pointer-events-none absolute bottom-24 left-5 z-[60] w-[min(84vw,350px)] text-left will-change-transform select-none sm:bottom-10 sm:left-10"
        >
          <p className="font-display text-[26px] font-medium leading-[1.15] tracking-[0.02em] text-[#F8F5EE] drop-shadow-[0_2px_14px_rgba(0,0,0,0.9)] sm:text-xl">
            Там, где заканчивается дорога — начинается горизонт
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
