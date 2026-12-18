import iconTones from "@/data/icon-tones.json";
import type { IconTone } from "@/lib/icon-tone";

/**
 * Small-tile helpers for logos that would otherwise disappear: near-white
 * marks get a shadow on the artwork (the look the icon page uses), and
 * near-black marks get a light plate in dark mode only. Used where a tile
 * is too small for the full adaptive preview surface (recents, strips).
 */
function toneOf(slug: string): IconTone {
  return (iconTones as Record<string, IconTone>)[slug] ?? "neutral";
}

/**
 * Soft shadow hugging the artwork edge, for the icon detail page: near-black art gets a faint light halo in
 * dark mode, near-white art a faint dark one in light mode. The artwork and its tile stay untouched.
 */
export function edgeShadowClass(tone: IconTone): string {
  if (tone === "dark") return "dark:[filter:drop-shadow(0_0_1px_rgb(255_255_255/0.8))_drop-shadow(0_0_7px_rgb(255_255_255/0.28))]";
  if (tone === "light") return "[filter:drop-shadow(0_0_1px_rgb(0_0_0/0.5))_drop-shadow(0_1px_6px_rgb(0_0_0/0.22))] dark:[filter:none]";
  return "";
}

/** Tone of one variant's file: mono is always painted black in an <img>, default and wordmark use the brand color. */
export function variantTone(variant: string, iconTone: IconTone): IconTone {
  if (variant === "mono") return "dark";
  return variant === "default" || variant === "wordmark" ? iconTone : "neutral";
}

/** Class for the <img>: a shadow so white marks read on a light tile. */
export function logoImgClass(slug: string): string {
  return toneOf(slug) === "light"
    ? "drop-shadow-[0_1px_3px_rgba(0,0,0,0.55)]"
    : "";
}

/** Class for the tile behind the <img>: a light plate for black marks in dark mode. */
export function logoPlateClass(slug: string): string {
  return toneOf(slug) === "dark" ? "dark:bg-neutral-200" : "";
}
