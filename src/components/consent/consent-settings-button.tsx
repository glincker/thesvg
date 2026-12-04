"use client";

import { Button } from "@/components/ui/button";
import { openConsentBanner } from "@/lib/consent";

export function ConsentSettingsButton() {
  return (
    <Button variant="outline" size="sm" onClick={openConsentBanner}>
      Change cookie settings
    </Button>
  );
}
