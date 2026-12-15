"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useSyncExternalStore } from "react";
import { createDotField, type DotInput } from "./dot-field";
import {
  CalendarPanel,
  ClothesPanel,
  RING_SLOTS,
  ReportPanel,
  SearchPanel,
  SpotlightPanel,
  type ArchivePair,
  type CalendarPanelData,
  type SearchPanelData,
  type SpotlightData,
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
}

type Range = readonly [number, number];

/** Share of the total scroll each scene owns. The order is the story. */
const R = {
  hero: [0, 0.05],
  year: [0.065, 0.12],
  chapters: [0.12, 0.33],
  moves: [0.33, 0.41],
  news: [0.41, 0.5],
  dots: [0.52, 0.64],
  cal: [0.65, 0.72],
  search: [0.73, 0.8],
  spot: [0.81, 0.89],
  report: [0.9, 0.95],
  cloth: [0.95, 1],
} as const satisfies Record<string, Range>;

const DEPTH = 230;
const FOCUS = 3;
const NEAR = 0.5;
const FAR = 6.5;
const EASE = 0.085;
const FRAME_GAP = 1.4;
const FRAME_COUNT = 12;
const LINE_COUNT = 80;
const STAR_COUNT = 110;
const MAX_DPR = 2;
const HERO_DOT_LIMIT = 4200;
const TAU = Math.PI * 2;

type RGB = readonly [number, number, number];
interface Palette {
  bg: RGB;
  ink: RGB;
  muted: RGB;
  accent: RGB;
}
const PALETTES: Palette[] = [
  { bg: [245, 243, 239], ink: [17, 17, 17], muted: [107, 103, 96], accent: [234, 88, 12] },
  { bg: [11, 18, 38], ink: [240, 242, 248], muted: [148, 158, 184], accent: [255, 138, 61] },
  { bg: [233, 225, 211], ink: [17, 17, 17], muted: [107, 98, 86], accent: [234, 88, 12] },
  { bg: [255, 140, 66], ink: [26, 16, 8], muted: [92, 46, 10], accent: [26, 16, 8] },
  { bg: [90, 36, 21], ink: [250, 240, 230], muted: [214, 178, 160], accent: [255, 138, 61] },
];
/** Scroll positions where the palette hands over to the next one. */
const PALETTE_EDGES = [0.505, 0.725, 0.895, 0.945];
const PALETTE_BLEND = 0.012;

const clamp = (v: number, lo = 0, hi = 1): number => Math.min(hi, Math.max(lo, v));
const ramp = (v: number, a: number, b: number): number => clamp((v - a) / (b - a));
const smooth = (t: number): number => t * t * (3 - 2 * t);
const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
const hash = (n: number): number => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};
const rgb = (c: RGB, a = 1): string => `rgba(${Math.round(c[0])}, ${Math.round(c[1])}, ${Math.round(c[2])}, ${a})`;
const mixRgb = (a: RGB, b: RGB, t: number): RGB => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const inside = (p: number, r: Range): boolean => p >= r[0] && p <= r[1];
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

const MOTION_QUERY = "(prefers-reduced-motion: reduce)";
const motionReduced = (): boolean => window.matchMedia(MOTION_QUERY).matches;
const subscribeMotion = (notify: () => void): (() => void) => {
  const mq = window.matchMedia(MOTION_QUERY);
  mq.addEventListener("change", notify);
  return () => mq.removeEventListener("change", notify);
};

type Flyer = { el: HTMLElement | null; z: number; x: number; y: number; tilt: number };
const ORANGE = "255, 106, 0";
const REPORT_TITLE = "Icon update: support mono for C# (csharp)";

export function FallScene(props: Readonly<FallSceneProps>) {
  const { stats, wall, chapters, moves, news, dots, calendar, searches, spotlight, archive } = props;
  const trackRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const still = useSyncExternalStore(subscribeMotion, motionReduced, () => false);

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
    const cells = all("[data-cell]");
    const busiest = one("[data-busiest]");
    const reportCard = one("[data-report-card]");
    const reportTyped = one("[data-r-typed]");
    const pols = all("[data-pol]");
    const strings = all("[data-string]");
    const lineEls = all("[data-line]");
    const dotField = createDotField(dots);
    const labels = dotField.clusterLabels();
    const lines = Array.from({ length: LINE_COUNT }, (_, i) => ({ a: hash(i + 40) * TAU, r: hash(i + 90) }));
    const stars = Array.from({ length: STAR_COUNT }, (_, i) => ({ x: hash(i + 200), y: hash(i + 300), s: 0.6 + hash(i + 400) * 1.2 }));

    let W = 0;
    let H = 0;
    let dpr = 1;
    let cam = 0;
    let frame = 0;
    let px = 0;
    let py = 0;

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
      px = (e.clientX / window.innerWidth - 0.5) * 2;
      py = (e.clientY / window.innerHeight - 0.5) * 2;
      kick();
    };

    const showPanel = (key: string, p: number, r: Range): number => {
      const el = panels[key];
      if (!el) return 0;
      const t = local(p, r);
      const o = inside(p, r) ? ramp(t, 0, 0.1) * (1 - ramp(t, 0.9, 1)) : 0;
      el.style.opacity = String(o);
      el.style.visibility = o > 0 ? "visible" : "hidden";
      return t;
    };
    const fadeText = (key: string, p: number, a: number, b: number): void => {
      const el = texts[key];
      if (!el) return;
      const o = ramp(p, a, a + 0.012) * (1 - ramp(p, b - 0.012, b));
      el.style.opacity = String(o);
      el.style.transform = `translate3d(0, ${(1 - o) * 24}px, 0)`;
    };

    const drawTunnel = (vel: number, alpha: number, ink: RGB): void => {
      const cx = W / 2 + px * 10;
      const cy = H / 2 + py * 8;
      const period = FRAME_GAP * FRAME_COUNT;
      for (let i = 0; i < FRAME_COUNT; i++) {
        const d = ((((i * FRAME_GAP - cam) % period) + period) % period) + 0.25;
        const s = 1.05 / d;
        const a = clamp(1 - d / period) * 0.55 * alpha;
        ctx.strokeStyle = i % 3 === 0 ? `rgba(${ORANGE}, ${a})` : rgb(ink, a);
        ctx.lineWidth = i % 3 === 0 ? 1.4 : 1;
        ctx.strokeRect(cx - W * 0.5 * s, cy - H * 0.5 * s, W * s, H * s);
      }
      const Rr = Math.hypot(W, H) / 2;
      for (let k = 0; k < LINE_COUNT; k++) {
        const l = lines[k];
        const t = (((l.r + cam * 0.06) % 1) + 1) % 1;
        const r = t ** 2.2 * Rr;
        const len = r * 0.06 + Math.abs(vel) * r * 26;
        const ca = Math.cos(l.a);
        const sa = Math.sin(l.a);
        ctx.strokeStyle = k % 4 === 0 ? `rgba(${ORANGE}, ${clamp(t * 1.3) * 0.45 * alpha})` : rgb(ink, clamp(t * 1.3) * 0.45 * alpha);
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(cx + ca * r, cy + sa * r);
        ctx.lineTo(cx + ca * (r + len), cy + sa * (r + len));
        ctx.stroke();
      }
    };

    const drawHero = (p: number, time: number): void => {
      const t = ramp(p, 0, R.hero[1] + 0.02);
      const cx = lerp(W * 0.68, W / 2, smooth(ramp(t, 0.2, 0.8))) + px * 14;
      const cy = H / 2 + py * 10;
      const holeR = H * 0.15 * (1 + smooth(ramp(t, 0.3, 1)) ** 2 * 14);
      const glow = ctx.createRadialGradient(cx, cy, holeR * 0.8, cx, cy, holeR * 3.2);
      glow.addColorStop(0, `rgba(${ORANGE}, 0.42)`);
      glow.addColorStop(1, `rgba(${ORANGE}, 0)`);
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, W, H);
      const frameBase = { time, from: 0, to: 0, morph: 0, centerX: cx, centerY: cy, radius: H * 0.5, pull: ramp(t, 0.25, 1), alpha: 1, limit: HERO_DOT_LIMIT };
      dotField.draw(ctx, { ...frameBase, half: "back" });
      ctx.fillStyle = "#050505";
      ctx.beginPath();
      ctx.arc(cx, cy, holeR, 0, TAU);
      ctx.fill();
      dotField.draw(ctx, { ...frameBase, half: "front" });
      const veil = smooth(ramp(p, 0.045, 0.07)) * (1 - smooth(ramp(p, 0.07, 0.095)));
      if (veil > 0) {
        ctx.fillStyle = `rgba(5, 5, 5, ${veil})`;
        ctx.fillRect(0, 0, W, H);
      }
    };

    const drawStars = (alpha: number, time: number, ink: RGB): void => {
      stars.forEach((s, i) => {
        ctx.fillStyle = rgb(ink, alpha * (0.25 + 0.35 * Math.sin(time * 1.4 + i)));
        ctx.fillRect(s.x * W, s.y * H, s.s, s.s);
      });
    };

    const drawDots = (p: number, time: number, ink: RGB): void => {
      const a = smooth(ramp(p, R.dots[0] - 0.01, R.dots[0] + 0.008)) * (1 - smooth(ramp(p, R.dots[1] - 0.004, R.dots[1] + 0.01)));
      if (a <= 0) return;
      drawStars(a, time, ink);
      const s = ((p - R.dots[0]) / (R.dots[1] - R.dots[0])) * 4;
      const k = clamp(Math.floor(s), 0, 3);
      const f = s - k;
      const cx = W / 2 + px * 12;
      const cy = H * 0.46 + py * 10;
      dotField.draw(ctx, { time, from: k, to: Math.min(3, k + 1), morph: k >= 3 ? 0 : smooth(ramp(f, 0.62, 1)), centerX: cx, centerY: cy, radius: Math.min(W, H) * 0.44, pull: 0, alpha: a, limit: dotField.count, half: "all" });
      if (k === 3 || (k === 2 && f > 0.8)) {
        const la = k === 3 ? 1 : ramp(f, 0.8, 1);
        ctx.font = "12px ui-monospace, monospace";
        ctx.textAlign = "center";
        ctx.fillStyle = rgb(ink, 0.75 * la * a);
        labels.forEach((l) => {
          ctx.fillText(`${l.name.replace(/-/g, " ")} · ${l.count.toLocaleString("en-US")}`, cx + l.x * Math.min(W, H) * 0.44, cy + l.y * Math.min(W, H) * 0.44);
        });
      }
    };

    const ringProgress = (t: number, i: number): number => smooth(ramp(t, 0.04 + i * 0.045, 0.3 + i * 0.045));

    const spotShift = (): number => (W > 900 ? W * 0.06 : 0);

    const drawSpotlight = (t: number, ink: RGB): void => {
      const cx = W / 2 + spotShift();
      const cy = H / 2;
      const a = ramp(t, 0, 0.12) * (1 - ramp(t, 0.9, 1));
      ctx.lineWidth = 1;
      for (let k = 1; k <= 14; k++) {
        const off = (k / 14) ** 2.2 * (H / 2);
        ctx.strokeStyle = rgb(ink, 0.08 * a);
        ctx.beginPath();
        ctx.moveTo(0, cy + off);
        ctx.lineTo(W, cy + off);
        ctx.moveTo(0, cy - off);
        ctx.lineTo(W, cy - off);
        ctx.stroke();
      }
      for (let k = -10; k <= 10; k++) {
        ctx.strokeStyle = rgb(ink, 0.07 * a);
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + (k / 10) * W, H);
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + (k / 10) * W, 0);
        ctx.stroke();
      }
      RING_SLOTS.forEach((slot, i) => {
        const e = ringProgress(t, i);
        ctx.strokeStyle = `rgba(${ORANGE}, ${0.55 * e * a})`;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + slot.x * (W / 2) * e, cy + slot.y * (H / 2) * e);
        ctx.stroke();
      });
    };

    const drawReport = (t: number, p: number, ink: RGB): void => {
      const a = ramp(t, 0, 0.12) * (1 - ramp(t, 0.9, 1));
      ctx.strokeStyle = rgb(ink, 0.55 * a);
      ctx.lineWidth = 1;
      for (let k = 0; k < 3; k++) {
        const off = (t * 2 - 1) * W * 0.25 + k * W * 0.3;
        ctx.beginPath();
        ctx.moveTo(-100 + off, H * (0.9 - k * 0.3));
        ctx.lineTo(W * 0.9 + off, H * (0.05 + k * 0.3));
        ctx.stroke();
      }
      void p;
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
      f.el.style.opacity = String(o);
      f.el.style.transform = `translate3d(${(f.x / d) * (W / 2) + px * 18}px, ${(f.y / d) * (H / 2) + py * 12}px, 0) translate(-50%, -50%) rotate(${f.tilt * (1 - o * 0.6)}deg) scale(${Math.min(s, 3.2)})`;
    };

    const update = (): void => {
      const p = progress();
      const time = performance.now() / 1000;
      const target = p * DEPTH;
      const prev = cam;
      cam += (target - cam) * EASE;
      const vel = cam - prev;
      const pal = paletteAt(p);
      stage.style.setProperty("--bg", rgb(pal.bg));
      stage.style.setProperty("--ink", rgb(pal.ink));
      stage.style.setProperty("--muted", rgb(pal.muted));
      stage.style.setProperty("--accent", rgb(pal.accent));

      ctx.clearRect(0, 0, W, H);
      if (p < 0.1) drawHero(p, time);
      const tunnelA = smooth(ramp(p, 0.068, 0.1)) * (1 - smooth(ramp(p, 0.5, 0.52)));
      if (tunnelA > 0) drawTunnel(vel, tunnelA, pal.ink);
      drawDots(p, time, pal.ink);
      if (inside(p, R.cal)) drawStars(ramp(local(p, R.cal), 0, 0.1) * (1 - ramp(local(p, R.cal), 0.9, 1)), time, pal.ink);
      if (inside(p, R.spot)) drawSpotlight(local(p, R.spot), pal.ink);
      if (inside(p, R.report)) drawReport(local(p, R.report), p, pal.ink);

      flyers.forEach(placeFlyer);
      fadeText("hero", p, -1, 0.04);
      fadeText("year", p, R.year[0], R.year[1]);
      fadeText("moves", p, R.moves[0], R.moves[1]);
      fadeText("news", p, R.news[0], R.news[1]);
      const dotSpan = (R.dots[1] - R.dots[0]) / 4;
      for (let i = 0; i < 4; i++) fadeText(`dot${i}`, p, R.dots[0] + dotSpan * i + (i === 0 ? 0 : 0.004), R.dots[0] + dotSpan * (i + 1));
      fadeText("cal", p, R.cal[0], R.cal[1]);
      fadeText("search", p, R.search[0], R.search[1]);
      fadeText("spot", p, R.spot[0], R.spot[1]);
      fadeText("report", p, R.report[0], R.report[1]);
      fadeText("cloth", p, R.cloth[0], R.cloth[1]);

      const [c0, c1] = R.chapters;
      const slot = (c1 - c0) / chapters.length;
      chapterEls.forEach((el, i) => {
        const t = (p - (c0 + slot * i)) / slot;
        const o = t < 0 || t > 1 ? 0 : ramp(t, 0, 0.14) * (1 - ramp(t, 0.86, 1));
        el.style.opacity = String(o);
        el.style.visibility = o > 0 ? "visible" : "hidden";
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

      // Calendar: squares light up left to right.
      const tc = showPanel("cal", p, R.cal);
      if (inside(p, R.cal)) {
        const reveal = ramp(tc, 0.05, 0.75);
        cells.forEach((c, i) => {
          c.style.opacity = String(clamp(reveal * cells.length - i, 0, 1));
        });
        if (busiest) busiest.style.opacity = String(ramp(tc, 0.75, 0.9));
      }

      // Search: each query types out, then its real results pop in.
      const ts = showPanel("search", p, R.search);
      if (inside(p, R.search) && typed && countEl) {
        const q = clamp(Math.floor(ts * searches.length), 0, searches.length - 1);
        const tq = ts * searches.length - q;
        const query = searches[q].query;
        const n = Math.ceil(ramp(tq, 0.05, 0.5) * query.length);
        typed.textContent = query.slice(0, n);
        countEl.textContent = n >= query.length ? `${searches[q].total.toLocaleString("en-US")} found` : "";
        results.forEach((el) => {
          const on = Number(el.dataset.qi) === q ? smooth(ramp(tq, 0.52 + Number(el.dataset.j) * 0.05, 0.66 + Number(el.dataset.j) * 0.05)) * (1 - ramp(tq, 0.94, 1)) : 0;
          el.style.opacity = String(on);
          el.style.transform = `translate3d(0, ${(1 - on) * 24}px, 0) scale(${0.8 + 0.2 * on})`;
        });
      }

      // Spotlight: the centre card grows, ring cards fly out from behind it.
      const tp = showPanel("spot", p, R.spot);
      if (inside(p, R.spot)) {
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
      if (inside(p, R.report)) {
        if (reportTyped) reportTyped.textContent = REPORT_TITLE.slice(0, Math.ceil(ramp(tr, 0.12, 0.6) * REPORT_TITLE.length));
        if (reportCard) reportCard.style.transform = `perspective(900px) rotateY(${-10 + tr * 10}deg) rotateX(${4 - tr * 4 + py * -3}deg) rotateZ(${-2 + tr * 2}deg)`;
      }

      // Clotheslines: polaroids drop onto two sagging strings and sway.
      const tl = showPanel("cloth", p, R.cloth);
      if (inside(p, R.cloth)) {
        lineEls.forEach((lineEl, li) => {
          const top = li === 0 ? 0.1 : 0.33;
          lineEl.style.top = `${top * 100}%`;
          const count = Number(lineEl.dataset.count ?? 1);
          pols.forEach((pol) => {
            const [l, i] = (pol.dataset.pol ?? "0-0").split("-").map(Number);
            if (l !== li) return;
            const u = (i + 0.5) / count;
            const sag = 0.8 * u * (1 - u);
            const drop = smooth(ramp(tl, 0.05 + (i + li * 5) * 0.035, 0.3 + (i + li * 5) * 0.035));
            const swing = Math.sin(time * 1.3 + i * 1.7 + li) * 1.8;
            pol.style.left = `${u * 100}%`;
            pol.style.top = `${(0.2 + sag) * 100}%`;
            pol.style.opacity = String(drop);
            pol.style.transform = `translate(-50%, ${(1 - drop) * -140}%) rotate(${swing + (hash(i + li * 9) - 0.5) * 6}deg)`;
          });
        });
        strings.forEach((s) => {
          s.style.opacity = String(ramp(tl, 0, 0.15));
        });
      }

      const live = p < 0.1 || inside(p, R.dots) || inside(p, R.cal) || inside(p, R.cloth);
      if (live || Math.abs(target - cam) > 0.0005) frame = requestAnimationFrame(update);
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
  }, [chapters.length, layout, still, dots, searches]);

  if (still) return <StillStory stats={stats} chapters={chapters} moves={moves} news={news} />;

  const text = "pointer-events-none absolute bottom-[14%] left-6 z-10 max-w-md opacity-0 sm:left-24";
  const kicker = "font-mono text-xs tracking-widest text-[var(--accent)]";
  const h2 = "mt-2 text-4xl leading-tight font-bold tracking-tight text-[var(--ink)] sm:text-5xl";
  const sub = "mt-4 text-[var(--muted)]";
  const dotCaptions = [
    ["Every dot is an icon.", `All ${stats.total.toLocaleString("en-US")} of them, each in its own brand colour.`],
    ["By the month they arrived.", "The dense core is launch day. Every arm after it is a month."],
    ["By colour.", "Hues around the ring. Blacks, whites and greys gather in the middle."],
    ["By collection.", "Brands, auth badges, AWS, Azure, flags, community, Google Cloud and Kubernetes."],
  ];

  return (
    <div ref={trackRef} className="relative h-[3600vh]">
      <div className="sticky top-0 h-dvh w-full overflow-hidden bg-[var(--bg)] [--accent:#ea580c] [--bg:#f5f3ef] [--ink:#111111] [--muted:#6b6760]">
        <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" aria-hidden="true" />

        <div className="absolute inset-0" aria-hidden="true">
          {wall.map((logo, i) => (
            <div key={`${logo.src}-${i}`} data-fly="" className="absolute top-1/2 left-1/2 opacity-0 will-change-transform">
              <div className={`flex h-24 w-24 items-center justify-center rounded-2xl p-5 shadow-sm ring-1 ring-black/5 ${logo.tile}`}>
                <img src={logo.src} alt="" className="max-h-full max-w-full object-contain" />
              </div>
            </div>
          ))}
          {moves.map((move) => (
            <div key={move.title} data-fly="" className="absolute top-1/2 left-1/2 w-72 opacity-0 will-change-transform">
              <div className="flex items-center gap-4 rounded-2xl bg-white/90 p-4 shadow-lg ring-1 ring-black/5 backdrop-blur">
                <div className={`flex h-16 w-16 shrink-0 items-center justify-center rounded-xl p-3 ${move.logo.tile}`}>
                  <img src={move.logo.src} alt="" className="max-h-full max-w-full object-contain" />
                </div>
                <div>
                  <p className="font-semibold text-neutral-900">{move.title} <span className="text-xs font-normal text-neutral-500">{move.date}</span></p>
                  <p className="text-sm text-neutral-600">{move.note}</p>
                </div>
              </div>
            </div>
          ))}
          {news.map((item) => (
            <div key={item.title} data-fly="" className="absolute top-1/2 left-1/2 w-80 opacity-0 will-change-transform">
              <div className="rounded-2xl bg-neutral-900 p-5 text-neutral-100 shadow-xl">
                <p className="font-mono text-[11px] tracking-wide text-orange-400 uppercase">{item.tag} · {item.date}</p>
                <p className="mt-2 text-lg font-semibold">{item.title}</p>
                <p className="mt-2 text-sm leading-relaxed text-neutral-300">{item.takeaway}</p>
              </div>
            </div>
          ))}
        </div>

        {chapters.map((c) => (
          <section key={c.id} data-chapter="" aria-label={c.title} className="invisible absolute inset-0 z-10 flex flex-col items-center justify-center px-6 text-center opacity-0">
            <p className="font-mono text-xs tracking-widest text-[var(--accent)] uppercase">{c.date}{c.reported ? " · reported" : ""}</p>
            <h3 className="mt-3 text-4xl font-bold tracking-tight text-[var(--ink)] sm:text-6xl">{c.title}</h3>
            <div className="relative mt-8 h-56 w-56 sm:h-72 sm:w-72">
              <div data-before className="absolute inset-0">
                <div className={`flex h-full w-full items-center justify-center rounded-3xl p-8 shadow-xl ring-1 ring-black/5 ${c.before.tile}`}>
                  <img src={c.before.src} alt={c.before.alt} className="max-h-full max-w-full object-contain" />
                </div>
              </div>
              <div data-after className="absolute inset-0 opacity-0">
                <div className={`flex h-full w-full items-center justify-center rounded-3xl p-8 shadow-xl ring-1 ring-black/5 ${c.after.tile}`}>
                  <img src={c.after.src} alt={c.after.alt} className="max-h-full max-w-full object-contain" />
                </div>
              </div>
            </div>
            <p className="mt-8 max-w-md text-base leading-relaxed text-[var(--muted)]">{c.note}</p>
          </section>
        ))}

        <SpotlightPanel data={spotlight} />
        <SearchPanel searches={searches} />
        <CalendarPanel data={calendar} />
        <ReportPanel />
        <ClothesPanel pairs={archive} />

        <div data-text="hero" className="absolute inset-x-0 bottom-[22%] z-10 px-6 sm:px-24">
          <p className="font-mono text-xs tracking-widest text-[var(--muted)] uppercase">thesvg, year one</p>
          <h1 className="mt-3 text-6xl leading-[0.95] font-bold tracking-tighter text-[var(--ink)] sm:text-8xl">
            2026 in<br />
            <span className="bg-orange-500 px-3 text-[#111]">review.</span>
          </h1>
          <p className="mt-6 max-w-md text-lg text-[var(--muted)]">The year brands redrew their marks, the icon world argued about how to ship them, and we counted every one.</p>
        </div>
        <div data-text="year" className={text}>
          <p className={kicker}>01</p>
          <h2 className={h2}>{stats.total.toLocaleString("en-US")} icons.<br />{stats.variants.toLocaleString("en-US")} variants.</h2>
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
          <p className={kicker}>06</p>
          <h2 className={h2}>Every day we shipped.</h2>
          <p className={sub}>Each square is a day since March. Brighter means more icons.</p>
        </div>
        <div data-text="search" className={`${text} !bottom-auto top-[22%]`}>
          <p className={kicker}>07</p>
          <h2 className={h2}>Search it like a developer.</h2>
          <p className={sub}>Type a name, get the mark. Real queries, real results.</p>
        </div>
        <div data-text="spot" className={`${text} rounded-3xl bg-[var(--bg)]/70 p-6 backdrop-blur-sm`}>
          <p className={kicker}>08</p>
          <h2 className={h2}>Every icon is documented.</h2>
          <p className={sub}>Variants, licence, lineage and the request that started it.</p>
        </div>
        <div data-text="report" className={`${text} !bottom-[18%]`}>
          <p className={kicker}>09</p>
          <h2 className={h2}>Spot an outdated logo?</h2>
          <p className={sub}>Open an issue. If it changed, it ships.</p>
        </div>
        <div data-text="cloth" className={`${text} !bottom-[8%]`}>
          <p className={kicker}>10</p>
          <h2 className={h2}>The line of changed marks.</h2>
          <p className={sub}>Every logo we refreshed this year, the old one kept beside the new.</p>
        </div>

        <header className="absolute inset-x-0 top-0 z-20 flex items-center justify-between px-6 py-5 sm:px-10">
          <Link href="/" className="text-lg font-bold tracking-tight text-[var(--ink)]">thesvg<span className="ml-1 inline-block h-4 w-2 bg-orange-500 align-middle" /></Link>
          <nav className="flex gap-6 text-sm text-[var(--muted)]">
            <Link href="/" className="hover:text-[var(--ink)]">Browse icons</Link>
            <a href="#sources" className="hover:text-[var(--ink)]">Sources</a>
          </nav>
        </header>
        <p className="pointer-events-none absolute inset-x-0 bottom-6 text-center font-mono text-[11px] tracking-widest text-[var(--muted)] uppercase">scroll to fall in</p>
      </div>
    </div>
  );
}

/** Reduced motion: the same story as a plain readable page, no scene. */
function StillStory({ stats, chapters, moves, news }: Pick<FallSceneProps, "stats" | "chapters" | "moves" | "news">) {
  return (
    <div className="mx-auto max-w-3xl space-y-16 px-6 py-24">
      <header>
        <p className="font-mono text-xs tracking-widest text-neutral-500 uppercase">thesvg, year one</p>
        <h1 className="mt-3 text-6xl font-bold tracking-tighter">2026 in review.</h1>
        <p className="mt-4 text-lg text-neutral-600">{stats.total.toLocaleString("en-US")} icons and {stats.variants.toLocaleString("en-US")} variants, and the logos that moved this year.</p>
      </header>
      <section aria-label="The marks that moved" className="space-y-10">
        {chapters.map((c) => (
          <article key={c.id}>
            <h2 className="text-2xl font-bold">{c.title} <span className="text-sm font-normal text-neutral-500">{c.date}{c.reported ? " · reported" : ""}</span></h2>
            <div className="mt-4 flex items-center gap-4">
              <div className={`flex h-24 w-24 items-center justify-center rounded-2xl p-4 ${c.before.tile}`}><img src={c.before.src} alt={c.before.alt} className="max-h-full max-w-full" /></div>
              <span aria-hidden="true">&rarr;</span>
              <div className={`flex h-24 w-24 items-center justify-center rounded-2xl p-4 ${c.after.tile}`}><img src={c.after.src} alt={c.after.alt} className="max-h-full max-w-full" /></div>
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
