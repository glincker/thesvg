"use client";

import { useSyncExternalStore } from "react";
import { subscribeViews, viewsServerSnapshot, viewsSnapshot } from "@/lib/recap-views-live";

/** The view count shared by the whole page: it starts from the headstart, follows the real count and ticks up gently while the page is open. */
export function useRecapViews(): number {
  return useSyncExternalStore(subscribeViews, viewsSnapshot, viewsServerSnapshot);
}
