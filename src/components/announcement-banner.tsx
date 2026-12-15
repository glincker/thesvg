"use client";

import Link from "next/link";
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

  if (dismissed) return null;
  const dismiss = (): void => {
    try {
      window.localStorage.setItem(STORAGE_KEY, "1");
    } catch {
      /* storage can be blocked, the bar then returns next visit */
    }
    window.dispatchEvent(new Event(CHANGE_EVENT));
  };
  return (
    <div ref={ref} role="region" aria-label="Announcement" className="sticky top-0 z-[60] flex flex-wrap items-center justify-center gap-x-4 gap-y-1 bg-orange-500 px-4 py-2 text-center text-sm font-medium text-neutral-950">
      <span>The theSVG recap 2026 is here. 2027: visual CSS, a design system, AI readiness.</span>
      <Link href="/recap/2026" className="rounded-full bg-neutral-950 px-3 py-1 text-xs font-semibold text-white hover:bg-neutral-800">Watch the recap</Link>
      <Link href="/recap/2026#2027" className="text-xs underline underline-offset-4">What is next</Link>
      <button type="button" onClick={dismiss} className="text-xs underline underline-offset-4 hover:no-underline">Dismiss</button>
    </div>
  );
}
