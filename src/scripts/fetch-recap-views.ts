/**
 * Pulls the recap_viewed totals out of PostHog (HogQL Query API) and writes a
 * tiny JSON file to the path given as argv[2]. The workflow publishes it to a
 * data branch, so the static site can read a live number without a rebuild.
 * Needs POSTHOG_PERSONAL_API_KEY (Query Read). On any failure it exits non-zero
 * and writes nothing, so the last good file stays in place.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";

const PROJECT_ID = process.env.POSTHOG_PROJECT_ID || "335675";
const HOST = process.env.POSTHOG_HOST || "https://us.i.posthog.com";
const TIMEOUT_MS = 30_000;
const PAGES_QUERY = "SELECT properties.$pathname AS path, count() AS views FROM events WHERE event = '$pageview' AND properties.$pathname IS NOT NULL GROUP BY path ORDER BY views DESC LIMIT 200";
const QUERY = "SELECT count() AS views, uniq(distinct_id) AS visitors FROM events WHERE event = 'recap_viewed'";

function fail(message: string): never {
  console.error(`[fetch-recap-views] ${message}`);
  process.exit(1);
}

function toCount(value: unknown): number {
  const n = typeof value === "string" ? Number(value) : value;
  if (typeof n !== "number" || !Number.isFinite(n) || n < 0) fail(`unexpected count value: ${String(value)}`);
  return Math.trunc(n);
}

async function runQuery(key: string, query: string, name: string): Promise<unknown[]> {
  const response = await fetch(`${HOST}/api/projects/${PROJECT_ID}/query`, {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({ query: { kind: "HogQLQuery", query }, name }),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!response.ok) fail(`PostHog query ${name} failed (HTTP ${response.status}).`);
  const json: unknown = await response.json();
  const rows = typeof json === "object" && json !== null && "results" in json ? (json as { results: unknown }).results : null;
  if (!Array.isArray(rows)) fail(`PostHog query ${name} returned no rows.`);
  return rows;
}

async function main() {
  const key = process.env.POSTHOG_PERSONAL_API_KEY;
  const out = process.argv[2];
  if (!key) fail("POSTHOG_PERSONAL_API_KEY is missing.");
  if (!out) fail("Pass the output path as the first argument.");

  const row = (await runQuery(key, QUERY, "recap_views"))[0];
  if (!Array.isArray(row)) fail("PostHog returned no result row.");
  const pages: Record<string, number> = {};
  for (const r of await runQuery(key, PAGES_QUERY, "page_views")) {
    if (Array.isArray(r) && typeof r[0] === "string") pages[r[0]] = toCount(r[1]);
  }

  const payload = { views: toCount(row[0]), visitors: toCount(row[1]), pages, updatedAt: new Date().toISOString() };
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, `${JSON.stringify(payload)}\n`);
  console.log(`[fetch-recap-views] wrote ${out}: ${JSON.stringify(payload)}`);
}

void main();
