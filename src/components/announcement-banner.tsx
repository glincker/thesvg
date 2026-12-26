"use client";

import { BrandName, withBrand } from "@/components/brand-name";
import Link from "next/link";
import { DriftDots } from "@/lib/dots";
import { trackRecapSurface } from "@/lib/track-recap";
import { UiGlyph } from "@/components/ui-glyph";
import { useEffect, useRef, useSyncExternalStore } from "react";

const STORAGE_KEY = "thesvg-banner-recap-2026";
const CHANGE_EVENT = "thesvg-banner-change";

function read(): boolean {
  try {
    return window.localStorage.getItem(STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}
function subscribe(notify: () => void): () => void {
  window.addEventListener(CHANGE_EVENT, notify);
  return () => window.removeEventListener(CHANGE_EVENT, notify);
}

/** Slim announcement bar above the header. Remembers a dismissal in this browser. */
export function AnnouncementBanner() {
  const dismissed = useSyncExternalStore(subscribe, read, () => true);
  const ref = useRef<HTMLDivElement>(null);

  // The header and sidebars offset themselves by --banner-h, so keep it equal to the bar's real height.
  useEffect(() => {
    const el = ref.current;
    if (!el || dismissed) return;
    const root = document.documentElement;
    const sync = (): void => root.style.setProperty("--banner-h", `${el.offsetHeight}px`);
    sync();
    const ro = new ResizeObserver(sync);
    ro.observe(el);
    return () => {
      ro.disconnect();
      root.style.setProperty("--banner-h", "0px");
    };
  }, [dismissed]);

  useEffect(() => {
    if (!dismissed) trackRecapSurface("announcement_bar", "viewed");
  }, [dismissed]);

  if (dismissed) return null;
  const dismiss = (): void => {
    trackRecapSurface("announcement_bar", "dismissed");
    try {
      window.localStorage.setItem(STORAGE_KEY, "1");
    } catch {
      /* storage can be blocked, the bar then returns next visit */
    }
    window.dispatchEvent(new Event(CHANGE_EVENT));
  };
  return (
    <div ref={ref} role="region" aria-label="Announcement" className="sticky top-0 z-[60] overflow-hidden bg-neutral-950 text-neutral-100">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(60rem_8rem_at_20%_-40%,rgba(249,115,22,0.55),transparent),radial-gradient(40rem_8rem_at_85%_140%,rgba(251,146,60,0.35),transparent)]" />
      <DriftDots className="pointer-events-none absolute inset-0" />
      <div className="banner-sheen pointer-events-none absolute inset-y-0 start-0 w-1/4 bg-gradient-to-r from-transparent via-white/10 to-transparent" />
      <div className="relative mx-auto flex max-w-7xl flex-wrap items-center justify-center gap-x-4 gap-y-2 px-4 py-2.5 text-sm">
        <span className="inline-flex items-center gap-2">
          <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className="size-5 shrink-0">
            <path d="M7 7 L17 7 L17 17 L7 17 Z" fill="#f97316" />
            <path d="M3 5 A2 2 0 0 1 5 3 L15 3 A2 2 0 0 1 17 5 L17 7 L19 7 A2 2 0 0 1 21 9 L21 19 A2 2 0 0 1 19 21 L9 21 A2 2 0 0 1 7 19 L7 17 L5 17 A2 2 0 0 1 3 15 Z" stroke="#fbf8f4" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <span className="rounded-full bg-orange-500 px-2 py-0.5 text-[10px] font-bold tracking-wider text-neutral-950 uppercase">New</span>
          <span className="font-semibold">The <BrandName /> 2026 recap is live</span>
        </span>
        <span className="hidden text-neutral-300 md:inline">Then 2027: visual CSS, our own design system, AI readiness.</span>
        <Link href="/recap/2026" onClick={() => trackRecapSurface("announcement_bar", "clicked", "watch_button")} className="recap-cta inline-flex items-center gap-1.5 rounded-full bg-orange-500 px-4 py-1.5 text-xs font-semibold text-neutral-950 transition hover:-translate-y-0.5 hover:bg-orange-400">
          Watch it in 90 seconds
          <UiGlyph name="arrow-right" className="size-3.5" plain />
        </Link>
        <Link href="/recap/2026#2027" onClick={() => trackRecapSurface("announcement_bar", "clicked", "whats_next")} className="text-xs text-neutral-300 underline underline-offset-4 hover:text-white">What is next</Link>
        <button type="button" onClick={dismiss} className="text-xs text-neutral-400 underline underline-offset-4 hover:text-white">Dismiss</button>
      </div>
    </div>
  );
}
