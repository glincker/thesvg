import { GITHUB_REPO } from "@/lib/github-stars";

/** Views Google Analytics reported when the counter shipped (564), plus 600 from the last day that it had not counted yet. */
export const RECAP_VIEWS_HEADSTART = 564 + 600;

export const RECAP_VIEWS_URL = `https://raw.githubusercontent.com/${GITHUB_REPO}/recap-stats/recap-views.json`;
export const GOATCOUNTER_CODE = process.env.NEXT_PUBLIC_GOATCOUNTER_CODE ?? "";
const FETCH_TIMEOUT_MS = 2500;

/**
 * GoatCounter began after the headstart was taken, so its visits are new and add on top. PostHog's count overlaps the headstart,
 * so it only counts once it passes it. Ad blockers hide some visits from each tool, which is why the highest figure wins.
 */
export function mergeViews(posthog: number | null, goat: number | null): number {
  const valid = (n: number | null): number => (n !== null && Number.isFinite(n) && n > 0 ? Math.trunc(n) : 0);
  return Math.max(RECAP_VIEWS_HEADSTART + valid(goat), valid(posthog));
}

/** GoatCounter formats counts with spaces ("1 101 948"). */
export function parseGoatCount(raw: unknown): number | null {
  if (typeof raw !== "string") return null;
  const n = Number(raw.replace(/\s/g, ""));
  return Number.isFinite(n) && n >= 0 ? n : null;
}

async function getJson(url: string): Promise<unknown> {
  const response = await fetch(url, { signal: AbortSignal.timeout(FETCH_TIMEOUT_MS) });
  if (!response.ok) throw new Error(String(response.status));
  return response.json();
}

async function posthogViews(): Promise<number | null> {
  const json = await getJson(RECAP_VIEWS_URL);
  return typeof json === "object" && json !== null && "views" in json && typeof json.views === "number" ? json.views : null;
}

/** The script only loads on the recap, so the site total is the recap total. */
async function goatViews(): Promise<number | null> {
  if (!GOATCOUNTER_CODE) return null;
  const json = await getJson(`https://${GOATCOUNTER_CODE}.goatcounter.com/counter/TOTAL.json`);
  return typeof json === "object" && json !== null && "count" in json ? parseGoatCount(json.count) : null;
}

let pending: Promise<number> | null = null;

/** Reads every source once and shares the answer, so the header, the bubble and the finale ask only once. Never throws: a failed source just drops out of the merge. */
export function loadRecapViews(): Promise<number> {
  pending ??= readRecapViews();
  return pending;
}

/** Reads the sources again, for a page that stays open for a while. */
export function refreshRecapViews(): Promise<number> {
  pending = readRecapViews();
  return pending;
}

async function readRecapViews(): Promise<number> {
  const settled = await Promise.allSettled([posthogViews(), goatViews()]);
  const [posthog, goat] = settled.map((s) => (s.status === "fulfilled" ? s.value : null));
  return mergeViews(posthog ?? null, goat ?? null);
}
