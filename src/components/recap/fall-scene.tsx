"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useSyncExternalStore } from "react";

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
}

/** Share of the total scroll each part of the story owns. */
const RANGES = {
  hero: [0, 0.07],
  year: [0.07, 0.2],
  chapters: [0.2, 0.58],
  moves: [0.58, 0.74],
  news: [0.74, 0.95],
} as const;

const DEPTH = 120; // world units the camera travels from first to last frame
const FOCUS = 3; // distance at which a flying item is shown at natural size
const NEAR = 0.5;
const FAR = 6.5;
const EASE = 0.085; // camera inertia, lower is floatier
const FRAME_GAP = 1.4;
const FRAME_COUNT = 12;
const LINE_COUNT = 80;
const MAX_DPR = 2;
const INK = "17, 17, 17";
const ORANGE = "255, 106, 0";

const clamp = (v: number, lo = 0, hi = 1): number => Math.min(hi, Math.max(lo, v));
const ramp = (v: number, a: number, b: number): number => clamp((v - a) / (b - a));
const hash = (n: number): number => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

const MOTION_QUERY = "(prefers-reduced-motion: reduce)";
const motionReduced = (): boolean => window.matchMedia(MOTION_QUERY).matches;
const subscribeMotion = (notify: () => void): (() => void) => {
  const mq = window.matchMedia(MOTION_QUERY);
  mq.addEventListener("change", notify);
  return () => mq.removeEventListener("change", notify);
};

type Flyer = { el: HTMLElement | null; z: number; x: number; y: number; tilt: number };

export function FallScene({ stats, wall, chapters, moves, news }: Readonly<FallSceneProps>) {
  const trackRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const still = useSyncExternalStore(subscribeMotion, motionReduced, () => false);

  // Where each flying item sits in the world, spread deterministically so renders match.
  const layout = useMemo(() => {
    const place = (count: number, range: readonly [number, number], seed: number, base: number, spread: number) =>
      Array.from({ length: count }, (_, i) => {
        const z = DEPTH * (range[0] + ((i + 0.5) / count) * (range[1] - range[0])) + FOCUS;
        const side = i % 2 === 0 ? -1 : 1;
        return { z, x: side * (base + hash(seed + i) * spread), y: (hash(seed * 3 + i) - 0.5) * 1.1, tilt: (hash(seed * 5 + i) - 0.5) * 10 };
      });
    return {
      wall: place(wall.length, RANGES.year, 1, 0.4, 1.1),
      moves: place(moves.length, RANGES.moves, 7, 0.8, 0.5),
      news: place(news.length, RANGES.news, 13, 0.95, 0.45),
    };
  }, [wall.length, moves.length, news.length]);

  useEffect(() => {
    if (still) return;
    const track = trackRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!track || !canvas || !ctx) return;

    const flyers: Flyer[] = [...layout.wall, ...layout.moves, ...layout.news].map((l, i) => ({
      ...l,
      el: track.querySelectorAll<HTMLElement>("[data-fly]")[i] ?? null,
    }));
    const chapterEls = [...track.querySelectorAll<HTMLElement>("[data-chapter]")];
    const textEls: Record<string, HTMLElement | null> = {};
    track.querySelectorAll<HTMLElement>("[data-text]").forEach((el) => {
      textEls[el.dataset.text ?? ""] = el;
    });

    let W = 0;
    let H = 0;
    let dpr = 1;
    let cam = 0;
    let frame = 0;
    const lines = Array.from({ length: LINE_COUNT }, (_, i) => ({ a: hash(i + 40) * Math.PI * 2, r: hash(i + 90) }));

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

    const drawTunnel = (p: number, vel: number): void => {
      ctx.clearRect(0, 0, W, H);
      const cx = W / 2;
      const cy = H / 2;
      const glow = (1 - ramp(p, 0, 0.1)) * 0.5;
      if (glow > 0.01) {
        const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.max(W, H) * 0.6);
        g.addColorStop(0, `rgba(${ORANGE}, ${glow * 0.55})`);
        g.addColorStop(1, `rgba(${ORANGE}, 0)`);
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, W, H);
      }
      const period = FRAME_GAP * FRAME_COUNT;
      for (let i = 0; i < FRAME_COUNT; i++) {
        const d = ((((i * FRAME_GAP - cam) % period) + period) % period) + 0.25;
        const s = 1.05 / d;
        const alpha = clamp(1 - d / period) * 0.55;
        ctx.strokeStyle = `rgba(${i % 3 === 0 ? ORANGE : INK}, ${alpha})`;
        ctx.lineWidth = i % 3 === 0 ? 1.4 : 1;
        ctx.strokeRect(cx - W * 0.5 * s, cy - H * 0.5 * s, W * s, H * s);
      }
      const R = Math.hypot(W, H) / 2;
      for (let k = 0; k < LINE_COUNT; k++) {
        const l = lines[k];
        const t = (((l.r + cam * 0.06) % 1) + 1) % 1;
        const r = t ** 2.2 * R;
        const len = r * 0.06 + Math.abs(vel) * r * 26;
        const ca = Math.cos(l.a);
        const sa = Math.sin(l.a);
        ctx.strokeStyle = `rgba(${k % 4 === 0 ? ORANGE : INK}, ${clamp(t * 1.3) * 0.45})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(cx + ca * r, cy + sa * r);
        ctx.lineTo(cx + ca * (r + len), cy + sa * (r + len));
        ctx.stroke();
      }
    };

    const place = (f: Flyer): void => {
      if (!f.el) return;
      const d = f.z - cam;
      if (d < NEAR || d > FAR) {
        f.el.style.opacity = "0";
        return;
      }
      const s = FOCUS / d;
      const opacity = ramp(d, NEAR, 1.4) * (1 - ramp(d, FAR - 2.5, FAR));
      f.el.style.opacity = String(opacity);
      f.el.style.transform = `translate3d(${(f.x / d) * (W / 2)}px, ${(f.y / d) * (H / 2)}px, 0) translate(-50%, -50%) rotate(${f.tilt * (1 - opacity * 0.6)}deg) scale(${Math.min(s, 3.2)})`;
    };

    const fadeText = (key: string, p: number, a: number, b: number): void => {
      const el = textEls[key];
      if (!el) return;
      const o = ramp(p, a, a + 0.015) * (1 - ramp(p, b - 0.015, b));
      el.style.opacity = String(o);
      el.style.transform = `translate3d(0, ${(1 - o) * 24}px, 0)`;
    };

    const update = (): void => {
      const p = progress();
      const target = p * DEPTH;
      const prev = cam;
      cam += (target - cam) * EASE;
      const vel = cam - prev;
      drawTunnel(p, vel);
      flyers.forEach(place);
      fadeText("hero", p, -1, RANGES.hero[1]);
      fadeText("year", p, RANGES.year[0], RANGES.year[1]);
      fadeText("moves", p, RANGES.moves[0], RANGES.moves[1]);
      fadeText("news", p, RANGES.news[0], RANGES.news[1]);
      const [c0, c1] = RANGES.chapters;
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
      if (Math.abs(target - cam) > 0.0005) frame = requestAnimationFrame(update);
      else frame = 0;
    };

    function kick(): void {
      if (!frame) frame = requestAnimationFrame(update);
    }

    resize();
    window.addEventListener("scroll", kick, { passive: true });
    window.addEventListener("resize", resize);
    return () => {
      window.removeEventListener("scroll", kick);
      window.removeEventListener("resize", resize);
      cancelAnimationFrame(frame);
    };
  }, [chapters.length, layout, still]);

  if (still) return <StillStory stats={stats} chapters={chapters} moves={moves} news={news} />;

  return (
    <div ref={trackRef} className="relative h-[1900vh]">
      <div className="sticky top-0 h-dvh w-full overflow-hidden">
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
          <section
            key={c.id}
            data-chapter=""
            aria-label={c.title}
            className="invisible absolute inset-0 z-10 flex flex-col items-center justify-center px-6 text-center opacity-0"
          >
            <p className="font-mono text-xs tracking-widest text-orange-600 uppercase">{c.date}{c.reported ? " · reported" : ""}</p>
            <h3 className="mt-3 text-4xl font-bold tracking-tight sm:text-6xl">{c.title}</h3>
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
            <p className="mt-8 max-w-md text-base leading-relaxed text-neutral-600">{c.note}</p>
          </section>
        ))}

        <div data-text="hero" className="absolute inset-x-0 bottom-[22%] z-10 px-6 sm:px-24">
          <p className="font-mono text-xs tracking-widest text-neutral-500 uppercase">thesvg, year one</p>
          <h1 className="mt-3 text-6xl leading-[0.95] font-bold tracking-tighter sm:text-8xl">
            2026 in<br />
            <span className="bg-orange-500 px-3">review.</span>
          </h1>
          <p className="mt-6 max-w-md text-lg text-neutral-600">The year brands redrew their marks, the icon world argued about how to ship them, and we counted every one.</p>
        </div>
        <div data-text="year" className="pointer-events-none absolute bottom-[22%] left-6 z-10 max-w-md opacity-0 sm:left-24">
          <p className="font-mono text-xs tracking-widest text-orange-600">01</p>
          <h2 className="mt-2 text-4xl leading-tight font-bold tracking-tight sm:text-5xl">{stats.total.toLocaleString("en-US")} icons.<br />{stats.variants.toLocaleString("en-US")} variants.</h2>
          <p className="mt-4 text-neutral-600">Everything we have collected since March, falling past.</p>
        </div>
        <div data-text="moves" className="pointer-events-none absolute bottom-[22%] left-6 z-10 max-w-md opacity-0 sm:left-24">
          <p className="font-mono text-xs tracking-widest text-orange-600">03</p>
          <h2 className="mt-2 text-4xl leading-tight font-bold tracking-tight sm:text-5xl">Also on the move.</h2>
        </div>
        <div data-text="news" className="pointer-events-none absolute bottom-[22%] left-6 z-10 max-w-md opacity-0 sm:left-24">
          <p className="font-mono text-xs tracking-widest text-orange-600">04</p>
          <h2 className="mt-2 text-4xl leading-tight font-bold tracking-tight sm:text-5xl">Around the icon world.</h2>
        </div>

        <header className="absolute inset-x-0 top-0 flex items-center justify-between px-6 py-5 sm:px-10">
          <Link href="/" className="text-lg font-bold tracking-tight">thesvg<span className="ml-1 inline-block h-4 w-2 bg-orange-500 align-middle" /></Link>
          <nav className="flex gap-6 text-sm text-neutral-600">
            <Link href="/" className="hover:text-neutral-900">Browse icons</Link>
            <a href="#sources" className="hover:text-neutral-900">Sources</a>
          </nav>
        </header>
        <p className="absolute inset-x-0 bottom-8 text-center font-mono text-[11px] tracking-widest text-neutral-500 uppercase">scroll to fall in</p>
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
