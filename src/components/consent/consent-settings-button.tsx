"use client";

import { Button } from "@/components/ui/button";
import { useT } from "@/i18n/use-t";
import { openConsentBanner } from "@/lib/consent";

export function ConsentSettingsButton() {
  const { t } = useT();
  return (
    <Button variant="outline" size="sm" onClick={openConsentBanner}>
      {t("chrome.consent.settings")}
    </Button>
  );
}
