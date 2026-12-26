"use client";

import { useEffect, useState } from "react";
import { MUSIC_ARTIST, MUSIC_TITLE } from "@/lib/recap-music";
import type { RecapMusic } from "./use-recap-music";

/** Scroll distance, in screens, after which the chip shrinks to a small button. */
const SHRINK_SCREENS = 0.3;
const BARS = ["[animation-delay:0ms]", "[animation-delay:-300ms]", "[animation-delay:-600ms]"];

function Equalizer({ live }: Readonly<{ live: boolean }>) {
  return (
    <span aria-hidden="true" className="flex h-4 items-end gap-[3px]">
      {BARS.map((delay) => (
        <span key={delay} className={`h-full w-[3px] origin-bottom rounded-full bg-orange-500 ${live ? `music-eq-bar ${delay}` : "scale-y-[0.35]"}`} />
      ))}
    </span>
  );
}

/**
 * Always visible, so the music is never a surprise: it names the track, says when it will start and one click turns it on or off.
 * Once the visitor scrolls it shrinks to a small button at the bottom corner and opens again on hover or focus.
 */
export function MusicChip({ music }: Readonly<{ music: Pick<RecapMusic, "status" | "secondsLeft" | "toggle"> }>) {
  const { status, secondsLeft, toggle } = music;
  const [small, setSmall] = useState(false);

  useEffect(() => {
    const onScroll = () => setSmall(window.scrollY > window.innerHeight * SHRINK_SCREENS);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  if (status === "unavailable") return null;
  const playing = status === "playing";
  const line =
    playing ? "Sound on, tap to pause" : status === "blocked" ? "Tap anywhere for sound" : status === "off" ? "Sound off, tap to play" : secondsLeft > 0 ? `Sound in ${secondsLeft}s` : "Sound on";
  const reveal = small ? "max-w-0 opacity-0 group-hover:max-w-52 group-hover:opacity-100 group-focus-visible:max-w-52 group-focus-visible:opacity-100" : "max-w-52 opacity-100";

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={playing}
      aria-label={`${playing ? "Mute" : "Play"} the music, ${MUSIC_TITLE} by ${MUSIC_ARTIST}`}
      className="group absolute bottom-9 start-3 z-30 flex h-9 items-center rounded-full border border-[var(--glass-line)] bg-[var(--glass)] px-3 text-start text-xs text-[var(--ink)] shadow-[inset_0_1px_0_rgba(255,255,255,0.4),0_14px_40px_-16px_rgba(0,0,0,0.6)] backdrop-blur-xl transition-all duration-300 hover:-translate-y-0.5 hover:border-orange-400 focus-visible:ring-2 focus-visible:ring-orange-400 focus-visible:outline-none sm:start-5"
    >
      <span className="relative flex size-4 shrink-0 items-center justify-center">
        {status === "blocked" || status === "waiting" ? <span className="absolute -inset-1.5 animate-ping rounded-full bg-orange-400/40 motion-reduce:hidden" /> : null}
        <Equalizer live={playing} />
      </span>
      <span className={`overflow-hidden whitespace-nowrap transition-all duration-300 ${reveal}`}>
        <span className="ms-2.5 block text-[11px] leading-tight font-semibold">
          {MUSIC_TITLE} <span className="font-normal text-[var(--muted)]">by {MUSIC_ARTIST}</span>
        </span>
        <span className="ms-2.5 block text-[10px] leading-tight text-[var(--muted)] tabular-nums">{line}</span>
      </span>
    </button>
  );
}
