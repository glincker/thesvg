"use client";

import { useEffect, useRef } from "react";

const TINTS = ["#f97316", "#fb923c", "#60a5fa", "#f472b6", "#4ade80", "#facc15", "#a78bfa", "#fbf8f4"];
const DOTS_PER_10K_PX2 = 5;
const MAX_DOTS = 320;
const MAX_DPR = 2;
const SPEED_MIN = 5;
const SPEED_SPAN = 12;
/** Only the first dots link up, which keeps the pair checks cheap. */
const LINK_DOTS = 90;
const LINK_DISTANCE = 96;
const POINTER_REACH = 150;
const POINTER_PULL = 16;

const hash = (n: number): number => {
  const x = Math.sin(n * 91.7 + 17.3) * 43758.5453;
  return x - Math.floor(x);
};

/** Slowly drifting brand-coloured confetti, the same dots as the logo field. Pauses off screen. */
export function DriftDots({ className }: Readonly<{ className?: string }>) {
  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const host = wrap.current;
    const el = canvas.current;
    const ctx = el?.getContext("2d");
    if (!host || !el || !ctx) return;
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const seed = Math.random() * 1000;
    let W = 0;
    let H = 0;
    let frame = 0;
    let visible = true;
    const resize = (): void => {
      const dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
      W = host.clientWidth;
      H = host.clientHeight;
      el.width = W * dpr;
      el.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    let pointer: { x: number; y: number } | null = null;
    const onMove = (e: PointerEvent): void => {
      const r = host.getBoundingClientRect();
      const inside = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
      pointer = inside ? { x: e.clientX - r.left, y: e.clientY - r.top } : null;
    };
    const xs: number[] = [];
    const ys: number[] = [];
    const draw = (now: number): void => {
      const t = media.matches ? 0 : now / 1000;
      ctx.clearRect(0, 0, W, H);
      const n = Math.min(MAX_DOTS, Math.round((W * H / 10000) * DOTS_PER_10K_PX2));
      for (let i = 0; i < n; i++) {
        const speed = SPEED_MIN + hash(i + seed) * SPEED_SPAN;
        let x = (((hash(i + 3 + seed) * W + t * speed) % W) + W) % W;
        let y = hash(i + 9 + seed) * H + Math.sin(t * 0.6 + i) * 3;
        if (pointer) {
          const dx = pointer.x - x;
          const dy = pointer.y - y;
          const d = Math.hypot(dx, dy);
          if (d < POINTER_REACH && d > 0.1) {
            const k = (1 - d / POINTER_REACH) * POINTER_PULL;
            x += (dx / d) * k;
            y += (dy / d) * k;
          }
        }
        xs[i] = x;
        ys[i] = y;
        ctx.globalAlpha = 0.35 + 0.45 * Math.abs(Math.sin(t * 0.8 + i * 1.7));
        ctx.fillStyle = TINTS[i % TINTS.length];
        const size = 1.2 + hash(i + 21) * 1.8;
        ctx.fillRect(x, y, size, size);
      }
      // Faint threads between neighbours, and brighter ones toward the pointer.
      ctx.lineWidth = 0.6;
      ctx.strokeStyle = "#fb923c";
      const linked = Math.min(n, LINK_DOTS);
      for (let i = 0; i < linked; i++) {
        for (let j = i + 1; j < linked; j++) {
          const d = Math.hypot(xs[i] - xs[j], ys[i] - ys[j]);
          if (d > LINK_DISTANCE) continue;
          ctx.globalAlpha = (1 - d / LINK_DISTANCE) * 0.22;
          ctx.beginPath();
          ctx.moveTo(xs[i], ys[i]);
          ctx.lineTo(xs[j], ys[j]);
          ctx.stroke();
        }
      }
      if (pointer) {
        ctx.strokeStyle = "#fdba74";
        for (let i = 0; i < n; i++) {
          const d = Math.hypot(xs[i] - pointer.x, ys[i] - pointer.y);
          if (d > POINTER_REACH) continue;
          ctx.globalAlpha = (1 - d / POINTER_REACH) * 0.45;
          ctx.beginPath();
          ctx.moveTo(xs[i], ys[i]);
          ctx.lineTo(pointer.x, pointer.y);
          ctx.stroke();
        }
      }
      ctx.globalAlpha = 1;
    };
    const loop = (now: number): void => {
      draw(now);
      frame = visible && !media.matches ? requestAnimationFrame(loop) : 0;
    };
    resize();
    const ro = new ResizeObserver(() => {
      resize();
      draw(performance.now());
    });
    ro.observe(host);
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible && frame === 0) frame = requestAnimationFrame(loop);
    });
    io.observe(host);
    window.addEventListener("pointermove", onMove, { passive: true });
    frame = requestAnimationFrame(loop);
    return () => {
      window.removeEventListener("pointermove", onMove);
      cancelAnimationFrame(frame);
      ro.disconnect();
      io.disconnect();
    };
  }, []);

  return (
    <div ref={wrap} aria-hidden="true" className={className}>
      <canvas ref={canvas} className="size-full" />
    </div>
  );
}
