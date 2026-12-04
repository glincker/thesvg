"use client";

import { useSyncExternalStore } from "react";
import { isConsentBannerOpen, subscribeConsent } from "@/lib/consent";

/** False on the server so the static HTML never contains the banner. */
export function useConsentBanner(): boolean {
  return useSyncExternalStore(subscribeConsent, isConsentBannerOpen, () => false);
}
