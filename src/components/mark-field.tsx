"use client";

import { useEffect, useRef } from "react";
import { createDotField, drawMarkVector } from "@/components/recap/dot-field";
import { createOrb } from "@/components/recap/orb";

const BOOT_MS = 2600;
const MAX_DPR = 2;

const smooth = (t: number): number => t * t * (3 - 2 * t);

interface MarkFieldProps {
  /** Brand colours as one string, six hex characters per dot. */
  hexes: string;
  className?: string;
  /** The stage the field sits on, so the faint vector outline stays visible. */
  tone?: "light" | "dark" | "auto";
}

/**
 * A cloud of brand-coloured dots that assembles into the theSVG mark and then never stops:
 * every dot drifts around its home, the whole mark breathes and the dots shy away from the pointer.
 * Pauses off screen, and holds one finished frame for visitors who prefer reduced motion.
 */
export function MarkField({ hexes, className, tone = "auto" }: Readonly<MarkFieldProps>) {
  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const host = wrap.current;
    const el = canvas.current;
    const ctx = el?.getContext("2d");
    if (!host || !el || !ctx) return;
    const count = hexes.length / 6;
    const field = createDotField({ hexes, months: "0".repeat(count), colls: "0".repeat(count), collectionNames: ["all"], collectionCounts: [count] });
    const orb = createOrb();
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let W = 0;
    let H = 0;
    let frame = 0;
    let visible = true;
    let mouse: { x: number; y: number } | null = null;
    const isDark = (): boolean => (tone === "auto" ? document.documentElement.classList.contains("dark") : tone === "dark");
    const t0 = performance.now();

    const resize = (): void => {
      const dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
      W = host.clientWidth;
      H = host.clientHeight;
      el.width = W * dpr;
      el.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    const draw = (now: number): void => {
      const boot = reduced ? 1 : smooth(Math.min(1, (now - t0) / BOOT_MS));
      const radius = Math.min(W, H) * 0.5;
      const cx = W / 2;
      const cy = H / 2;
      ctx.clearRect(0, 0, W, H);
      drawMarkVector(ctx, cx, cy, radius, 0.3 * boot, isDark() ? "rgba(251, 248, 244, 0.85)" : "rgba(10, 10, 10, 0.85)");
      if (isDark()) orb.draw(ctx, cx, cy, radius * 0.98, now / 1000, boot);
      field.draw(ctx, {
        time: now / 1000,
        from: "cloud",
        to: "mark",
        morph: boot,
        centerX: cx,
        centerY: cy,
        radius,
        alpha: 1,
        limit: field.count,
        wobble: reduced ? 0 : boot,
        lift: isDark(),
        pointer: mouse ? { x: (mouse.x - cx) / radius, y: (mouse.y - cy) / radius } : null,
      });
    };
    const loop = (now: number): void => {
      draw(now);
      frame = visible && !reduced ? requestAnimationFrame(loop) : 0;
    };
    const start = (): void => {
      if (!frame) frame = requestAnimationFrame(loop);
    };
    const onMove = (e: PointerEvent): void => {
      const r = host.getBoundingClientRect();
      mouse = { x: e.clientX - r.left, y: e.clientY - r.top };
    };
    const onLeave = (): void => {
      mouse = null;
    };

    resize();
    const ro = new ResizeObserver(() => {
      resize();
      if (reduced) draw(performance.now() + BOOT_MS);
    });
    ro.observe(host);
    const io = new IntersectionObserver(([entry]) => {
      visible = Boolean(entry?.isIntersecting) && !document.hidden;
      if (visible) start();
    }, { threshold: 0.05 });
    io.observe(host);
    const onVisibility = (): void => {
      visible = !document.hidden;
      if (visible) start();
    };
    document.addEventListener("visibilitychange", onVisibility);
    host.addEventListener("pointermove", onMove, { passive: true });
    host.addEventListener("pointerleave", onLeave);
    if (reduced) draw(performance.now() + BOOT_MS);
    else start();
    return () => {
      cancelAnimationFrame(frame);
      ro.disconnect();
      io.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      host.removeEventListener("pointermove", onMove);
      host.removeEventListener("pointerleave", onLeave);
    };
  }, [hexes, tone]);

  return (
    <div ref={wrap} className={className} aria-hidden="true">
      <canvas ref={canvas} className="h-full w-full" />
    </div>
  );
}
