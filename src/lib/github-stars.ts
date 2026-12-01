/**
 * GitHub star count for the header button.
 *
 * The site is a static export, so the count has two sources: a value fetched
 * at build time (so the first paint already has a number) and a cached
 * browser refresh (so it does not go stale between deploys). Both fail soft:
 * with no number the button simply renders without the count.
 */

export const GITHUB_REPO = "GLINCKER/thesvg";
export const GITHUB_REPO_API = `https://api.github.com/repos/${GITHUB_REPO}`;

/** Rounds like GitHub's own badge: 3081 -> "3.1k", 12345 -> "12k", 987 -> "987". */
export function formatStarCount(count: number): string {
  if (!Number.isFinite(count) || count < 0) return "";
  if (count < 1000) return String(Math.round(count));
  const oneDecimal = (n: number) => n.toFixed(1).replace(/\.0$/, "");
  if (count < 10_000) {
    const k = Math.round(count / 100) / 10;
    // 9,950 and up rounds to 10.0, which reads better as a whole number.
    return k >= 10 ? "10k" : `${oneDecimal(k)}k`;
  }
  if (count < 1_000_000) {
    const k = Math.round(count / 1000);
    return k >= 1000 ? "1m" : `${k}k`;
  }
  return `${oneDecimal(Math.round(count / 100_000) / 10)}m`;
}

/** Full count with thousands separators for hover text: 3081 -> "3,081". */
export function formatStarCountExact(count: number): string {
  return Number.isFinite(count) && count >= 0 ? Math.round(count).toLocaleString("en-US") : "";
}

/** Reads `stargazers_count` out of a GitHub repo API payload, or null. */
export function parseStarCount(payload: unknown): number | null {
  if (typeof payload !== "object" || payload === null) return null;
  const value = (payload as { stargazers_count?: unknown }).stargazers_count;
  return typeof value === "number" && Number.isFinite(value) && value >= 0 ? value : null;
}

/** Build-time fetch. Uses GITHUB_TOKEN when present to avoid anonymous rate limits. */
export async function fetchRepoStars(): Promise<number | null> {
  try {
    const token = process.env.GITHUB_TOKEN;
    const res = await fetch(GITHUB_REPO_API, {
      // Static export: resolve once at build time.
      cache: "force-cache",
      headers: {
        Accept: "application/vnd.github+json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
    });
    if (!res.ok) return null;
    return parseStarCount(await res.json());
  } catch {
    return null;
  }
}
