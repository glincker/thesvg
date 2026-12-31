"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { AD_COVER_QUERY, carbonScriptUrl, takeDevAdLoad } from "@/lib/ads";
import { cn } from "@/lib/utils";

// No resize listener on purpose: Carbon allows one load per page view.
const noSubscribe = () => () => {};

// Carbon ships the compact unit unstyled; this only lays it out, nothing is hidden.
const COMPACT =
  "min-h-[13rem] rounded-xl border border-border/60 bg-card p-3 text-center text-xs leading-relaxed text-muted-foreground shadow-sm [&_.carbon-wrap]:flex [&_.carbon-wrap]:flex-col [&_.carbon-wrap]:items-center [&_.carbon-wrap]:gap-2 [&_.carbon-poweredby]:mt-2 [&_.carbon-poweredby]:block [&_.carbon-poweredby]:text-[10px] [&_.carbon-poweredby]:opacity-70";

// The same compact unit laid out sideways: image, then text.
const STRIP =
  "min-h-[8.5rem] items-center rounded-2xl border border-border/50 bg-card/60 p-3 text-start text-xs leading-relaxed text-muted-foreground [&_.carbon-wrap]:flex [&_.carbon-wrap]:items-center [&_.carbon-wrap]:gap-3 [&_.carbon-img]:shrink-0 [&_.carbon-poweredby]:mt-1.5 [&_.carbon-poweredby]:block [&_.carbon-poweredby]:text-end [&_.carbon-poweredby]:text-[10px] [&_.carbon-poweredby]:opacity-70";

// The compact unit filling one icon-grid cell.
const CARD =
  "h-full w-full flex-col items-center justify-start rounded-2xl border border-border/50 bg-card p-3 text-center text-xs leading-relaxed text-muted-foreground [&_.carbon-wrap]:flex [&_.carbon-wrap]:flex-col [&_.carbon-wrap]:items-center [&_.carbon-wrap]:gap-2 [&_.carbon-poweredby]:mt-2 [&_.carbon-poweredby]:block [&_.carbon-poweredby]:text-[10px] [&_.carbon-poweredby]:opacity-70 [&_img]:h-auto [&_img]:max-w-full";

// Local work must never call Carbon: repeat loads from a dev machine can get the zone flagged.
const IS_DEV = process.env.NODE_ENV === "development";
const DEV_ADS = process.env.NEXT_PUBLIC_CARBON_DEV === "1";

const STYLES = { side: COMPACT, strip: STRIP, card: CARD };

// The last loaded unit, so filtering, scrolling or moving it on one page never requests a second ad.
let loaded: { key: string; holder: HTMLElement } | null = null;

// Stands in with Carbon's own class names, so each variant lays it out exactly like a real unit.
function DevPreview() {
  return (
    <span className="carbon-wrap flex flex-col items-center gap-2">
      <span className="carbon-img flex h-[100px] w-[130px] items-center justify-center rounded-md border border-dashed border-orange-500/40 bg-[repeating-linear-gradient(135deg,rgba(249,115,22,0.10)_0_8px,transparent_8px_16px)] text-sm font-semibold text-orange-600 dark:text-orange-400">
        Ad
      </span>
      <span className="flex flex-col items-center gap-1.5">
        <span className="h-2 w-32 rounded-full bg-muted-foreground/20" />
        <span className="h-2 w-28 rounded-full bg-muted-foreground/15" />
        <span className="h-2 w-20 rounded-full bg-muted-foreground/10" />
        <span className="carbon-poweredby mt-1 text-[10px] opacity-70">Preview, no request in development</span>
      </span>
    </span>
  );
}

/** One Carbon unit. Placement rules live in AGENTS.md under Ad Rules. */
export function CarbonAd({ variant = "side" }: Readonly<{ variant?: keyof typeof STYLES }>) {
  const slot = useRef<HTMLDivElement>(null);
  const [blocked, setBlocked] = useState(false);
  const [held, setHeld] = useState(IS_DEV && !DEV_ADS);
  const rail = useSyncExternalStore(
    noSubscribe,
    () => variant === "side" && window.matchMedia(AD_COVER_QUERY).matches,
    () => false,
  );
  const src = carbonScriptUrl(rail);

  useEffect(() => {
    const node = slot.current;
    if (!node || !src || (IS_DEV && !DEV_ADS)) return;
    const key = `${src}|${window.location.pathname}`;
    // A unit still on its way counts too, so a remount mid-load does not ask for a second one.
    const reused = loaded?.key === key && loaded.holder.hasChildNodes() ? loaded.holder : null;
    const holder = reused ?? document.createElement("div");
    node.appendChild(holder);
    // Deferred so a mount that is torn down at once (Strict Mode, hydration, fast navigation) never requests an ad.
    const timer = reused
      ? undefined
      : window.setTimeout(() => {
          if (IS_DEV && !takeDevAdLoad()) {
            setHeld(true);
            return;
          }
          const script = document.createElement("script");
          // Carbon finds its insertion point by this id.
          script.id = "_carbonads_js";
          script.async = true;
          script.src = src;
          // A slow request from an earlier page must not clear a newer unit.
          const forget = () => {
            if (loaded?.holder === holder) loaded = null;
          };
          script.onerror = () => {
            forget();
            setBlocked(true);
          };
          // Carbon draws nowhere if the page dropped the holder first, so do not keep that one.
          script.onload = () => {
            if (!holder.isConnected) forget();
          };
          loaded = { key, holder };
          holder.appendChild(script);
        });
    return () => {
      window.clearTimeout(timer);
      holder.remove();
    };
  }, [src]);

  // A blocked script leaves no empty gap. The development preview needs no zone ids.
  if (blocked || (!src && !held)) return null;
  return (
    <div
      ref={slot}
      dir="ltr"
      data-testid="carbon-slot" data-ad-slot=""
      className={cn("flex justify-center", !rail && STYLES[variant])}
    >
      {held && <DevPreview />}
    </div>
  );
}
