// Public zone ids, set only in the production deploy so forks and local builds load no ads.
const SERVE = process.env.NEXT_PUBLIC_CARBON_SERVE ?? "";
const PLACEMENT = process.env.NEXT_PUBLIC_CARBON_PLACEMENT ?? "";

const ID_PATTERN = /^[A-Za-z0-9_-]+$/;

/** Matches Tailwind's `2xl`, where the icon page has room for a right rail. */
export const AD_COVER_QUERY = "(min-width: 1536px) and (min-height: 900px)";

/** `cover` is the tall unit for the rail; without it Carbon serves the compact one. */
export function carbonScriptUrl(cover: boolean, serve = SERVE, placement = PLACEMENT): string | null {
  if (!ID_PATTERN.test(serve) || !ID_PATTERN.test(placement)) return null;
  const query = new URLSearchParams({ serve, placement, ...(cover && { format: "cover" }) });
  return `https://cdn.carbonads.com/carbon.js?${query}`;
}

// Development only: real loads are opt-in and capped, so a reload loop cannot hammer the zone.
const DEV_LIMIT = Number(process.env.NEXT_PUBLIC_CARBON_DEV_HOURLY_LIMIT ?? 5);
const DEV_LOG_KEY = "thesvg:dev-ad-loads";
const HOUR_MS = 3_600_000;

/** True, and counted, while this browser is under its hourly cap. */
export function takeDevAdLoad(now = Date.now(), limit = DEV_LIMIT): boolean {
  try {
    const stored: unknown = JSON.parse(window.localStorage.getItem(DEV_LOG_KEY) ?? "[]");
    const recent = (Array.isArray(stored) ? stored : []).filter((t): t is number => typeof t === "number" && now - t < HOUR_MS);
    if (recent.length >= limit) return false;
    window.localStorage.setItem(DEV_LOG_KEY, JSON.stringify([...recent, now]));
    return true;
  } catch {
    // Without storage there is no way to count, so do not load.
    return false;
  }
}
