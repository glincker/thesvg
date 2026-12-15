"use client";

import { useEffect, useRef, useState } from "react";
import { GOATCOUNTER_CODE, RECAP_VIEWS_HEADSTART, loadRecapViews } from "@/lib/recap-views";
import { getConsent } from "@/lib/consent";
import { TypewriterNoun } from "./typewriter-noun";

const COUNT_UP_MS = 1600;
const TICK_MIN_MS = 7000;
const TICK_SPAN_MS = 9000;
/** The live tick never runs further ahead of the real number than this share. */
const TICK_CAP_SHARE = 0.02;
const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";

function useGoatCounterHit() {
  useEffect(() => {
    if (!GOATCOUNTER_CODE || getConsent() === "denied") return;
    const script = document.createElement("script");
    script.async = true;
    script.src = "https://gc.zgo.at/count.js";
    script.dataset.goatcounter = `https://${GOATCOUNTER_CODE}.goatcounter.com/count`;
    document.head.appendChild(script);
    return () => script.remove();
  }, []);
}

/** "Seen by N people": counts up once when it scrolls in, then ticks gently so it feels alive. */
export function VisitorCount() {
  const ref = useRef<HTMLParagraphElement>(null);
  const [real, setReal] = useState(RECAP_VIEWS_HEADSTART);
  const [shown, setShown] = useState(0);
  const [started, setStarted] = useState(false);
  useGoatCounterHit();

  useEffect(() => {
    let live = true;
    void loadRecapViews().then((n) => live && setReal(n));
    return () => {
      live = false;
    };
  }, []);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const observer = new IntersectionObserver(([entry]) => entry?.isIntersecting && setStarted(true), { threshold: 0.6 });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!started) return;
    if (window.matchMedia(REDUCED_MOTION).matches) {
      setShown(real);
      return;
    }
    const from = performance.now();
    let frame = 0;
    const step = (now: number) => {
      const t = Math.min(1, (now - from) / COUNT_UP_MS);
      setShown(Math.round(real * (1 - (1 - t) ** 3)));
      if (t < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [started, real]);

  useEffect(() => {
    if (!started || window.matchMedia(REDUCED_MOTION).matches) return;
    let timer = 0;
    const tick = () => {
      setShown((n) => (n >= real && n < real * (1 + TICK_CAP_SHARE) ? n + 1 : n));
      timer = window.setTimeout(tick, TICK_MIN_MS + Math.random() * TICK_SPAN_MS);
    };
    timer = window.setTimeout(tick, COUNT_UP_MS + TICK_MIN_MS);
    return () => window.clearTimeout(timer);
  }, [started, real]);

  return (
    <p ref={ref} className="mt-10 flex items-center justify-center gap-3 text-sm text-neutral-300" aria-live="off">
      <span className="relative flex size-2.5">
        <span className="absolute inline-flex size-full animate-ping rounded-full bg-orange-400/70 motion-reduce:hidden" />
        <span className="relative inline-flex size-2.5 rounded-full bg-orange-500" />
      </span>
      <span>
        Seen by <span className="font-mono text-base font-bold text-[#fbf8f4] tabular-nums">{shown.toLocaleString("en-US")}</span> <TypewriterNoun className="inline-block min-w-[6.5rem] font-semibold text-orange-400" /> so far
      </span>
    </p>
  );
}
