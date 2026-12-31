"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { UiGlyph } from "@/components/ui-glyph";
import { useConsentBanner } from "@/components/consent/use-consent-banner";
import { useT } from "@/i18n/use-t";
import { coversAd, pickCardSpot, type CardSpot } from "@/components/consent/covers-ad-slot";
import { dismissConsentBanner, openConsentBanner, setConsent } from "@/lib/consent";
import { cn } from "@/lib/utils";

// Above the mobile dock on small screens.
const SURFACE =
  "fixed bottom-[calc(6rem+var(--safe-bottom))] z-[60] border border-border bg-card shadow-lg motion-safe:animate-in motion-safe:fade-in md:bottom-5";
// The pill sits in the end corner, above the help button on large screens.
const PILL = "end-4 md:end-5 lg:bottom-20";
// A card in the end corner: a centred bar can cover the ad on wide screens.
const PANEL = "inset-x-4 mx-auto max-w-sm overflow-hidden rounded-2xl md:mx-0";
const SPOTS: Record<CardSpot, string> = {
  end: "md:start-auto md:end-5",
  start: "md:start-5 md:end-auto",
  top: "bottom-auto top-20 md:start-auto md:end-5 md:bottom-auto",
};

export function ConsentBanner() {
  const { t } = useT();
  const view = useConsentBanner();
  const panel = useRef<HTMLElement>(null);
  const [spot, setSpot] = useState<CardSpot>("end");
  const [pillCovers, setPillCovers] = useState(false);

  // An ad must never be covered: the card moves, and the pill steps out of sight until it has passed.
  useEffect(() => {
    if (view === "hidden") return;
    const place = () => {
      const node = panel.current;
      if (!node) return;
      if (view === "expanded") setSpot(pickCardSpot(node));
      else setPillCovers(coversAd(node));
    };
    const observer = new ResizeObserver(place);
    observer.observe(document.body);
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, { capture: true, passive: true });
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, { capture: true });
    };
  }, [view]);

  if (view === "hidden") return null;

  const dismiss = (
    <Button variant="ghost" size="icon-sm" onClick={dismissConsentBanner} aria-label={t("chrome.common.dismiss")}>
      <UiGlyph name="x" className="h-3.5 w-3.5" />
    </Button>
  );

  if (view === "collapsed") {
    return (
      <section
        ref={panel}
        aria-label={t("chrome.consent.title")}
        className={cn(SURFACE, PILL, "flex items-center gap-1 rounded-full p-1", pillCovers && "invisible")}
      >
        <Button variant="ghost" size="sm" className="rounded-full" aria-expanded={false} onClick={openConsentBanner}>
          {t("chrome.consent.title")}
        </Button>
        {dismiss}
      </section>
    );
  }

  return (
    <section
      ref={panel}
      aria-label={t("chrome.consent.title")}
      className={cn(SURFACE, PANEL, SPOTS[spot])}
    >
      <div className="flex flex-1 items-start gap-3 p-4">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-orange-500/10 ring-1 ring-orange-500/20">
          <UiGlyph name="cookie" look="outline" className="size-6 text-orange-500" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-foreground">{t("chrome.consent.title")}</p>
          <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
            {t("chrome.consent.message")}{" "}
            <Link href="/privacy#website" className="text-foreground underline underline-offset-2">
              {t("chrome.consent.privacy")}
            </Link>
          </p>
        </div>
        <span className="-me-1.5 -mt-1.5 shrink-0">{dismiss}</span>
      </div>
      {/* Both choices stay identical in size and style: neither is nudged. */}
      <div className="flex items-center justify-end gap-2 border-t border-border/60 bg-muted/40 px-4 py-2.5">
        <Button variant="outline" size="sm" className="min-w-24 rounded-full" onClick={() => setConsent("denied")}>
          <UiGlyph name="x" look="outline" plain className="size-3.5" />
          {t("chrome.consent.decline")}
        </Button>
        <Button variant="outline" size="sm" className="min-w-24 rounded-full" onClick={() => setConsent("granted")}>
          <UiGlyph name="check" look="outline" plain className="size-3.5" />
          {t("chrome.consent.accept")}
        </Button>
      </div>
    </section>
  );
}
