"use client";

import { useEffect, useRef } from "react";
import { createDotField, createOrb } from "@/lib/dots";

const BOOT_MS = 2600;
const MAX_DPR = 2;
/** Share of the boot spent fading the dots in when they condense out of a mist. */
const MIST_FADE = 0.4;

const smooth = (t: number): number => t * t * (3 - 2 * t);

interface MarkFieldProps {
  /** Brand colours as one string, six hex characters per dot. */
  hexes: string;
  className?: string;
  /** The stage the field sits on. Use "dark" when the card behind it is always dark, whatever the page theme. */
  tone?: "light" | "dark" | "auto";
  /** "gather" flies dots in from a wide cloud. "condense" fades them in close to the mark, for a small box whose edges must not show. */
  entrance?: "gather" | "condense";
}

/**
 * A cloud of brand-coloured dots that assembles into the theSVG mark and then never stops:
 * every dot drifts around its home, the whole mark breathes and the dots shy away from the pointer.
 * Pauses off screen, and holds one finished frame for visitors who prefer reduced motion.
 */
export function MarkField({ hexes, className, tone = "auto", entrance = "gather" }: Readonly<MarkFieldProps>) {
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
    const condense = entrance === "condense";
    const mql = window.matchMedia("(prefers-reduced-motion: reduce)");
    let reduced = mql.matches;
    let W = 0;
    let H = 0;
    // The mark is sized by the host, even when the canvas bleeds past it.
    let box = 0;
    let frame = 0;
    let visible = true;
    let mouse: { x: number; y: number } | null = null;
    const isDark = (): boolean => (tone === "auto" ? document.documentElement.classList.contains("dark") : tone === "dark");
    const t0 = performance.now();

    const resize = (): void => {
      const dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
      W = el.clientWidth;
      H = el.clientHeight;
      box = Math.min(host.clientWidth, host.clientHeight);
      el.width = W * dpr;
      el.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    const draw = (now: number): void => {
      const elapsed = reduced ? 1 : Math.min(1, Math.max(0, now - t0) / BOOT_MS);
      const boot = smooth(elapsed);
      const radius = box * 0.4;
      const cx = W / 2;
      const cy = H / 2;
      ctx.clearRect(0, 0, W, H);
      if (isDark()) orb.draw(ctx, cx, cy, radius * 0.98, now / 1000, boot);
      field.draw(ctx, {
        time: now / 1000,
        from: condense ? "mist" : "cloud",
        to: "mark",
        morph: boot,
        centerX: cx,
        centerY: cy,
        radius,
        alpha: condense ? smooth(Math.min(1, elapsed / MIST_FADE)) : 1,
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
      const r = el.getBoundingClientRect();
      mouse = { x: e.clientX - r.left, y: e.clientY - r.top };
    };
    const onLeave = (): void => {
      mouse = null;
    };

    // Reduced motion draws once, so theme switches and preference changes must trigger their own redraw.
    const onMotionChange = (): void => {
      reduced = mql.matches;
      cancelAnimationFrame(frame);
      frame = 0;
      if (reduced) draw(performance.now() + BOOT_MS);
      else start();
    };
    const mo = new MutationObserver(() => {
      if (reduced) draw(performance.now() + BOOT_MS);
    });
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    mql.addEventListener("change", onMotionChange);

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
      mo.disconnect();
      mql.removeEventListener("change", onMotionChange);
      ro.disconnect();
      io.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      host.removeEventListener("pointermove", onMove);
      host.removeEventListener("pointerleave", onLeave);
    };
  }, [hexes, tone, entrance]);

  return (
    <div ref={wrap} className={className} aria-hidden="true">
      {/* The bleed gives sparkles and glows room to end on their own instead of at the box. */}
      <canvas ref={canvas} className={entrance === "condense" ? "pointer-events-none absolute -inset-16 h-[calc(100%+8rem)] w-[calc(100%+8rem)] max-w-none" : "h-full w-full"} />
    </div>
  );
}
