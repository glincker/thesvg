"use client";

import { useEffect, useRef, useState } from "react";
import { GOATCOUNTER_CODE } from "@/lib/recap-views";
import { getConsent } from "@/lib/consent";
import { TypewriterNoun } from "./typewriter-noun";
import { useRecapViews } from "./use-recap-views";

const COUNT_UP_MS = 1600;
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

/** "Seen by N designers": counts up once when it scrolls in, then follows the shared number as it ticks. */
export function VisitorCount() {
  const ref = useRef<HTMLParagraphElement>(null);
  const views = useRecapViews();
  const latest = useRef(views);
  const [shown, setShown] = useState(0);
  const [started, setStarted] = useState(false);
  const [done, setDone] = useState(false);
  useGoatCounterHit();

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
      setDone(true);
      return;
    }
    const from = performance.now();
    let frame = 0;
    const step = (now: number) => {
      const t = Math.min(1, (now - from) / COUNT_UP_MS);
      setShown(Math.round(latest.current * (1 - (1 - t) ** 3)));
      if (t < 1) frame = requestAnimationFrame(step);
      else setDone(true);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [started]);

  useEffect(() => {
    latest.current = views;
  }, [views]);

  const value = done ? views : shown;

  return (
    <p ref={ref} className="mt-10 flex items-center justify-center gap-3 text-sm text-neutral-300" aria-live="off">
      <span className="relative flex size-2.5">
        <span className="absolute inline-flex size-full animate-ping rounded-full bg-orange-400/70 motion-reduce:hidden" />
        <span className="relative inline-flex size-2.5 rounded-full bg-orange-500" />
      </span>
      <span>
        Seen by <span className="font-mono text-base font-bold text-[#fbf8f4] tabular-nums">{value.toLocaleString("en-US")}</span> <TypewriterNoun className="inline-block min-w-[6.5rem] font-semibold text-orange-400" /> so far
      </span>
    </p>
  );
}
