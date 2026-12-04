"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { UiGlyph } from "@/components/ui-glyph";
import { useConsentBanner } from "@/components/consent/use-consent-banner";
import { useT } from "@/i18n/use-t";
import { dismissConsentBanner, openConsentBanner, setConsent } from "@/lib/consent";

// Sits above the mobile dock on small screens and the help button on large ones.
const POSITION =
  "fixed right-4 bottom-[calc(6rem+var(--safe-bottom))] z-[60] border border-border bg-card shadow-lg motion-safe:animate-in motion-safe:fade-in md:right-5 md:bottom-5 lg:bottom-20";

export function ConsentBanner() {
  const { t } = useT();
  const view = useConsentBanner();
  if (view === "hidden") return null;

  const dismiss = (
    <Button variant="ghost" size="icon-sm" onClick={dismissConsentBanner} aria-label={t("chrome.common.dismiss")}>
      <UiGlyph name="x" className="h-3.5 w-3.5" />
    </Button>
  );

  if (view === "collapsed") {
    return (
      <section aria-label={t("chrome.consent.title")} className={`${POSITION} flex items-center gap-1 rounded-full p-1`}>
        <Button variant="ghost" size="sm" className="rounded-full" aria-expanded={false} onClick={openConsentBanner}>
          {t("chrome.consent.title")}
        </Button>
        {dismiss}
      </section>
    );
  }

  return (
    <section aria-label={t("chrome.consent.title")} className={`${POSITION} w-[calc(100%-2rem)] max-w-xs rounded-xl p-4`}>
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-semibold text-foreground">{t("chrome.consent.title")}</p>
        {dismiss}
      </div>
      <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
        {t("chrome.consent.message")}{" "}
        <Link href="/privacy#website" className="text-foreground underline underline-offset-2">
          {t("chrome.consent.privacy")}
        </Link>
      </p>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <Button variant="outline" onClick={() => setConsent("denied")}>
          {t("chrome.consent.decline")}
        </Button>
        <Button variant="outline" onClick={() => setConsent("granted")}>
          {t("chrome.consent.accept")}
        </Button>
      </div>
    </section>
  );
}
