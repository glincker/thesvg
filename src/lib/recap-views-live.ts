import { RECAP_VIEWS_HEADSTART, refreshRecapViews } from "@/lib/recap-views";

const REFRESH_MS = 120_000;
const TICK_MIN_MS = 6000;
const TICK_SPAN_MS = 8000;
/** The gentle tick never runs further ahead of the real number than this share, and a refresh absorbs it. */
const TICK_CAP_SHARE = 0.02;
const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";

let real = RECAP_VIEWS_HEADSTART;
let bonus = 0;
let refreshTimer = 0;
let tickTimer = 0;
const listeners = new Set<() => void>();

const emit = (): void => listeners.forEach((l) => l());
const cap = (): number => Math.ceil(real * TICK_CAP_SHARE);

function refresh(): void {
  void refreshRecapViews().then((n) => {
    // The shown number never steps back: whatever the real count gained is taken out of the ticks first.
    bonus = Math.max(0, bonus - (n - real));
    real = n;
    emit();
  });
}

function tick(): void {
  if (bonus < cap()) {
    bonus += 1;
    emit();
  }
  tickTimer = window.setTimeout(tick, TICK_MIN_MS + Math.random() * TICK_SPAN_MS);
}

function start(): void {
  refresh();
  refreshTimer = window.setInterval(refresh, REFRESH_MS);
  if (!window.matchMedia(REDUCED_MOTION).matches) tickTimer = window.setTimeout(tick, TICK_MIN_MS);
}

function stop(): void {
  window.clearInterval(refreshTimer);
  window.clearTimeout(tickTimer);
}

/** One shared number for every place on the page, so the header, the bubble and the finale always agree. */
export function subscribeViews(listener: () => void): () => void {
  listeners.add(listener);
  if (listeners.size === 1) start();
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) stop();
  };
}

export const viewsSnapshot = (): number => real + bonus;
export const viewsServerSnapshot = (): number => RECAP_VIEWS_HEADSTART;
