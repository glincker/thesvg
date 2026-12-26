"use client";

import type { PointerEvent } from "react";
import { UiGlyph } from "@/components/ui-glyph";

export interface SceneMark {
  label: string;
  /** Static Tailwind class for the marker position, so no inline style is needed. */
  pos: string;
}

interface TransportProps {
  scenes: SceneMark[];
  /** Whether the dock is showing. When it is not, only a thin progress line stays. */
  open: boolean;
  onHover: (hovering: boolean) => void;
  active: number;
  playing: boolean;
  reverse: boolean;
  rate: number;
  onPlayToggle: () => void;
  onPrev: () => void;
  onNext: () => void;
  onStart: () => void;
  onEnd: () => void;
  onReverse: () => void;
  onRate: (rate: number) => void;
  onSeek: (fraction: number) => void;
  onJump: (index: number) => void;
  music: { playing: boolean; volume: number; onToggle: () => void; onVolume: (v: number) => void };
}

const RATES = [1, 1.5, 2];
const BTN = "flex h-9 min-w-9 items-center justify-center gap-1 rounded-full px-2.5 text-xs font-medium text-[var(--ink)] transition hover:bg-white/15 focus-visible:ring-2 focus-visible:ring-orange-400 focus-visible:outline-none";
const DOCK = "border border-[var(--glass-line)] bg-[var(--glass)] shadow-[inset_0_1px_0_rgba(255,255,255,0.4),0_18px_50px_-18px_rgba(0,0,0,0.6)] backdrop-blur-xl";

/**
 * Video-style controls that stay out of the way: a thin progress line is always there, and the full dock
 * (play either way, hop between scenes, jump to either end, scrub) slides up when you reach for the bottom edge.
 */
export function Transport(p: Readonly<TransportProps>) {
  const seek = (e: PointerEvent<HTMLDivElement>): void => {
    const rect = e.currentTarget.getBoundingClientRect();
    p.onSeek(Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width)));
  };
  const shown = p.open;
  return (
    <div dir="ltr" className="pointer-events-none absolute inset-x-0 bottom-0 z-30 flex flex-col items-center gap-2 pb-0">
      <div
        role="toolbar"
        aria-label="Recap playback"
        aria-hidden={!shown}
        onPointerEnter={() => p.onHover(true)}
        onPointerLeave={() => p.onHover(false)}
        onFocus={() => p.onHover(true)}
        onBlur={() => p.onHover(false)}
        className={`flex max-w-[calc(100%-1.5rem)] flex-wrap items-center justify-center gap-0.5 rounded-full px-1.5 py-1 transition-all duration-300 ${DOCK} ${shown ? "pointer-events-auto translate-y-0 opacity-100" : "pointer-events-none translate-y-8 opacity-0"}`}
      >
        <button type="button" tabIndex={shown ? 0 : -1} onClick={p.onStart} className={BTN} aria-label="Jump to the start">Start</button>
        <button type="button" tabIndex={shown ? 0 : -1} onClick={p.onPrev} className={BTN} aria-label="Previous scene"><UiGlyph name="arrow-left" className="size-4" /></button>
        <button type="button" tabIndex={shown ? 0 : -1} onClick={p.onPlayToggle} aria-pressed={p.playing} className="flex h-9 items-center gap-1.5 rounded-full bg-[var(--ink)] px-4 text-xs font-semibold text-[var(--bg)] shadow-lg transition hover:opacity-90 focus-visible:ring-2 focus-visible:ring-orange-400 focus-visible:outline-none">
          <UiGlyph name={p.playing ? "pause" : "play"} className="size-4" plain />
          {p.playing ? "Pause" : p.reverse ? "Play back" : "Watch"}
        </button>
        <button type="button" tabIndex={shown ? 0 : -1} onClick={p.onNext} className={BTN} aria-label="Next scene"><UiGlyph name="arrow-right" className="size-4" /></button>
        <button type="button" tabIndex={shown ? 0 : -1} onClick={p.onEnd} className={BTN} aria-label="Jump to the share card">End</button>
        <span aria-hidden="true" className="mx-1 h-5 w-px bg-[var(--glass-line)]" />
        <button type="button" tabIndex={shown ? 0 : -1} onClick={p.onReverse} aria-pressed={p.reverse} aria-label="Play in reverse" className={`${BTN} ${p.reverse ? "bg-white/20" : ""}`}><UiGlyph name="arrow-left-right" className="size-4" />Reverse</button>
        {RATES.map((r) => (
          <button key={r} type="button" tabIndex={shown ? 0 : -1} onClick={() => p.onRate(r)} aria-pressed={p.rate === r} className={`${BTN} ${p.rate === r ? "bg-white/20" : "opacity-70"}`}>{r}x</button>
        ))}
        <span aria-hidden="true" className="mx-1 h-5 w-px bg-[var(--glass-line)]" />
        <button type="button" tabIndex={shown ? 0 : -1} onClick={p.music.onToggle} aria-pressed={p.music.playing} aria-label={p.music.playing ? "Mute the music" : "Play the music"} className={`${BTN} ${p.music.playing ? "bg-white/20" : "opacity-70"}`}>
          <UiGlyph name={p.music.playing ? "audio-lines" : "volume"} className="size-4" />
        </button>
        <input type="range" min={0} max={1} step={0.01} tabIndex={shown ? 0 : -1} value={p.music.volume} onChange={(e) => p.music.onVolume(Number(e.target.value))} aria-label="Music volume" className="h-1 w-16 cursor-pointer accent-orange-500 sm:w-20" />
        <span className="mx-2 hidden w-44 truncate text-xs tabular-nums text-[var(--muted)] sm:block" aria-live="polite">{String(p.active + 1).padStart(2, "0")} {p.scenes[p.active]?.label}</span>
      </div>
      <div
        role="slider"
        tabIndex={0}
        aria-label="Scrub the recap"
        aria-valuemin={0}
        aria-valuemax={p.scenes.length - 1}
        aria-valuenow={p.active}
        aria-valuetext={p.scenes[p.active]?.label}
        onPointerEnter={() => p.onHover(true)}
        onPointerLeave={() => p.onHover(false)}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          seek(e);
        }}
        onPointerMove={(e) => e.buttons === 1 && seek(e)}
        className={`group pointer-events-auto relative w-full cursor-pointer touch-none transition-all duration-300 focus-visible:outline-none ${shown ? "h-6 max-w-5xl px-3" : "h-3"}`}
      >
        <div className={`absolute inset-x-0 bottom-0 overflow-hidden bg-[var(--glass-line)] transition-all ${shown ? "bottom-2.5 mx-3 h-1.5 rounded-full" : "h-[3px]"}`}>
          <div data-recap-fill className="h-full w-0 bg-orange-500" />
        </div>
        {p.scenes.map((s, i) => (
          <button key={s.label} type="button" tabIndex={-1} aria-label={`Go to ${s.label}`} onPointerDown={(e) => e.stopPropagation()} onClick={() => p.onJump(i)} className={`group/mark absolute bottom-0.5 ${s.pos} flex h-5 w-5 -translate-x-1/2 items-center justify-center transition-opacity duration-300 ${shown ? "opacity-100" : "pointer-events-none opacity-0"}`}>
            <span className={`h-2 w-2 rounded-full ring-2 ring-[var(--bg)] transition ${i <= p.active ? "bg-orange-500" : "bg-[var(--muted)]"} group-hover/mark:scale-150`} />
            <span className={`pointer-events-none absolute bottom-6 hidden rounded-full px-2.5 py-1 text-[11px] whitespace-nowrap text-[var(--ink)] group-hover/mark:block ${DOCK}`}>{s.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
