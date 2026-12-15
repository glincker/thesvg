import { GITHUB_REPO } from "@/lib/github-stars";

/** Views Google Analytics reported when the counter shipped. It is a floor, bump it when you re-read GA. */
export const RECAP_VIEWS_HEADSTART = 564;

export const RECAP_VIEWS_URL = `https://raw.githubusercontent.com/${GITHUB_REPO}/recap-stats/recap-views.json`;
export const GOATCOUNTER_CODE = process.env.NEXT_PUBLIC_GOATCOUNTER_CODE ?? "";
const FETCH_TIMEOUT_MS = 2500;

/** Ad blockers hide some visits from each tool, so the highest count is the closest to the truth. */
export function mergeViews(counts: ReadonlyArray<number | null>): number {
  return counts.reduce<number>((best, n) => (n !== null && Number.isFinite(n) && n > best ? Math.trunc(n) : best), RECAP_VIEWS_HEADSTART);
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

/** Reads every source, never throws: a failed source just drops out of the merge. */
export async function loadRecapViews(): Promise<number> {
  const settled = await Promise.allSettled([posthogViews(), goatViews()]);
  return mergeViews(settled.map((s) => (s.status === "fulfilled" ? s.value : null)));
}
