"use client";

import { Button } from "@/components/ui/button";
import { UiGlyph } from "@/components/ui-glyph";
import { useT } from "@/i18n/use-t";
import { openConsentBanner } from "@/lib/consent";

export function ConsentSettingsButton({ footer = false }: { footer?: boolean }) {
  const { t } = useT();
  if (footer) {
    return (
      <Button variant="link" onClick={openConsentBanner} className="group h-auto w-fit gap-2 p-0 text-sm font-normal text-muted-foreground no-underline hover:text-foreground hover:no-underline">
        <UiGlyph name="settings" className="size-4.5 shrink-0 text-foreground/70 transition-colors group-hover:text-orange-500" />
        {t("chrome.consent.title")}
      </Button>
    );
  }
  return (
    <Button variant="outline" size="sm" onClick={openConsentBanner}>
      {t("chrome.consent.settings")}
    </Button>
  );
}
