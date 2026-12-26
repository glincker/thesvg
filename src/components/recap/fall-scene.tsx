"use client";

import { BrandName } from "@/components/brand-name";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { createDotField, createOrb, type DotFrame, type DotInput, type Layout } from "@/lib/dots";
import { UiGlyph } from "@/components/ui-glyph";
import { BrandMark } from "./brand-mark";
import { Transport, type SceneMark } from "./transport";
import { MusicChip } from "./music-chip";
import { useRecapMusic } from "./use-recap-music";
import { ViewBubble } from "./view-bubble";
import { ViewPill } from "./view-pill";
import { trackRecapCompleted, trackRecapPicks, trackRecapScene, trackRecapViewed, trackRecapWatch } from "@/lib/track-recap";
import { usePicks } from "./picks";
import {
  CalendarPanel,
  CarouselPanel,
  GrowthPanel,
  NumbersPanel,
  type GrowthMonth,
  RING_SLOTS,
  ReportPanel,
  SearchPanel,
  SpotlightPanel,
  UiBurstPanel,
  type ArchivePair,
  type CalendarPanelData,
  type NumberSlam,
  type SearchPanelData,
  type SpotlightData,
  type UiBurstData,
} from "./scene-panels";

export interface SceneLogo {
  src: string;
  alt: string;
  tile: string;
}
export interface SceneChapter {
  id: string;
  title: string;
  date: string;
  note: string;
  reported: boolean;
  before: SceneLogo;
  after: SceneLogo;
}
export interface SceneMove {
  slug: string;
  logo: SceneLogo;
  title: string;
  date: string;
  note: string;
}
export interface SceneNews {
  tag: string;
  date: string;
  title: string;
  takeaway: string;
}
export interface SceneTool {
  slug: string;
  title: string;
  logo: SceneLogo;
}
export interface FallSceneProps {
  stats: { total: number; variants: number; refreshed: number };
  wall: SceneLogo[];
  chapters: SceneChapter[];
  moves: SceneMove[];
  news: SceneNews[];
  dots: DotInput;
  calendar: CalendarPanelData;
  searches: SearchPanelData[];
  spotlight: SpotlightData;
  archive: ArchivePair[];
  tools: SceneTool[];
  toolSearch: Record<string, SearchPanelData>;
  toolSpot: Record<string, SpotlightData>;
  pickIndex: Record<string, number>;
  slams: NumberSlam[];
  growth: GrowthMonth[];
  ui: UiBurstData;
}

type Range = readonly [number, number];

/** Share of the total scroll each scene owns. The order is the story. */
const R = {
  hero: [0, 0.04],
  year: [0.055, 0.095],
  chapters: [0.095, 0.255],
  moves: [0.255, 0.315],
  news: [0.315, 0.385],
  dots: [0.4, 0.5],
  growth: [0.51, 0.585],
  nums: [0.595, 0.72],
  ui: [0.73, 0.8],
  cal: [0.81, 0.865],
  search: [0.875, 0.905],
  spot: [0.91, 0.942],
  report: [0.947, 0.963],
  ring: [0.968, 1],
} as const satisfies Record<string, Range>;

/** Seconds each scene gets in watch mode, so the auto-scroll paces the story like a video. */
const WATCH_SECONDS: [Range, number][] = [
  [R.hero, 4], [R.year, 4], [R.chapters, 13], [R.moves, 5], [R.news, 7], [R.dots, 14], [R.growth, 14], [R.nums, 26], [R.ui, 10], [R.cal, 16], [R.search, 8], [R.spot, 7], [R.report, 4], [R.ring, 9],
];
const WATCH_GAP_SECONDS_PER_UNIT = 80;
const WATCH_START = 0.004;
/** Background resting places for finished numbers, as fractions of the screen from the centre. Edges and corners, clear of the active figure. */
const NUMBER_SLOTS: readonly (readonly [number, number])[] = [
  [-0.37, -0.33], [0.37, -0.33], [-0.41, -0.05], [0.41, -0.05], [-0.37, 0.31], [0.37, 0.31],
  [-0.2, -0.4], [0.2, -0.4], [-0.43, 0.14], [0.43, 0.14], [-0.15, 0.42], [0.15, 0.42],
];
/** Where each figure stands while it is the star of the screen: some centred, some off to a side. */
const ACTIVE_POSES: readonly (readonly [number, number])[] = [
  [0, 0], [-0.17, -0.05], [0.17, 0.03], [0, 0.04], [-0.15, 0.06], [0.16, -0.05], [0, -0.03], [-0.17, 0.02], [0.16, 0.05], [0, 0],
];
/** The shapes the dot swarm takes through the numbers, one per figure: each holds while it counts, then morphs into the next. */
const NUMBER_SHAPES: readonly Layout[] = ["sphere", "ring", "spiral", "torus", "wave", "vortex", "cube", "helix", "knot", "star"];
const PARKED_SCALE = 0.26;
const PARKED_OPACITY = 0.3;
/** Keys that scroll the page themselves, so watch mode steps aside when one is pressed. */
const SCROLL_KEYS = new Set(["ArrowUp", "ArrowDown", "PageUp", "PageDown"]);
/** How far scenes overlap, so one eases out while the next eases in. About a second of scrolling. */
const OVERLAP = 0.014;
const DOCK_EDGE_PX = 110;
const DOCK_HOLD_MS = 2800;
const DOCK_FIRST_HOLD_MS = 4500;
const DOCK_HOVER_HOLD_MS = 1400;
const DOCK_TOUCH_HOLD_MS = 3800;
const JUMP_MS = 1100;

/** The story as a list of scenes: where each starts and what to call it, for jumping and scrubbing. */
const SCENES: (SceneMark & { at: number })[] = [
  { label: "Intro", at: R.hero[0], pos: "start-[0%]" },
  { label: "Our year", at: R.year[0], pos: "start-[5.5%]" },
  { label: "Marks that moved", at: R.chapters[0], pos: "start-[9.5%]" },
  { label: "Also on the move", at: R.moves[0], pos: "start-[25.5%]" },
  { label: "Around the icon world", at: R.news[0], pos: "start-[31.5%]" },
  { label: "Every icon", at: R.dots[0], pos: "start-[40%]" },
  { label: "Month by month", at: R.growth[0], pos: "start-[51.0%]" },
  { label: "By the numbers", at: R.nums[0], pos: "start-[59.5%]" },
  { label: "UI icons", at: R.ui[0], pos: "start-[73.0%]" },
  { label: "Every day we shipped", at: R.cal[0], pos: "start-[81.0%]" },
  { label: "Search", at: R.search[0], pos: "start-[87.5%]" },
  { label: "Documented", at: R.spot[0], pos: "start-[91.0%]" },
  { label: "Report a logo", at: R.report[0], pos: "start-[94.7%]" },
  { label: "Old to new", at: R.ring[0], pos: "start-[96.8%]" },
];
const sceneAt = (p: number): number => {
  let idx = 0;
  SCENES.forEach((sc, i) => {
    if (p >= sc.at - 0.002) idx = i;
  });
  return idx;
};
const easeInOut = (t: number): number => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const WATCH_END = 0.985;

const DEPTH = 300;
const FOCUS = 3;
const NEAR = 0.5;
const FAR = 6.5;
const SMOOTH = 0.12;
const CAM_TRAIL = 0.2;
const FRAME_GAP = 1.4;
const FRAME_COUNT = 12;
const TILE_COUNT = 70;
const STAR_COUNT = 110;
const MAX_DPR = 2;
const BOOT_MS = 2800;
const TAU = Math.PI * 2;
const ORANGE = "249, 115, 22";
const CONFETTI_COLORS = ["#f97316", "#fbf8f4", "#fdba74", "#0a0a0a", "#fb923c"];
const CONFETTI_COUNT = 90;
const REPORT_TITLE = "Icon update: support mono for C# (csharp)";
const LAYOUT_ORDER: Layout[] = ["mark", "spiral", "ring", "clusters"];
const PICK_RING = 9;
const CAROUSEL_GAP = 1.16;
const AURORA_COUNT = 3;
const DRIFT_TILE_COUNT = 26;
const DUST_COUNT = 90;
const DUST_TINTS: RGB[] = [
  [249, 115, 22],
  [96, 165, 250],
  [244, 114, 182],
  [74, 222, 128],
  [250, 204, 21],
  [167, 139, 250],
];
const RIPPLE_COUNT = 4;
const RIPPLE_SECONDS = 9;
const SLOW_FRAME_MS = 26;
const FAST_FRAME_MS = 19;
const SLOW_FRAMES_TO_LIGHTEN = 90;

type RGB = readonly [number, number, number];
interface Palette {
  bg: RGB;
  ink: RGB;
  muted: RGB;
  accent: RGB;
}
const PALETTES: Palette[] = [
  { bg: [7, 8, 12], ink: [251, 248, 244], muted: [176, 170, 162], accent: [251, 146, 60] },
  { bg: [245, 243, 239], ink: [10, 10, 10], muted: [92, 88, 82], accent: [234, 88, 12] },
  { bg: [10, 10, 10], ink: [251, 248, 244], muted: [176, 170, 162], accent: [251, 146, 60] },
  { bg: [10, 10, 10], ink: [251, 248, 244], muted: [176, 170, 162], accent: [249, 115, 22] },
  { bg: [255, 250, 243], ink: [10, 10, 10], muted: [92, 88, 82], accent: [234, 88, 12] },
  { bg: [10, 10, 10], ink: [251, 248, 244], muted: [176, 170, 162], accent: [251, 146, 60] },
  { bg: [245, 243, 239], ink: [10, 10, 10], muted: [92, 88, 82], accent: [234, 88, 12] },
  { bg: [249, 140, 60], ink: [26, 16, 8], muted: [74, 36, 8], accent: [26, 16, 8] },
  { bg: [10, 10, 10], ink: [251, 248, 244], muted: [176, 170, 162], accent: [251, 146, 60] },
];
/** Scroll positions where the palette hands over to the next one. */
const PALETTE_EDGES = [0.05, 0.395, 0.505, 0.725, 0.805, 0.87, 0.945, 0.965];
const PALETTE_BLEND = 0.012;

const clamp = (v: number, lo = 0, hi = 1): number => Math.min(hi, Math.max(lo, v));
const ramp = (v: number, a: number, b: number): number => clamp((v - a) / (b - a));
const smooth = (t: number): number => t * t * (3 - 2 * t);
const easeOut = (t: number): number => 1 - (1 - t) ** 3;
const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
const hash = (n: number): number => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};
const rgb = (c: RGB, a = 1): string => `rgba(${Math.round(c[0])}, ${Math.round(c[1])}, ${Math.round(c[2])}, ${a})`;
const mixRgb = (a: RGB, b: RGB, t: number): RGB => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const inside = (p: number, r: Range): boolean => p >= r[0] && p <= r[1];
const near = (p: number, r: Range): boolean => p >= r[0] - OVERLAP && p <= r[1] + OVERLAP;
const local = (p: number, r: Range): number => clamp((p - r[0]) / (r[1] - r[0]));

function paletteAt(p: number): Palette {
  let i = 0;
  while (i < PALETTE_EDGES.length && p > PALETTE_EDGES[i] + PALETTE_BLEND) i++;
  const edge = PALETTE_EDGES[i];
  const t = edge === undefined ? 0 : smooth(ramp(p, edge - PALETTE_BLEND, edge + PALETTE_BLEND));
  const a = PALETTES[i];
  const b = PALETTES[Math.min(i + 1, PALETTES.length - 1)];
  return { bg: mixRgb(a.bg, b.bg, t), ink: mixRgb(a.ink, b.ink, t), muted: mixRgb(a.muted, b.muted, t), accent: mixRgb(a.accent, b.accent, t) };
}

/** Seconds per unit of scroll at progress p, from the watch-mode timetable. */
function watchSpeed(p: number): number {
  for (const [range, secs] of WATCH_SECONDS) if (inside(p, range)) return (range[1] - range[0]) / secs;
  return 1 / WATCH_GAP_SECONDS_PER_UNIT;
}

const MOTION_QUERY = "(prefers-reduced-motion: reduce)";
const motionReduced = (): boolean => window.matchMedia(MOTION_QUERY).matches;
const subscribeMotion = (notify: () => void): (() => void) => {
  const mq = window.matchMedia(MOTION_QUERY);
  mq.addEventListener("change", notify);
  return () => mq.removeEventListener("change", notify);
};
const noopSubscribe = (): (() => void) => () => undefined;
function dayPart(): string {
  const h = new Date().getHours();
  return h < 5 ? "Hello, night owl" : h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
}

type Flyer = { el: HTMLElement | null; z: number; x: number; y: number; tilt: number };
type Particle = { x: number; y: number; vx: number; vy: number; rot: number; vr: number; size: number; color: string; life: number };

export function FallScene(props: Readonly<FallSceneProps>) {
  const { stats, wall, chapters, moves, news, dots, calendar, archive, tools, toolSearch, toolSpot, pickIndex, slams, growth, ui } = props;
  const trackRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const still = useSyncExternalStore(subscribeMotion, motionReduced, () => false);
  const greeting = useSyncExternalStore(noopSubscribe, dayPart, () => "Hello");
  const picks = usePicks();
  const picksRef = useRef<string[]>([]);
  const [playing, setPlaying] = useState(false);
  const [rate, setRate] = useState(1.5);
  const [reverse, setReverse] = useState(false);
  const [active, setActive] = useState(0);
  const music = useRecapMusic(active);
  const [dockOpen, setDockOpen] = useState(true);
  const [cue, setCue] = useState<string | null>(null);
  const dockTimer = useRef(0);
  const dockHover = useRef(false);
  const jumpFrame = useRef(0);
  const yours = useMemo(() => new Set(picks.tools), [picks.tools]);
  const first = picks.tools.find((t) => toolSpot[t]);

  const searches = useMemo(() => {
    const base = props.searches;
    return first && toolSearch[first] ? [base[0], base[1], toolSearch[first]] : base;
  }, [props.searches, first, toolSearch]);
  const spotlight = first ? toolSpot[first] : props.spotlight;

  useEffect(() => {
    picksRef.current = picks.tools;
  }, [picks.tools]);

  const layout = useMemo(() => {
    const place = (count: number, range: Range, seed: number, base: number, spread: number) =>
      Array.from({ length: count }, (_, i) => {
        const z = DEPTH * (range[0] + ((i + 0.5) / count) * (range[1] - range[0])) + FOCUS;
        const side = i % 2 === 0 ? -1 : 1;
        return { z, x: side * (base + hash(seed + i) * spread), y: (hash(seed * 3 + i) - 0.5) * 1.1, tilt: (hash(seed * 5 + i) - 0.5) * 10 };
      });
    return {
      wall: place(wall.length, R.year, 1, 0.4, 1.1),
      moves: place(moves.length, R.moves, 7, 0.8, 0.5),
      news: place(news.length, R.news, 13, 0.95, 0.45),
    };
  }, [wall.length, moves.length, news.length]);

  /** Show the dock now and tuck it away again after a pause, unless the pointer is on it. */
  const openDock = (holdMs = DOCK_HOLD_MS): void => {
    setDockOpen(true);
    window.clearTimeout(dockTimer.current);
    dockTimer.current = window.setTimeout(() => {
      if (!dockHover.current) setDockOpen(false);
    }, holdMs);
  };

  useEffect(() => {
    if (still) return;
    const first = window.setTimeout(() => openDock(DOCK_FIRST_HOLD_MS), 0);
    const onMove = (e: PointerEvent): void => {
      if (e.clientY > window.innerHeight - DOCK_EDGE_PX) openDock(DOCK_HOVER_HOLD_MS);
    };
    const onTouch = (e: TouchEvent): void => {
      if (e.touches[0] && e.touches[0].clientY > window.innerHeight - DOCK_EDGE_PX * 1.4) openDock(DOCK_TOUCH_HOLD_MS);
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("touchstart", onTouch, { passive: true });
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("touchstart", onTouch);
      window.clearTimeout(first);
      window.clearTimeout(dockTimer.current);
    };
  }, [still]);

  const geometry = (): { top: number; span: number } | null => {
    const track = trackRef.current;
    if (!track) return null;
    return { top: track.getBoundingClientRect().top + window.scrollY, span: track.offsetHeight - window.innerHeight };
  };
  const progressNow = (): number => {
    const g = geometry();
    return g ? clamp((window.scrollY - g.top) / g.span) : 0;
  };
  /** Glide the page to a point in the story, easing in and out, whatever the CSS scroll behaviour says. */
  const jumpTo = (target: number): void => {
    const g = geometry();
    if (!g) return;
    cancelAnimationFrame(jumpFrame.current);
    const from = window.scrollY;
    const to = g.top + clamp(target) * g.span;
    const duration = Math.min(JUMP_MS * 1.6, Math.max(500, Math.abs(to - from) / 14));
    const start = performance.now();
    const step = (now: number): void => {
      const t = clamp((now - start) / duration);
      window.scrollTo({ top: from + (to - from) * easeInOut(t), behavior: "instant" });
      if (t < 1) jumpFrame.current = requestAnimationFrame(step);
    };
    jumpFrame.current = requestAnimationFrame(step);
  };
  const goScene = (delta: number): void => {
    setPlaying(false);
    const p = progressNow();
    const idx = sceneAt(p);
    let next = idx + delta;
    if (delta < 0 && p > SCENES[idx].at + WATCH_START * 2) next = idx;
    if (next >= SCENES.length) {
      document.getElementById("share")?.scrollIntoView({ behavior: "smooth" });
      return;
    }
    jumpTo(SCENES[Math.max(0, next)].at);
  };
  const toEnd = (): void => {
    setPlaying(false);
    document.getElementById("share")?.scrollIntoView({ behavior: "smooth" });
  };
  const toStart = (): void => {
    setPlaying(false);
    jumpTo(0);
  };
  const toggleReverse = (): void => setReverse((v) => !v);
  const trackedScene = useRef(-1);
  const watchTracked = useRef(false);
  useEffect(() => {
    trackRecapViewed();
  }, []);
  // Count the first time watch mode starts and every stop after it, with the pace the visitor chose.
  useEffect(() => {
    if (!playing && !watchTracked.current) return;
    watchTracked.current = true;
    trackRecapWatch(playing ? "start" : "stop", rate, reverse);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing]);

  // Watch mode: the page scrolls itself at the pace of the timetable, forwards or backwards.
  useEffect(() => {
    if (!playing || still) return;
    let frame = 0;
    let last = performance.now();
    const stop = (): void => setPlaying(false);
    const tick = (now: number): void => {
      const g = geometry();
      if (!g) {
        stop();
        return;
      }
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      const p = clamp((window.scrollY - g.top) / g.span);
      if (!reverse && p >= WATCH_END) {
        stop();
        document.getElementById("share")?.scrollIntoView({ behavior: "smooth" });
        return;
      }
      if (reverse && p <= WATCH_START) {
        stop();
        return;
      }
      window.scrollTo({ top: window.scrollY + (reverse ? -1 : 1) * dt * watchSpeed(p) * rate * g.span, behavior: "instant" });
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    const interrupts = ["wheel", "touchstart", "pointerdown"] as const;
    interrupts.forEach((e) => window.addEventListener(e, stop, { passive: true }));
    const onKey = (e: KeyboardEvent): void => {
      if (SCROLL_KEYS.has(e.key)) stop();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      cancelAnimationFrame(frame);
      interrupts.forEach((e) => window.removeEventListener(e, stop));
      window.removeEventListener("keydown", onKey);
    };
  }, [playing, rate, reverse, still]);

  // Keep the scrubber and the scene name in step with the scroll.
  useEffect(() => {
    if (still) return;
    let frame = 0;
    const sync = (): void => {
      frame = 0;
      const p = progressNow();
      const fill = trackRef.current?.querySelector<HTMLElement>("[data-recap-fill]");
      if (fill) fill.style.width = `${(p * 100).toFixed(2)}%`;
      const idx = sceneAt(p);
      setActive(idx);
      if (trackedScene.current !== idx) {
        trackedScene.current = idx;
        trackRecapScene(idx, SCENES[idx].label);
      }
      const start = SCENES[idx].at;
      const end = SCENES[idx + 1]?.at ?? 1;
      const frac = (p - start) / (end - start);
      if (idx === 0 && p < WATCH_START * 6) setCue("Scroll or press the right arrow to begin");
      else if (idx < SCENES.length - 1 && frac > 0.72) setCue(`Next: ${SCENES[idx + 1].label}`);
      else if (idx === SCENES.length - 1 && frac > 0.7) {
        setCue("Share your 2026");
        trackRecapCompleted();
      }
      else setCue(null);
    };
    const onScroll = (): void => {
      if (!frame) frame = requestAnimationFrame(sync);
    };
    frame = requestAnimationFrame(sync);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      cancelAnimationFrame(frame);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [still]);

  // Keyboard: space plays or pauses, arrows hop scenes, Home and End jump to either end, R reverses.
  useEffect(() => {
    if (still) return;
    const onKey = (e: KeyboardEvent): void => {
      const el = e.target as HTMLElement | null;
      if (el && (el.isContentEditable || el.closest("input,textarea,select,summary,a,button,[role=slider],[role=textbox]"))) return;
      if (e.defaultPrevented) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      openDock();
      if (e.key === "ArrowRight") goScene(1);
      else if (e.key === "ArrowLeft") goScene(-1);
      else if (e.key === "Home") toStart();
      else if (e.key === "End") toEnd();
      else if (e.key === "r" || e.key === "R") toggleReverse();
      else if (e.key === " ") setPlaying((v) => !v);
      else return;
      e.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [still]);

  useEffect(() => {
    if (still) return;
    const track = trackRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!track || !canvas || !ctx) return;
    const stage = canvas.parentElement as HTMLElement;

    const all = <T extends HTMLElement>(sel: string): T[] => [...track.querySelectorAll<T>(sel)];
    const one = <T extends HTMLElement>(sel: string): T | null => track.querySelector<T>(sel);
    const flyEls = all("[data-fly]");
    const flyers: Flyer[] = [...layout.wall, ...layout.moves, ...layout.news].map((l, i) => ({ ...l, el: flyEls[i] ?? null }));
    const chapterEls = all("[data-chapter]");
    const texts: Record<string, HTMLElement | null> = {};
    all("[data-text]").forEach((el) => {
      texts[el.dataset.text ?? ""] = el;
    });
    const panels: Record<string, HTMLElement | null> = {};
    all("[data-panel]").forEach((el) => {
      panels[el.dataset.panel ?? ""] = el;
    });
    const rings = all("[data-ring]");
    const center = one("[data-center]");
    const hl = one("[data-hl]");
    const results = all("[data-res]");
    const typed = one("[data-typed]");
    const countEl = one("[data-count]");
    const skels = all("[data-skel]");
    const cells = all("[data-cell]");
    const busiest = one("[data-busiest]");
    const calTotal = one("[data-cal-total]");
    const calDate = one("[data-cal-date]");
    const calCum = calendar.counts.reduce<number[]>((acc, n) => [...acc, (acc[acc.length - 1] ?? 0) + n], []);
    const reportCard = one("[data-report-card]");
    const reportTyped = one("[data-r-typed]");
    const numEls = all("[data-num]");
    const gBars = all("[data-g-bar]");
    const gMonth = one("[data-g-month]");
    const gTotal = one("[data-g-total]");
    const gYear = one("[data-g-year]");
    const utiles = all("[data-utile]");
    const uimgs = all<HTMLImageElement>("[data-uimg]");
    const ugrid = one("[data-ugrid]");
    const ubValue = one("[data-ubvalue]");
    const ulooks = all("[data-ulook]");
    const uLast = utiles.map(() => -1);
    let uOffsets: { x: number; y: number }[] = [];
    let uPreloaded = false;
    const orbit = one("[data-orbit]");
    const cards = all("[data-card]");
    const dotField = createDotField(dots);
    const orb = createOrb();
    const labels = dotField.clusterLabels();
    const tiles = Array.from({ length: TILE_COUNT }, (_, i) => ({ a: hash(i + 40) * TAU, r: hash(i + 90), s: 0.5 + hash(i + 140) }));
    const stars = Array.from({ length: STAR_COUNT }, (_, i) => ({ x: hash(i + 200), y: hash(i + 300), s: 0.6 + hash(i + 400) * 1.2 }));
    const particles: Particle[] = [];
    const fired = numEls.map(() => false);

    let W = 0;
    let H = 0;
    let dpr = 1;
    let cam = 0;
    let ps = -1;
    let frame = 0;
    let px = 0;
    let py = 0;
    let mouse: { x: number; y: number } | null = null;
    let lastTime = performance.now();
    let frameMs = 16;
    let slowFrames = 0;
    let light = false;
    const t0 = performance.now();

    const resize = (): void => {
      dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
      W = window.innerWidth;
      H = window.innerHeight;
      canvas.width = W * dpr;
      canvas.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      kick();
    };
    const progress = (): number => {
      const rect = track.getBoundingClientRect();
      return clamp(-rect.top / (rect.height - window.innerHeight));
    };
    const onPointer = (e: PointerEvent): void => {
      mouse = { x: e.clientX, y: e.clientY };
      px = (e.clientX / window.innerWidth - 0.5) * 2;
      py = (e.clientY / window.innerHeight - 0.5) * 2;
      kick();
    };

    /** Fades a scene in and out across the overlap, rising in from below and lifting away on exit. */
    const showPanel = (key: string, p: number, r: Range): number => {
      const el = panels[key];
      if (!el) return 0;
      const t = local(p, r);
      if (!near(p, r)) {
        el.style.opacity = "0";
        el.style.visibility = "hidden";
        return t;
      }
      const into = smooth(ramp(p, r[0] - OVERLAP, r[0] + OVERLAP * 0.5));
      const out = smooth(1 - ramp(p, r[1] - OVERLAP * 0.5, r[1] + OVERLAP));
      const o = Math.min(into, out);
      el.style.opacity = String(o);
      el.style.visibility = o > 0.001 ? "visible" : "hidden";
      el.style.transform = `translate3d(0, ${(1 - into) * 30 - (1 - out) * 38}px, 0) scale(${1 - (1 - into) * 0.035 + (1 - out) * 0.045})`;
      return t;
    };
    const fadeText = (key: string, p: number, a: number, b: number): void => {
      const el = texts[key];
      if (!el) return;
      const into = ramp(p, a - OVERLAP * 0.4, a + 0.012);
      const out = 1 - ramp(p, b - 0.012, b + OVERLAP * 0.4);
      const o = Math.min(smooth(into), smooth(out));
      el.style.opacity = String(o);
      el.style.transform = `translate3d(0, ${(1 - smooth(into)) * 30 - (1 - smooth(out)) * 30}px, 0)`;
      el.style.pointerEvents = key === "hero" && o > 0.3 ? "auto" : "none";
    };
    const squircle = (x: number, y: number, w: number, h: number): void => {
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, Math.min(w, h) * 0.24);
    };

    const drawTunnel = (p: number, vel: number, alpha: number, ink: RGB): void => {
      const cx = W / 2 + px * 10;
      const cy = H / 2 + py * 8;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(Math.sin(p * 11) * 0.045);
      const period = FRAME_GAP * FRAME_COUNT;
      for (let i = 0; i < FRAME_COUNT; i++) {
        const d = ((((i * FRAME_GAP - cam) % period) + period) % period) + 0.25;
        const s = 1.05 / d;
        const a = clamp(1 - d / period) * alpha;
        const warm = i % 3 === 0;
        squircle(-W * 0.5 * s, -H * 0.5 * s, W * s, H * s);
        if (warm) {
          ctx.fillStyle = `rgba(${ORANGE}, ${0.035 * a})`;
          ctx.fill();
        }
        ctx.strokeStyle = warm ? `rgba(${ORANGE}, ${0.7 * a})` : rgb(ink, 0.4 * a);
        ctx.lineWidth = warm ? 1.6 : 1;
        ctx.stroke();
      }
      const Rr = Math.hypot(W, H) / 2;
      tiles.forEach((tile, k) => {
        const t = (((tile.r + cam * 0.05 * tile.s) % 1) + 1) % 1;
        const r = t ** 2.2 * Rr;
        const size = (2 + t * 16) * (1 + Math.min(Math.abs(vel) * 40, 0.5));
        ctx.save();
        ctx.translate(Math.cos(tile.a) * r, Math.sin(tile.a) * r);
        ctx.rotate(tile.a + t * 3);
        ctx.fillStyle = k % 3 === 0 ? `rgba(${ORANGE}, ${clamp(t * 1.4) * 0.6 * alpha})` : rgb(ink, clamp(t * 1.4) * 0.3 * alpha);
        ctx.beginPath();
        ctx.roundRect(-size / 2, -size / 2, size, size, size * 0.3);
        ctx.fill();
        ctx.restore();
      });
      ctx.restore();
    };

    /** The opening: every icon drifts in and settles into the theSVG mark, then scroll carries you through it. */
    const drawHero = (p: number, time: number): void => {
      const boot = smooth(clamp((performance.now() - t0) / BOOT_MS));
      const wide = W > 820;
      const cx = (wide ? W * 0.7 : W / 2) + px * 14;
      const cy = (wide ? H * 0.5 : H * 0.3) + py * 10;
      const base = Math.min(W, H) * (wide ? 0.46 : 0.36);
      const dive = smooth(ramp(p, 0.006, 0.04));
      const radius = base * (1 + 70 * dive ** 3);
      const alpha = 1 - smooth(ramp(p, 0.026, 0.044));
      if (alpha <= 0) return;
      for (let k = 0; k < RIPPLE_COUNT; k++) {
        const u = (time / RIPPLE_SECONDS + k / RIPPLE_COUNT) % 1;
        const r = radius * (0.62 + u * 1.9);
        ctx.strokeStyle = `rgba(${ORANGE}, ${(1 - u) * 0.22 * boot * (1 - dive)})`;
        ctx.lineWidth = 1.5;
        squircle(cx - r, cy - r, r * 2, r * 2);
        ctx.stroke();
      }
      const frameState: DotFrame = { time, from: "cloud", to: "mark", morph: boot, centerX: cx, centerY: cy, radius, alpha, limit: dotField.count, wobble: boot, lift: true, calm: light, pointer: mouse ? { x: (mouse.x - cx) / radius, y: (mouse.y - cy) / radius } : null };
      orb.draw(ctx, cx, cy, radius * 0.98, time, alpha * boot, light);
      if (!light) dotField.draw(ctx, { ...frameState, time: time - 0.3, alpha: alpha * 0.3 });
      dotField.draw(ctx, frameState);
    };

    /** Quiet background life for every scene: slow aurora light, drifting rounded tiles and rising dust. */
    const drawAmbient = (time: number, strength: number, pal: Palette, dark: number): void => {
      if (strength <= 0) return;
      for (let k = 0; k < AURORA_COUNT; k++) {
        const ax = W * (0.2 + (0.6 * k) / (AURORA_COUNT - 1) + 0.12 * Math.sin(time * 0.17 + k * 2));
        const ay = H * (0.35 + 0.3 * Math.cos(time * 0.13 + k));
        const r = Math.max(W, H) * (0.32 + 0.08 * Math.sin(time * 0.2 + k));
        const g = ctx.createRadialGradient(ax, ay, 0, ax, ay, r);
        const warm = k % 2 === 0 || dark > 0.5;
        g.addColorStop(0, warm ? `rgba(${ORANGE}, ${(0.13 + 0.05 * dark) * strength})` : `rgba(253, 186, 116, ${0.16 * strength})`);
        g.addColorStop(1, "rgba(249, 115, 22, 0)");
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, W, H);
      }
      for (let i = 0; i < (light ? DRIFT_TILE_COUNT / 2 : DRIFT_TILE_COUNT); i++) {
        const size = 14 + hash(i + 90) * 76;
        const span = W + size * 2;
        const x = ((hash(i) * span + time * (6 + hash(i + 20) * 14)) % span) - size + px * size * 0.12;
        const y = hash(i + 50) * H + Math.sin(time * 0.3 + i) * 22 + py * size * 0.08;
        const warm = i % 3 === 0;
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(time * 0.05 * (hash(i + 120) - 0.5) + hash(i + 150) * TAU);
        ctx.fillStyle = warm ? `rgba(${ORANGE}, ${(0.05 + 0.06 * hash(i + 7)) * strength})` : rgb(pal.ink, (0.025 + 0.04 * hash(i + 7)) * strength);
        ctx.beginPath();
        ctx.roundRect(-size / 2, -size / 2, size, size, size * 0.26);
        ctx.fill();
        if (i % 4 === 0) {
          ctx.strokeStyle = warm ? `rgba(${ORANGE}, ${0.18 * strength})` : rgb(pal.ink, 0.1 * strength);
          ctx.lineWidth = 1;
          ctx.stroke();
        }
        ctx.restore();
      }
      for (let i = 0; i < DUST_COUNT; i++) {
        const speed = 6 + hash(i + 320) * 14;
        const y = (((hash(i + 300) * H - time * speed) % H) + H) % H;
        const x = hash(i) * W + Math.sin(time * 0.4 + i) * 10;
        // Every third mote carries a brand colour, so the whole story shares the logo's confetti.
        const tint = i % 3 === 0 ? DUST_TINTS[i % DUST_TINTS.length] : pal.ink;
        ctx.fillStyle = rgb(tint, (0.16 + 0.16 * Math.sin(time * 1.2 + i)) * strength);
        ctx.fillRect(x, y, 1.2 + hash(i + 340) * 1.8, 1.2 + hash(i + 340) * 1.8);
      }
    };

    const drawStars = (alpha: number, time: number, ink: RGB): void => {
      stars.forEach((s, i) => {
        ctx.fillStyle = rgb(ink, alpha * (0.25 + 0.35 * Math.sin(time * 1.4 + i)));
        ctx.fillRect(s.x * W, s.y * H, s.s, s.s);
      });
    };

    /** Glowing dots swarm around each figure while it counts, then follow it to its resting place in the background. */
    const drawNumberDots = (p: number, time: number): void => {
      const a = smooth(ramp(p, R.nums[0] - 0.008, R.nums[0] + 0.008)) * (1 - smooth(ramp(p, R.nums[1] - 0.006, R.nums[1] + 0.012)));
      if (a <= 0) return;
      const total = slams.length;
      const s = clamp(local(p, R.nums)) * total * 0.999;
      const i = Math.floor(s);
      const lt = s - i;
      const count = easeOut(ramp(lt, 0.02, 0.55));
      const pose = ACTIVE_POSES[i % ACTIVE_POSES.length];
      const prev = i > 0 ? NUMBER_SLOTS[(i - 1) % NUMBER_SLOTS.length] : pose;
      const slot = NUMBER_SLOTS[i % NUMBER_SLOTS.length];
      const arrive = smooth(ramp(lt, 0, 0.28));
      const park = smooth(ramp(lt, 0.86, 1));
      const fromX = lerp(prev[0], pose[0], arrive);
      const fromY = lerp(prev[1], pose[1], arrive);
      // The swarm sits on the empty side of the screen, holds a shape while the number counts, then melts into the next shape.
      const orbX = W / 2 - lerp(fromX, slot[0], park) * W * 1.25;
      const orbY = H / 2 - lerp(fromY, slot[1], park) * H * 0.6;
      const shapeFrom = NUMBER_SHAPES[i % NUMBER_SHAPES.length];
      const shapeTo = NUMBER_SHAPES[(i + 1) % NUMBER_SHAPES.length];
      const radius = Math.min(W, H) * (pose[0] === 0 ? 0.5 : 0.42);
      const frameState: DotFrame = {
        time,
        from: shapeFrom,
        to: shapeTo,
        morph: smooth(ramp(lt, 0.55, 0.98)),
        centerX: orbX,
        centerY: orbY,
        radius,
        alpha: a * (pose[0] === 0 ? 0.55 : 0.95),
        limit: Math.round(dotField.count * (0.35 + 0.65 * count)),
        wobble: 0.7,
        lift: true,
        pointer: null,
      };
      if (!light) dotField.draw(ctx, { ...frameState, time: time - 0.35, alpha: frameState.alpha * 0.28 });
      dotField.draw(ctx, frameState);
    };

    const drawDots = (p: number, time: number, ink: RGB): void => {
      const a = smooth(ramp(p, R.dots[0] - 0.01, R.dots[0] + 0.006)) * (1 - smooth(ramp(p, R.dots[1] - 0.004, R.dots[1] + 0.01)));
      if (a <= 0) return;
      drawStars(a, time, ink);
      const s = local(p, R.dots) * LAYOUT_ORDER.length * 0.999;
      const k = clamp(Math.floor(s), 0, LAYOUT_ORDER.length - 1);
      const f = s - k;
      const last = k >= LAYOUT_ORDER.length - 1;
      const radius = Math.min(W, H) * 0.44;
      const frameState: DotFrame = { time, from: LAYOUT_ORDER[k], to: LAYOUT_ORDER[Math.min(k + 1, LAYOUT_ORDER.length - 1)], morph: last ? 0 : smooth(ramp(f, 0.62, 1)), centerX: W / 2 + px * 12, centerY: H * 0.46 + py * 10, radius, alpha: a, limit: dotField.count, wobble: 0.55, lift: true, pointer: mouse ? { x: (mouse.x - (W / 2 + px * 12)) / radius, y: (mouse.y - (H * 0.46 + py * 10)) / radius } : null };
      dotField.draw(ctx, frameState);
      if (k === LAYOUT_ORDER.length - 1 || (k === LAYOUT_ORDER.length - 2 && f > 0.8)) {
        const la = last ? 1 : ramp(f, 0.8, 1);
        ctx.font = "12px ui-monospace, monospace";
        ctx.textAlign = "center";
        ctx.fillStyle = rgb(ink, 0.75 * la * a);
        labels.forEach((l) => ctx.fillText(`${l.name.replace(/-/g, " ")} · ${l.count.toLocaleString("en-US")}`, frameState.centerX + l.x * radius, frameState.centerY + l.y * radius));
      }
      picksRef.current.forEach((slug) => {
        const index = pickIndex[slug];
        if (index === undefined) return;
        const at = dotField.locate(frameState, index);
        const pulse = PICK_RING + Math.sin(time * 3) * 2;
        ctx.strokeStyle = `rgba(${ORANGE}, ${0.95 * a})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(at.x, at.y, pulse, 0, TAU);
        ctx.stroke();
        ctx.font = "600 12px ui-sans-serif, system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.fillStyle = rgb(ink, a);
        ctx.fillText(tools.find((t) => t.slug === slug)?.title ?? slug, at.x, at.y - pulse - 6);
      });
    };

    const ringProgress = (t: number, i: number): number => smooth(ramp(t, 0.04 + i * 0.045, 0.3 + i * 0.045));
    const spotShift = (): number => (W > 900 ? W * 0.06 : 0);

    const drawSpotlight = (t: number, time: number, ink: RGB): void => {
      const cx = W / 2 + spotShift();
      const cy = H / 2;
      const a = ramp(t, 0, 0.12) * (1 - ramp(t, 0.9, 1));
      const step = 44;
      for (let gy = step / 2; gy < H; gy += step) {
        for (let gx = step / 2; gx < W; gx += step) {
          const dist = Math.hypot(gx - cx, gy - cy);
          const wave = 0.5 + 0.5 * Math.sin(dist * 0.018 - time * 2.2);
          ctx.fillStyle = rgb(ink, (0.05 + 0.14 * wave) * a);
          ctx.beginPath();
          ctx.roundRect(gx - 2, gy - 2, 4, 4, 1.2);
          ctx.fill();
        }
      }
      RING_SLOTS.forEach((slot, i) => {
        const e = ringProgress(t, i);
        const tx = cx + slot.x * (W / 2) * e;
        const ty = cy + slot.y * (H / 2) * e;
        ctx.strokeStyle = `rgba(${ORANGE}, ${0.65 * e * a})`;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.quadraticCurveTo((cx + tx) / 2 + (ty - cy) * 0.18, (cy + ty) / 2 - (tx - cx) * 0.18, tx, ty);
        ctx.stroke();
      });
    };

    const drawReport = (t: number, time: number, ink: RGB): void => {
      const a = ramp(t, 0, 0.12) * (1 - ramp(t, 0.9, 1));
      const cx = W > 800 ? W * 0.72 : W / 2;
      const cy = H / 2;
      const maxR = Math.hypot(W, H) * 0.6;
      for (let k = 0; k < 6; k++) {
        const u = (time * 0.22 + k / 6 + t * 0.6) % 1;
        const r = u * maxR;
        ctx.strokeStyle = rgb(ink, (1 - u) * 0.5 * a);
        ctx.lineWidth = 1.5;
        squircle(cx - r, cy - r * 0.62, r * 2, r * 1.24);
        ctx.stroke();
      }
    };

    const burst = (x: number, y: number): void => {
      for (let i = 0; i < CONFETTI_COUNT; i++) {
        const a = Math.random() * TAU;
        const v = 4 + Math.random() * 9;
        particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 3, rot: Math.random() * TAU, vr: (Math.random() - 0.5) * 0.4, size: 5 + Math.random() * 9, color: CONFETTI_COLORS[i % CONFETTI_COLORS.length], life: 1 });
      }
    };
    const drawParticles = (dt: number): void => {
      for (let i = particles.length - 1; i >= 0; i--) {
        const q = particles[i];
        q.vy += 14 * dt;
        q.vx *= 0.985;
        q.x += q.vx * dt * 60;
        q.y += q.vy * dt * 60;
        q.rot += q.vr;
        q.life -= dt * 0.55;
        if (q.life <= 0) {
          particles.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.globalAlpha = clamp(q.life * 1.6);
        ctx.translate(q.x, q.y);
        ctx.rotate(q.rot);
        ctx.fillStyle = q.color;
        ctx.beginPath();
        ctx.roundRect(-q.size / 2, -q.size / 2, q.size, q.size, q.size * 0.3);
        ctx.fill();
        ctx.restore();
      }
    };

    const placeFlyer = (f: Flyer): void => {
      if (!f.el) return;
      const d = f.z - cam;
      if (d < NEAR || d > FAR) {
        f.el.style.opacity = "0";
        return;
      }
      const s = FOCUS / d;
      const o = ramp(d, NEAR, 1.4) * (1 - ramp(d, FAR - 2.5, FAR));
      const sx = W / 2 + (f.x / d) * (W / 2);
      const sy = H / 2 + (f.y / d) * (H / 2);
      const overText = sx < Math.min(680, W * 0.5) && sy > H * 0.48 && sy < H * 0.94;
      f.el.style.opacity = String(o * (overText ? 0.18 : 1));
      f.el.style.transform = `translate3d(${(f.x / d) * (W / 2) + px * 18}px, ${(f.y / d) * (H / 2) + py * 12}px, 0) translate(-50%, -50%) rotate(${f.tilt * (1 - o * 0.6)}deg) scale(${Math.min(s, 3.2)})`;
    };

    const update = (): void => {
      const raw = progress();
      const now = performance.now();
      const time = now / 1000;
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      // Quality guard: if frames keep taking too long, drop the costly extras until the machine keeps up again.
      frameMs += (dt * 1000 - frameMs) * 0.05;
      slowFrames = frameMs > SLOW_FRAME_MS ? slowFrames + 1 : Math.max(0, slowFrames - 2);
      if (slowFrames > SLOW_FRAMES_TO_LIGHTEN) light = true;
      else if (slowFrames === 0 && frameMs < FAST_FRAME_MS) light = false;
      ps = ps < 0 ? raw : ps + (raw - ps) * SMOOTH;
      if (Math.abs(raw - ps) < 1e-5) ps = raw;
      const p = ps;
      const prev = cam;
      cam += (p * DEPTH - cam) * CAM_TRAIL;
      const vel = cam - prev;
      const pal = paletteAt(p);
      stage.style.setProperty("--bg", rgb(pal.bg));
      stage.style.setProperty("--ink", rgb(pal.ink));
      stage.style.setProperty("--muted", rgb(pal.muted));
      stage.style.setProperty("--accent", rgb(pal.accent));
      const dark = 1 - (0.2126 * pal.bg[0] + 0.7152 * pal.bg[1] + 0.0722 * pal.bg[2]) / 255;
      stage.dataset.tone = dark > 0.5 ? "dark" : "light";
      stage.dataset.tone = dark > 0.5 ? "dark" : "light";
      stage.style.setProperty("--glass", `rgba(255, 255, 255, ${lerp(0.62, 0.09, dark).toFixed(3)})`);
      stage.style.setProperty("--glass-line", `rgba(255, 255, 255, ${lerp(0.75, 0.16, dark).toFixed(3)})`);

      ctx.clearRect(0, 0, W, H);
      if (dark > 0.5) {
        const wash = ctx.createRadialGradient(W / 2, H * 0.55, 0, W / 2, H * 0.55, Math.max(W, H) * 0.7);
        wash.addColorStop(0, `rgba(${ORANGE}, ${0.1 * dark})`);
        wash.addColorStop(1, `rgba(${ORANGE}, 0)`);
        ctx.fillStyle = wash;
        ctx.fillRect(0, 0, W, H);
      }
      drawAmbient(time, (p < 0.06 ? 1 : 0.6) * (1 - smooth(ramp(p, 0.4, 0.42)) * 0.3), pal, dark);
      if (p < 0.06) drawHero(p, time);
      const tunnelA = smooth(ramp(p, 0.045, 0.07)) * (1 - smooth(ramp(p, 0.385, 0.4)));
      if (tunnelA > 0) drawTunnel(p, vel, tunnelA, pal.ink);
      drawDots(p, time, pal.ink);
      drawNumberDots(p, time);
      if (near(p, R.cal)) drawStars(ramp(local(p, R.cal), 0, 0.1) * (1 - ramp(local(p, R.cal), 0.9, 1)), time, pal.ink);
      if (near(p, R.spot)) drawSpotlight(local(p, R.spot), time, pal.ink);
      if (near(p, R.report)) drawReport(local(p, R.report), time, pal.ink);

      flyers.forEach(placeFlyer);
      fadeText("hero", p, -1, 0.03);
      fadeText("year", p, R.year[0], R.year[1]);
      fadeText("moves", p, R.moves[0], R.moves[1]);
      fadeText("news", p, R.news[0], R.news[1]);
      const dotSpan = (R.dots[1] - R.dots[0]) / 4;
      for (let i = 0; i < 4; i++) fadeText(`dot${i}`, p, R.dots[0] + dotSpan * i + (i === 0 ? 0 : 0.004), R.dots[0] + dotSpan * (i + 1));
      fadeText("cal", p, R.cal[0], R.cal[1]);
      fadeText("search", p, R.search[0], R.search[1]);
      fadeText("spot", p, R.spot[0], R.spot[1]);
      fadeText("report", p, R.report[0], R.report[1]);
      fadeText("ring", p, R.ring[0], R.ring[1]);

      const [c0, c1] = R.chapters;
      const slot = (c1 - c0) / chapters.length;
      chapterEls.forEach((el, i) => {
        const t = (p - (c0 + slot * i)) / slot;
        const into = t < 0 ? 0 : smooth(ramp(t, 0, 0.18));
        const out = t > 1 ? 0 : smooth(1 - ramp(t, 0.82, 1));
        const o = Math.min(into, out);
        el.style.opacity = String(o);
        el.style.visibility = o > 0.001 ? "visible" : "hidden";
        el.style.transform = `translate3d(0, ${(1 - into) * 36 - (1 - out) * 44}px, 0) scale(${1 - (1 - into) * 0.04 + (1 - out) * 0.05})`;
        const morph = ramp(t, 0.36, 0.64);
        const before = el.querySelector<HTMLElement>("[data-before]");
        const after = el.querySelector<HTMLElement>("[data-after]");
        if (before) {
          before.style.opacity = String(1 - morph);
          before.style.filter = `blur(${morph * 14}px)`;
          before.style.transform = `scale(${1 - morph * 0.2})`;
        }
        if (after) {
          after.style.opacity = String(morph);
          after.style.filter = `blur(${(1 - morph) * 14}px)`;
          after.style.transform = `scale(${1.2 - morph * 0.2})`;
        }
      });

      // Growth: the months build up bar by bar while the total rolls up, then the year lands as one number.
      const tg = showPanel("growth", p, R.growth);
      if (near(p, R.growth)) {
        const build = ramp(tg, 0.06, 0.82);
        const reveal = build * growth.length;
        gBars.forEach((bar, i) => {
          const f = smooth(clamp(reveal - i));
          bar.style.transform = `scaleY(${(Number(bar.dataset.h) * f).toFixed(4)})`;
        });
        const at = Math.min(growth.length - 1, Math.floor(reveal));
        const frac = clamp(reveal - at);
        const prevTotal = at > 0 ? growth[at - 1].total : 0;
        const rolled = prevTotal + (growth[at].total - prevTotal) * smooth(frac);
        if (gTotal) gTotal.textContent = Math.round(rolled).toLocaleString("en-US");
        if (gMonth) gMonth.textContent = growth[at].label;
        if (gYear) gYear.style.opacity = String(smooth(ramp(tg, 0.84, 0.96)));
      }

      // Numbers: each figure slams in, rolls up to its value and throws confetti.
      const tn = showPanel("nums", p, R.nums);
      // Zoom out: the numbers pull away into the distance as the dashboard of UI icons rushes up to meet them.
      const numsOut = smooth(1 - ramp(p, R.nums[1] - 0.012, R.nums[1] + 0.014));
      if (panels.nums && p > R.nums[1] - 0.02 && p < R.nums[1] + 0.03) panels.nums.style.transform = `scale(${(0.55 + 0.45 * numsOut).toFixed(3)})`;
      if (near(p, R.nums)) {
        numEls.forEach((el, i) => {
          const lt = tn * numEls.length - i;
          // After its moment each figure shrinks and drifts to its own spot in the background, so the screen fills with the year's numbers.
          const park = smooth(ramp(lt, 0.86, 1.3));
          const o = ramp(lt, 0, 0.12) * (1 - park * (1 - PARKED_OPACITY));
          el.style.opacity = String(o);
          el.style.visibility = o > 0 ? "visible" : "hidden";
          const slot = NUMBER_SLOTS[i % NUMBER_SLOTS.length];
          const floatX = Math.sin(time * 0.45 + i * 1.7) * 9 * park;
          const floatY = Math.cos(time * 0.38 + i * 2.3) * 11 * park;
          const enterT = smooth(ramp(lt, 0, 0.18));
          const enter = 1 + 0.35 * (1 - enterT);
          const pose = ACTIVE_POSES[i % ACTIVE_POSES.length];
          // Slide in from the side it will stand on, hold, then glide to its resting spot.
          const slideX = pose[0] === 0 ? 0 : pose[0] * W * 1.1 * (1 - enterT);
          const px = pose[0] * W * (1 - park) + slot[0] * W * park + slideX + floatX;
          const py = pose[1] * H * (1 - park) + slot[1] * H * park + floatY;
          el.style.transform = `translate3d(${px.toFixed(1)}px, ${py.toFixed(1)}px, 0) scale(${(enter * (1 - park * (1 - PARKED_SCALE))).toFixed(3)})`;
          const valueEl = el.querySelector<HTMLElement>("[data-num-value]");
          if (valueEl) valueEl.textContent = Math.round(slams[i].value * easeOut(ramp(lt, 0.02, 0.55))).toLocaleString("en-US") + (slams[i].suffix ?? "");
          if (lt > 0.12 && lt < 0.9 && !fired[i]) {
            fired[i] = true;
            burst(W / 2, H * 0.44);
          }
          if (lt < 0.02 || lt > 1) fired[i] = false;
        });
      }

      // UI icons: glyphs snap into a grid of glass tiles, then a wave restyles every tile through the looks.
      const tu = showPanel("ui", p, R.ui);
      const uiIn = smooth(ramp(p, R.ui[0] - 0.014, R.ui[0] + 0.012));
      if (panels.ui && p > R.ui[0] - 0.02 && p < R.ui[0] + 0.03) panels.ui.style.transform = `scale(${(1 + 0.7 * (1 - uiIn)).toFixed(3)})`;
      if (p > R.ui[0] - 0.04 && !uPreloaded) {
        uPreloaded = true;
        utiles.forEach((tile) => ui.looks.forEach((look) => {
          new Image().src = `/ui/${tile.dataset.utile}/${look}.svg`;
        }));
      }
      if (near(p, R.ui) && ugrid) {
        if (uOffsets.length !== utiles.length) {
          const box = ugrid.getBoundingClientRect();
          uOffsets = utiles.map((t) => ({ x: t.offsetLeft + t.offsetWidth / 2 - box.width / 2, y: t.offsetTop + t.offsetHeight / 2 - box.height / 2 }));
        }
        const looksCount = ui.looks.length;
        const phase = ramp(tu, 0.22, 0.88) * (looksCount + 1.4);
        utiles.forEach((tile, i) => {
          const stagger = hash(i + 61) * 0.3;
          const e = smooth(ramp(tu, stagger * 0.5, 0.2 + stagger * 0.5));
          const diag = ((i % 8) + Math.floor(i / 8)) / 12;
          const raw = phase - diag * 1.3;
          const idx = clamp(Math.floor(raw), 0, looksCount - 1);
          const bump = raw > 0 && raw < looksCount ? Math.max(0, 1 - (raw - Math.floor(raw)) * 3.2) * 0.2 : 0;
          if (uLast[i] !== idx) {
            uLast[i] = idx;
            uimgs[i].src = `/ui/${tile.dataset.utile}/${ui.looks[idx]}.svg`;
          }
          const o = uOffsets[i];
          tile.style.opacity = String(e);
          tile.style.transform = `translate3d(${-o.x * (1 - e)}px, ${-o.y * (1 - e)}px, 0) rotate(${(1 - e) * (hash(i + 3) - 0.5) * 140}deg) scale(${0.25 + 0.75 * e + bump})`;
        });
        const lead = clamp(Math.floor(phase), 0, looksCount - 1);
        ulooks.forEach((chip, j) => {
          chip.dataset.on = String(j === lead);
        });
        if (ubValue) ubValue.textContent = Math.round(ui.total * easeOut(ramp(tu, 0.05, 0.5))).toLocaleString("en-US");
      }

      // Calendar: squares light up left to right.
      const tc = showPanel("cal", p, R.cal);
      if (near(p, R.cal)) {
        // Days light up in a slow sweep, each popping as it arrives, while the date and the running total keep pace.
        const reveal = ramp(tc, 0.08, 0.8);
        const lit = reveal * cells.length;
        cells.forEach((c, i) => {
          const v = clamp(lit - i, 0, 1);
          c.style.opacity = String(v);
          c.style.scale = (0.3 + 0.7 * smooth(v) + (v > 0 && v < 1 ? 0.5 * (1 - v) : 0)).toFixed(3);
        });
        const head = clamp(Math.floor(lit), 0, calCum.length - 1);
        if (calTotal) calTotal.textContent = (calCum[head] ?? 0).toLocaleString("en-US");
        if (calDate) calDate.textContent = new Date(`${calendar.startIso}T00:00:00Z`).getTime() > 0 ? new Date(new Date(`${calendar.startIso}T00:00:00Z`).getTime() + head * 86_400_000).toLocaleDateString("en-US", { month: "long", day: "numeric", timeZone: "UTC" }) : "";
        if (busiest) busiest.style.opacity = String(ramp(tc, 0.75, 0.9));
      }

      // Search: each query types out, then its real results pop in.
      const ts = showPanel("search", p, R.search);
      if (near(p, R.search) && typed && countEl) {
        const q = clamp(Math.floor(ts * searches.length), 0, searches.length - 1);
        const tq = ts * searches.length - q;
        const query = searches[q].query;
        const n = Math.ceil(ramp(tq, 0.05, 0.36) * query.length);
        typed.textContent = query.slice(0, n);
        const skel = 0.55 * smooth(ramp(tq, 0.04, 0.18)) * (1 - smooth(ramp(tq, 0.4, 0.52)));
        skels.forEach((el) => {
          el.style.opacity = String(skel);
        });
        countEl.textContent = n >= query.length ? `${searches[q].total.toLocaleString("en-US")} found` : "";
        results.forEach((el) => {
          const j = Number(el.dataset.j);
          const on = Number(el.dataset.qi) === q ? smooth(ramp(tq, 0.4 + j * 0.028, 0.56 + j * 0.028)) * (1 - ramp(tq, 0.96, 1)) : 0;
          el.style.opacity = String(on);
          el.style.transform = `translate3d(0, ${(1 - on) * -90}px, 0) scale(${0.55 + 0.45 * on})`;
        });
      }

      // Spotlight: the centre card grows, ring cards fly out from behind it.
      const tp = showPanel("spot", p, R.spot);
      if (near(p, R.spot)) {
        const cz = smooth(ramp(tp, 0, 0.3));
        if (center) {
          center.style.opacity = String(cz);
          center.style.transform = `translate(calc(-50% + ${spotShift()}px), -50%) scale(${0.55 + 0.45 * cz}) rotateX(${py * -4}deg) rotateY(${px * 5}deg)`;
        }
        if (hl) hl.style.opacity = String(0.35 + 0.65 * ramp(tp, 0.45, 0.6));
        rings.forEach((el, i) => {
          const e = ringProgress(tp, i);
          const slotPos = RING_SLOTS[i];
          el.style.opacity = String(e);
          el.style.transform = `translate3d(${slotPos.x * (W / 2) * e + spotShift() + px * 10 * (i % 2 ? 1 : -1)}px, ${slotPos.y * (H / 2) * e}px, 0) translate(-50%, -50%) rotate(${slotPos.tilt * e}deg) scale(${0.3 + 0.7 * e})`;
        });
      }

      // Report: a tilted issue card types its title.
      const tr = showPanel("report", p, R.report);
      if (near(p, R.report)) {
        if (reportTyped) reportTyped.textContent = REPORT_TITLE.slice(0, Math.ceil(ramp(tr, 0.12, 0.6) * REPORT_TITLE.length));
        if (reportCard) reportCard.style.transform = `perspective(900px) rotateY(${-10 + tr * 10}deg) rotateX(${4 - tr * 4 + py * -3}deg) rotateZ(${-2 + tr * 2}deg)`;
      }

      // Carousel: a ring of cards turns, each one flips from the old mark to the new as it faces you.
      const tl = showPanel("ring", p, R.ring);
      if (near(p, R.ring) && orbit) {
        const spin = tl * 360 * 0.92;
        // Wide enough that neighbouring cards never touch, whatever the card width or count.
        const cardW = cards[0]?.offsetWidth ?? 208;
        const radiusPx = Math.max(Math.min(W * 0.36, 520), (cardW * CAROUSEL_GAP) / (2 * Math.tan(Math.PI / Math.max(cards.length, 3))));
        orbit.style.transform = `translateZ(-${radiusPx}px) rotateX(-9deg) rotateY(${px * 6}deg)`;
        cards.forEach((card, i) => {
          const angle = (i / cards.length) * 360 - spin;
          const wrapped = ((((angle + 180) % 360) + 360) % 360) - 180;
          const facing = Math.abs(wrapped);
          const flip = smooth(clamp((58 - facing) / 28));
          card.style.transform = `translate(-50%, -50%) rotateY(${angle}deg) translateZ(${radiusPx}px)`;
          card.style.opacity = String(1 - ramp(facing, 80, 112));
          const inner = card.querySelector<HTMLElement>("[data-flip]");
          if (inner) inner.style.transform = `rotateY(${180 * (1 - flip)}deg)`;
        });
      }

      drawParticles(dt);

      const rect = track.getBoundingClientRect();
      const live = rect.bottom > 0 && rect.top < H;
      if (live || Math.abs(raw - ps) > 1e-4 || Math.abs(p * DEPTH - cam) > 0.0005) frame = requestAnimationFrame(update);
      else frame = 0;
    };

    function kick(): void {
      if (!frame) frame = requestAnimationFrame(update);
    }

    resize();
    window.addEventListener("scroll", kick, { passive: true });
    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", onPointer, { passive: true });
    return () => {
      window.removeEventListener("scroll", kick);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onPointer);
      cancelAnimationFrame(frame);
    };
  }, [chapters.length, layout, still, dots, searches, tools, pickIndex, slams, growth, calendar.counts, calendar.startIso, ui.total, ui.looks]);

  if (still) return <StillStory stats={stats} chapters={chapters} moves={moves} news={news} />;

  const text = "pointer-events-none absolute bottom-[14%] start-6 z-10 max-w-md opacity-0 sm:start-24";
  const kicker = "font-mono text-xs tracking-widest text-[var(--accent)]";
  const h2 = "mt-2 text-4xl leading-tight font-bold tracking-tight text-[var(--ink)] sm:text-5xl";
  const sub = "mt-4 text-[var(--muted)]";
  const dotCaptions = [
    ["Every dot is an icon.", `All ${stats.total.toLocaleString("en-US")} of them, each in its own brand colour. Yours are ringed.`],
    ["By the month they arrived.", "The dense core is launch day. Every arm after it is a month."],
    ["By colour.", "Hues around the ring. Blacks, whites and greys gather in the middle."],
    ["By collection.", "Brands, auth badges, AWS, Azure, flags, community, Google Cloud and Kubernetes."],
  ];
  const chip = (on: boolean): string => `flex items-center gap-2 rounded-full border px-3 py-1.5 text-sm backdrop-blur-md transition ${on ? "border-orange-500 bg-orange-500 text-neutral-950" : "border-[var(--glass-line)] bg-[var(--glass)] text-[var(--ink)] hover:border-orange-400"}`;

  return (
    <div ref={trackRef} className="relative h-[5100vh]">
      <div data-tone="dark" className="group/stage sticky top-0 h-dvh w-full overflow-hidden bg-[var(--bg)] [--accent:#fb923c] [--bg:#07080c] [--ink:#fbf8f4] [--muted:#b0aaa2]">
        <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" aria-hidden="true" />

        <div className="absolute inset-0" aria-hidden="true">
          {wall.map((logo, i) => (
            <div key={`${logo.src}-${i}`} data-fly="" className="absolute top-1/2 left-1/2 opacity-0 will-change-transform">
              <div className={`flex h-24 w-24 items-center justify-center rounded-[1.6rem] p-5 shadow-sm ring-1 ring-black/5 ${logo.tile}`}>
                <img src={logo.src} alt="" className="h-full w-full object-contain drop-shadow-[0_5px_12px_rgba(0,0,0,0.45)]" />
              </div>
            </div>
          ))}
          {moves.map((move) => (
            <div key={move.title} data-fly="" className="absolute top-1/2 left-1/2 w-72 opacity-0 will-change-transform">
              <div className="flex items-center gap-4 rounded-3xl p-4 border border-[var(--glass-line)] bg-[var(--glass)] shadow-[inset_0_1px_0_rgba(255,255,255,0.55),0_24px_60px_-24px_rgba(10,10,10,0.45)]">
                <div className={`flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl p-3 ${move.logo.tile}`}>
                  <img src={move.logo.src} alt="" className="h-full w-full object-contain drop-shadow-[0_5px_12px_rgba(0,0,0,0.45)]" />
                </div>
                <div>
                  <p className="font-semibold text-[var(--ink)]">{move.title} <span className="text-xs font-normal text-neutral-500">{move.date}</span>{yours.has(move.slug) ? <span className="ms-2 rounded-full bg-orange-500 px-2 py-0.5 text-[10px] font-semibold text-neutral-950">yours</span> : null}</p>
                  <p className="text-sm text-[var(--muted)]">{move.note}</p>
                </div>
              </div>
            </div>
          ))}
          {news.map((item) => (
            <div key={item.title} data-fly="" className="absolute top-1/2 left-1/2 w-80 opacity-0 will-change-transform">
              <div className="rounded-3xl p-5 border border-[var(--glass-line)] bg-[var(--glass)] shadow-[inset_0_1px_0_rgba(255,255,255,0.55),0_24px_60px_-24px_rgba(10,10,10,0.45)]">
                <p className="font-mono text-[11px] tracking-wide text-[var(--accent)] uppercase">{item.tag} · {item.date}</p>
                <p className="mt-2 text-lg font-semibold text-[var(--ink)]">{item.title}</p>
                <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">{item.takeaway}</p>
              </div>
            </div>
          ))}
        </div>

        {chapters.map((c) => (
          <section key={c.id} data-chapter="" aria-label={c.title} className="invisible absolute inset-0 z-10 flex flex-col items-center justify-center px-6 text-center opacity-0">
            <p className="font-mono text-xs tracking-widest text-[var(--accent)] uppercase">{c.date}{c.reported ? " · reported" : ""}{yours.has(c.id) ? " · one of your tools" : ""}</p>
            <h3 className="mt-3 text-4xl font-bold tracking-tight text-[var(--ink)] sm:text-6xl">{c.title}</h3>
            <div className="relative mt-8 h-56 w-56 sm:h-72 sm:w-72">
              <div data-before className="absolute inset-0">
                <div className={`flex h-full w-full items-center justify-center rounded-[2.2rem] p-8 shadow-xl ring-1 ring-black/5 ${c.before.tile}`}>
                  <img src={c.before.src} alt={c.before.alt} className="h-full w-full object-contain drop-shadow-[0_5px_12px_rgba(0,0,0,0.45)]" />
                </div>
              </div>
              <div data-after className="absolute inset-0 opacity-0">
                <div className={`flex h-full w-full items-center justify-center rounded-[2.2rem] p-8 shadow-xl ring-1 ring-black/5 ${c.after.tile}`}>
                  <img src={c.after.src} alt={c.after.alt} className="h-full w-full object-contain drop-shadow-[0_5px_12px_rgba(0,0,0,0.45)]" />
                </div>
              </div>
            </div>
            <p className="mt-8 max-w-md text-base leading-relaxed text-[var(--muted)]">{c.note}</p>
          </section>
        ))}

        <SpotlightPanel data={spotlight} />
        <SearchPanel searches={searches} />
        <GrowthPanel months={growth} year={stats.total} />
        <NumbersPanel slams={slams} />
        <UiBurstPanel data={ui} />
        <CalendarPanel data={calendar} />
        <ReportPanel />
        <CarouselPanel pairs={archive} />

        <div data-text="hero" className="absolute inset-x-0 bottom-[10%] z-10 px-6 sm:bottom-[14%] sm:px-24">
          <p className="font-mono text-xs tracking-widest text-[var(--muted)]">{greeting}. <BrandName />, year one</p>
          <h1 className="mt-3 text-5xl leading-[1.02] font-bold tracking-tighter text-[var(--ink)] sm:text-8xl">
            2026 in<br />
            <span className="mt-1 inline-block rounded-2xl bg-orange-500 px-3 text-[#0a0a0a]">review.</span>
          </h1>
          <p className="mt-5 max-w-md text-base text-[var(--muted)] sm:text-lg">What do you build with? Pick a few and we will thread them through the story.</p>
          <div className="mt-4 flex max-w-xl flex-wrap gap-2">
            {tools.map((t) => (
              <button key={t.slug} type="button" aria-pressed={yours.has(t.slug)} onClick={() => picks.toggle(t.slug)} className={chip(yours.has(t.slug))}>
                <img src={t.logo.src} alt="" className="h-4 w-4 object-contain" />
                {t.title}
              </button>
            ))}
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <input value={picks.name} onChange={(e) => picks.setName(e.target.value)} placeholder="Your name or @handle (optional)" maxLength={32} aria-label="Your name or handle" autoComplete="off" data-form-type="other" data-lpignore="true" suppressHydrationWarning className="w-64 rounded-full border border-[var(--glass-line)] bg-[var(--glass)] px-4 py-2 text-sm text-[var(--ink)] outline-none backdrop-blur-md placeholder:text-[var(--muted)] focus:border-orange-500" />
            <button type="button" onClick={() => { trackRecapPicks(picks.tools, picks.name.length > 0); setPlaying(true); }} className="rounded-full bg-orange-500 px-5 py-2 text-sm font-semibold text-neutral-950 shadow-[0_10px_40px_-10px_rgba(249,115,22,0.8)] hover:bg-orange-400">Watch it for me</button>
          </div>
        </div>
        <div data-text="year" className={text}>
          <p className={kicker}>01</p>
          <h2 className={h2}>{picks.name ? `${picks.name}, ` : ""}{stats.total.toLocaleString("en-US")} icons.<br />{stats.variants.toLocaleString("en-US")} variants.</h2>
          <p className={sub}>Everything we have collected since March, falling past.</p>
        </div>
        <div data-text="moves" className={text}>
          <p className={kicker}>03</p>
          <h2 className={h2}>Also on the move.</h2>
        </div>
        <div data-text="news" className={text}>
          <p className={kicker}>04</p>
          <h2 className={h2}>Around the icon world.</h2>
        </div>
        {dotCaptions.map(([title, body], i) => (
          <div key={title} data-text={`dot${i}`} className={text}>
            <p className={kicker}>05</p>
            <h2 className={h2}>{title}</h2>
            <p className={sub}>{body}</p>
          </div>
        ))}
        <div data-text="cal" className={`${text} !bottom-[10%]`}>
          <p className={kicker}>08</p>
          <h2 className={h2}>Every day we shipped.</h2>
          <p className={sub}>Each square is a day since March. Brighter means more icons.</p>
        </div>
        <div data-text="search" className={`${text} !bottom-auto top-[22%]`}>
          <p className={kicker}>09</p>
          <h2 className={h2}>Search it like a developer.</h2>
          <p className={sub}>{first ? "The last query is one of your tools." : "Type a name, get the mark."} Real queries, real results.</p>
        </div>
        <div data-text="spot" className={`${text} !bottom-[8%]`}>
          <p className={kicker}>10</p>
          <h2 className={h2}>Every icon is documented.</h2>
          <p className={sub}>Variants, licence, lineage and the request that started it.{first ? " This one is yours." : ""}</p>
        </div>
        <div data-text="report" className={`${text} !bottom-[18%]`}>
          <p className={kicker}>11</p>
          <h2 className={h2}>Spot an outdated logo?</h2>
          <p className={sub}>Open an issue. If it changed, it ships.</p>
        </div>
        <div data-text="ring" className={`${text} !bottom-[6%]`}>
          <p className={kicker}>12</p>
          <h2 className={h2}>Old mark. New mark.</h2>
          <p className={sub}>Every logo we refreshed this year, flipping as it turns to face you.</p>
        </div>

        <header className="absolute inset-x-0 top-0 z-20 flex items-center justify-between px-6 py-5 sm:px-10">
          <Link href="/" aria-label="theSVG by GLINR Studios, home" className="flex items-center gap-2.5 text-[var(--ink)]">
            <BrandMark orange className="size-9" />
            <span className="flex flex-col">
              <span className="text-[22px] leading-[0.9] font-extrabold tracking-tight">the<span className="text-orange-500">SVG</span></span>
              <span className="mt-1 flex items-center gap-1.5 text-[10px] leading-none text-[var(--muted)]">
                by
                <img src="/icons/glinr/wordmark-dark.svg" alt="GLINR Studios" width={91} height={14} className="hidden h-[13px] w-auto group-data-[tone=dark]/stage:block" />
                <img src="/icons/glinr/wordmark-light.svg" alt="GLINR Studios" width={91} height={14} className="block h-[13px] w-auto group-data-[tone=dark]/stage:hidden" />
              </span>
            </span>
          </Link>
          <nav className="flex items-center gap-5 text-sm text-[var(--muted)]">
            <ViewPill />
            <Link href="/" className="hover:text-[var(--ink)]">Browse icons</Link>
            <a href="#share" className="hover:text-[var(--ink)]">Share</a>
            <a href="#sources" className="hover:text-[var(--ink)]">Sources</a>
          </nav>
        </header>

        {cue ? (
          <button type="button" onClick={() => goScene(1)} className="absolute bottom-7 left-1/2 z-20 flex -translate-x-1/2 items-center gap-2 rounded-full border border-[var(--glass-line)] bg-[var(--glass)] px-4 py-2 text-xs font-medium text-[var(--ink)] shadow-[inset_0_1px_0_rgba(255,255,255,0.4),0_14px_40px_-16px_rgba(0,0,0,0.6)] backdrop-blur-xl transition hover:-translate-y-0.5 hover:border-orange-400">
            {cue}
            <UiGlyph name="arrow-right" className="size-3.5" plain />
          </button>
        ) : null}
        <MusicChip music={music} />
        <ViewBubble />
        <Transport
          scenes={SCENES}
          open={dockOpen}
          onHover={(h) => {
            dockHover.current = h;
            if (h) openDock(DOCK_HOVER_HOLD_MS);
          }}
          active={active}
          playing={playing}
          reverse={reverse}
          rate={rate}
          onPlayToggle={() => {
            setPlaying((v) => !v);
            openDock();
          }}
          onPrev={() => goScene(-1)}
          onNext={() => goScene(1)}
          onStart={toStart}
          onEnd={toEnd}
          onReverse={toggleReverse}
          onRate={setRate}
          onSeek={(f) => {
            setPlaying(false);
            jumpTo(f);
          }}
          onJump={(i) => {
            setPlaying(false);
            jumpTo(SCENES[i].at);
          }}
          music={{ playing: music.playing, volume: music.volume, onToggle: music.toggle, onVolume: music.setVolume }}
        />
      </div>
    </div>
  );
}

/** Reduced motion: the same story as a plain readable page, no scene. */
function StillStory({ stats, chapters, moves, news }: Pick<FallSceneProps, "stats" | "chapters" | "moves" | "news">) {
  return (
    <div className="mx-auto max-w-3xl space-y-16 px-6 py-24">
      <header>
        <p className="font-mono text-xs tracking-widest text-neutral-500">theSVG, year one</p>
        <h1 className="mt-3 text-6xl font-bold tracking-tighter">2026 in review.</h1>
        <p className="mt-4 text-lg text-neutral-600">{stats.total.toLocaleString("en-US")} icons and {stats.variants.toLocaleString("en-US")} variants, and the logos that moved this year.</p>
      </header>
      <section aria-label="The marks that moved" className="space-y-10">
        {chapters.map((c) => (
          <article key={c.id}>
            <h2 className="text-2xl font-bold">{c.title} <span className="text-sm font-normal text-neutral-500">{c.date}{c.reported ? " · reported" : ""}</span></h2>
            <div className="mt-4 flex items-center gap-4">
              <div className={`flex h-24 w-24 items-center justify-center rounded-2xl p-4 ${c.before.tile}`}><img src={c.before.src} alt={c.before.alt} className="h-full w-full object-contain drop-shadow-[0_5px_12px_rgba(0,0,0,0.45)]" /></div>
              <span aria-hidden="true">&rarr;</span>
              <div className={`flex h-24 w-24 items-center justify-center rounded-2xl p-4 ${c.after.tile}`}><img src={c.after.src} alt={c.after.alt} className="h-full w-full object-contain drop-shadow-[0_5px_12px_rgba(0,0,0,0.45)]" /></div>
            </div>
            <p className="mt-3 text-neutral-600">{c.note}</p>
          </article>
        ))}
      </section>
      <section aria-label="Also on the move">
        <h2 className="text-2xl font-bold">Also on the move</h2>
        <ul className="mt-4 space-y-2 text-neutral-600">{moves.map((m) => <li key={m.title}><strong className="text-neutral-900">{m.title}</strong> ({m.date}): {m.note}</li>)}</ul>
      </section>
      <section aria-label="Around the icon world">
        <h2 className="text-2xl font-bold">Around the icon world</h2>
        <ul className="mt-4 space-y-3 text-neutral-600">{news.map((n) => <li key={n.title}><strong className="text-neutral-900">{n.title}</strong> ({n.tag}, {n.date}): {n.takeaway}</li>)}</ul>
      </section>
    </div>
  );
}
