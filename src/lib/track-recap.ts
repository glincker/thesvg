"use client";

import { capture } from "@/lib/analytics";

/**
 * Anonymous product analytics for the 2026 recap. Everything goes through the shared capture(), so
 * the consent choice and the local-dev guard already apply. The visitor's name is never sent, only
 * whether one was typed, and tool picks are public brand slugs.
 */

const ONCE_PREFIX = "thesvg-recap-once-";

/** True the first time a key is seen in this tab session, so view events do not repeat on every scroll. */
function firstTime(key: string): boolean {
  try {
    const full = ONCE_PREFIX + key;
    if (window.sessionStorage.getItem(full) === "1") return false;
    window.sessionStorage.setItem(full, "1");
  } catch {
    // Storage blocked: count it, a repeat is better than losing the event.
  }
  return true;
}

export type RecapSurface = "announcement_bar" | "home_slide";
export type RecapSurfaceAction = "viewed" | "clicked" | "dismissed";
export type RecapShareAction = "download_image" | "download_video" | "download_gif" | "share_gif" | "copy_text" | "post";

/** The bar and the home slide are the two doors into the recap, so their funnels are tracked the same way. */
export function trackRecapSurface(surface: RecapSurface, action: RecapSurfaceAction, target?: string): void {
  if (action === "viewed" && !firstTime(`${surface}-viewed`)) return;
  capture("recap_entry_point", { surface, action, target: target ?? null });
}

export function trackRecapViewed(): void {
  if (!firstTime("viewed")) return;
  const fromSite = typeof document !== "undefined" && document.referrer.includes(window.location.host);
  capture("recap_viewed", { from_site: fromSite });
}

export function trackRecapScene(index: number, label: string): void {
  if (!firstTime(`scene-${index}`)) return;
  capture("recap_scene_reached", { index, label });
}

export function trackRecapCompleted(): void {
  if (!firstTime("completed")) return;
  capture("recap_completed");
}

export function trackRecapWatch(action: "start" | "stop", rate: number, reverse: boolean): void {
  capture("recap_watch_mode", { action, rate, reverse });
}

export function trackRecapMusic(action: "start" | "mute"): void {
  capture("recap_music", { action });
}

export function trackRecapPicks(tools: readonly string[], hasName: boolean): void {
  capture("recap_picks_started", { tools, tool_count: tools.length, has_name: hasName });
}

export function trackRecapShare(action: RecapShareAction, platform?: string): void {
  capture("recap_share", { action, platform: platform ?? null });
}
