"use client";

import { UiGlyph } from "@/components/ui-glyph";
import type { RecapMusic } from "./use-recap-music";

/** Always visible, so the music is never a surprise: it says when it will start, and one click turns it on or off. */
export function MusicChip({ music }: Readonly<{ music: Pick<RecapMusic, "status" | "secondsLeft" | "toggle"> }>) {
  const { status, secondsLeft, toggle } = music;
  if (status === "unavailable") return null;
  const label =
    status === "playing" ? "Sound on, tap to pause" : status === "blocked" ? "Tap for sound" : status === "off" ? "Sound off, tap to play" : secondsLeft > 0 ? `Sound in ${secondsLeft}s` : "Sound on";
  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={status === "playing"}
      aria-label={status === "playing" ? "Mute the music" : "Play the music"}
      className="absolute bottom-9 left-3 z-30 flex items-center gap-2 rounded-full border border-[var(--glass-line)] bg-[var(--glass)] py-1.5 pr-3.5 pl-2.5 text-xs font-medium text-[var(--ink)] shadow-[inset_0_1px_0_rgba(255,255,255,0.4),0_14px_40px_-16px_rgba(0,0,0,0.6)] backdrop-blur-xl transition hover:-translate-y-0.5 hover:border-orange-400 focus-visible:ring-2 focus-visible:ring-orange-400 focus-visible:outline-none sm:left-5"
    >
      <span className="relative flex size-5 items-center justify-center">
        {status === "blocked" || status === "waiting" ? <span className="absolute inline-flex size-full animate-ping rounded-full bg-orange-400/50 motion-reduce:hidden" /> : null}
        <UiGlyph name={status === "playing" ? "audio-lines" : "volume"} className="relative size-4" />
      </span>
      <span className="tabular-nums">{label}</span>
    </button>
  );
}
