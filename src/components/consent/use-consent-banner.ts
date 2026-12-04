"use client";

import { useSyncExternalStore } from "react";
import { getConsentView, subscribeConsent, type ConsentView } from "@/lib/consent";

/** Hidden on the server so the static HTML never contains the banner. */
export function useConsentBanner(): ConsentView {
  return useSyncExternalStore(subscribeConsent, getConsentView, () => "hidden");
}
