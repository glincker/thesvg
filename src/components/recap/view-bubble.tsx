"use client";

import { useEffect, useState } from "react";
import { UiGlyph } from "@/components/ui-glyph";
import { TypewriterNoun } from "./typewriter-noun";
import { useRecapViews } from "./use-recap-views";

/** When each pop up appears, in seconds after the page opens. It is shown for a few seconds, then slips away. */
const APPEAR_AT_S = [9, 50, 110];
const SHOWN_FOR_MS = 8500;
const DISMISS_KEY = "thesvg-recap-bubble-dismissed";

function wasDismissed(): boolean {
  try {
    return window.sessionStorage.getItem(DISMISS_KEY) === "1";
  } catch {
    return false;
  }
}

/** A small bubble that rises, shows the count and leaves, a few times. One tap on the close button ends it for the visit. */
export function ViewBubble() {
  const views = useRecapViews();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (wasDismissed()) return;
    const timers: number[] = [];
    APPEAR_AT_S.forEach((at) => {
      timers.push(window.setTimeout(() => setVisible(true), at * 1000));
      timers.push(window.setTimeout(() => setVisible(false), at * 1000 + SHOWN_FOR_MS));
    });
    return () => timers.forEach((t) => window.clearTimeout(t));
  }, []);

  const dismiss = () => {
    setVisible(false);
    try {
      window.sessionStorage.setItem(DISMISS_KEY, "1");
    } catch {
      // Without storage it simply comes back on the next timer.
    }
  };

  return (
    <div
      role="status"
      aria-live="polite"
      aria-hidden={!visible}
      className={`absolute right-3 bottom-16 z-30 flex items-center gap-3 rounded-2xl border border-[var(--glass-line)] bg-[var(--glass)] py-2.5 pr-2.5 pl-3.5 text-xs text-[var(--ink)] shadow-[inset_0_1px_0_rgba(255,255,255,0.4),0_14px_40px_-16px_rgba(0,0,0,0.6)] backdrop-blur-xl transition-all duration-500 motion-reduce:transition-none sm:right-5 ${visible ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-4 opacity-0"}`}
    >
      <span className="relative flex size-2.5">
        <span className="absolute inline-flex size-full animate-ping rounded-full bg-orange-400/70 motion-reduce:hidden" />
        <span className="relative inline-flex size-2.5 rounded-full bg-orange-500" />
      </span>
      <span>
        You joined <span className="font-mono text-sm font-bold tabular-nums">{views.toLocaleString("en-US")}</span> <TypewriterNoun className="inline-block min-w-[6.5rem] font-semibold text-orange-500" />
      </span>
      <button type="button" tabIndex={visible ? 0 : -1} onClick={dismiss} aria-label="Close" className="flex size-6 items-center justify-center rounded-full text-[var(--muted)] transition hover:bg-white/15 hover:text-[var(--ink)]">
        <UiGlyph name="x" className="size-3.5" plain />
      </button>
    </div>
  );
}
