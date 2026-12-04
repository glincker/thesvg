"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { useConsentBanner } from "@/components/consent/use-consent-banner";
import { useT } from "@/i18n/use-t";
import { setConsent } from "@/lib/consent";

export function ConsentBanner() {
  const { t } = useT();
  const open = useConsentBanner();
  if (!open) return null;

  return (
    <section
      aria-label={t("chrome.consent.title")}
      className="fixed bottom-[calc(6rem+var(--safe-bottom))] left-1/2 z-[60] w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 rounded-xl border border-border bg-card p-4 shadow-xl motion-safe:animate-in motion-safe:fade-in md:bottom-6 md:left-6 md:translate-x-0"
    >
      <p className="text-sm font-semibold text-foreground">{t("chrome.consent.title")}</p>
      <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
        {t("chrome.consent.message")}{" "}
        <Link href="/privacy#website" className="text-foreground underline underline-offset-2">
          {t("chrome.consent.privacy")}
        </Link>
      </p>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <Button variant="outline" size="lg" onClick={() => setConsent("denied")}>
          {t("chrome.consent.decline")}
        </Button>
        <Button variant="outline" size="lg" onClick={() => setConsent("granted")}>
          {t("chrome.consent.accept")}
        </Button>
      </div>
    </section>
  );
}
