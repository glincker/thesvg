/**
 * Mine missing brand icons from upstream community catalogs.
 *
 * Pulls each upstream catalog, normalises names, diffs against our slugs and
 * aliases, and writes:
 *   docs-local/missing-icons.json   - machine-readable candidates list
 *   docs-local/missing-icons.md     - ranked report for triage
 *
 * Also pulls open icon-request issues from upstream repos so we can prioritise
 * the brands real users are actively asking for.
 *
 * Run:
 *   pnpm tsx src/scripts/mine-missing-icons.ts
 *
 * Optional env:
 *   GH_TOKEN  - GitHub token for higher rate limits when fetching issues
 */

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

interface OurIcon {
  slug: string;
  title: string;
  aliases?: string[];
}

type SourceTag = "catalog-a" | "catalog-b" | "request";

interface Candidate {
  source: SourceTag;
  upstreamRepo: string;
  title: string;
  normalised: string;
  ourSlug: string;
  hex?: string;
  url?: string;
  svgSource?: string;
  license?: string;
  category?: string;
  issueNumber?: number;
  issueUrl?: string;
  signal: number;
}

interface Grouped extends Candidate {
  sources: Set<SourceTag>;
}

interface UpstreamConfig {
  tag: SourceTag;
  repo: string;
  catalogUrl: string;
  parse: (text: string) => UpstreamEntry[];
  filterRequestTitle: (title: string) => string | null;
}

interface UpstreamEntry {
  title: string;
  hex?: string;
  url?: string;
  svgSource?: string;
  license?: string;
  category?: string;
}

interface IssueData {
  number: number;
  title: string;
  html_url: string;
  reactions?: { total_count?: number; "+1"?: number };
}

const DIACRITIC_RE = /[\u0300-\u036f]/g;
const NON_ALPHANUM_RE = /[^a-z0-9]+/g;
const TRIM_DASH_RE = /^-+|-+$/g;

const ROOT = resolve(process.cwd());
const DOCS = resolve(ROOT, "docs-local");

function normalise(value: string): string {
  return value
    .normalize("NFKD")
    .replaceAll(DIACRITIC_RE, "")
    .toLowerCase()
    .replaceAll(NON_ALPHANUM_RE, "");
}

function ourSlug(value: string): string {
  return value
    .normalize("NFKD")
    .replaceAll(DIACRITIC_RE, "")
    .toLowerCase()
    .replaceAll(NON_ALPHANUM_RE, "-")
    .replaceAll(TRIM_DASH_RE, "");
}

async function fetchText(url: string, token?: string): Promise<string> {
  const headers: Record<string, string> = { "user-agent": "thesvg-mine-script" };
  if (token && url.includes("api.github.com")) headers["authorization"] = `Bearer ${token}`;
  const res = await fetch(url, { headers });
  if (!res.ok) throw new Error(`${res.status} ${res.statusText} for ${url}`);
  return res.text();
}

function loadOurCatalog(): { byNorm: Map<string, OurIcon>; bySlug: Set<string> } {
  const data = JSON.parse(
    readFileSync(resolve(ROOT, "src/data/icons.json"), "utf8"),
  ) as OurIcon[];
  const byNorm = new Map<string, OurIcon>();
  const bySlug = new Set<string>();
  for (const icon of data) {
    bySlug.add(icon.slug);
    byNorm.set(normalise(icon.slug), icon);
    byNorm.set(normalise(icon.title), icon);
    for (const alias of icon.aliases || []) {
      byNorm.set(normalise(alias), icon);
    }
  }
  return { byNorm, bySlug };
}

interface RawJsonEntry {
  title: string;
  hex?: string;
  source?: string;
  license?: { type?: string };
}

function parseJsonCatalog(text: string): UpstreamEntry[] {
  const arr = JSON.parse(text) as RawJsonEntry[];
  return arr.map((row) => ({
    title: row.title,
    hex: row.hex,
    svgSource: row.source,
    license: row.license?.type,
  }));
}

interface RawTsEntry {
  title: string;
  url?: string;
  category?: string | string[];
}

function parseTsCatalog(text: string): UpstreamEntry[] {
  const arrayBody = text.slice(text.indexOf("[")).replaceAll(/;\s*$/g, "");
  // Fixed upstream URL, no untrusted input flowing in.
  // eslint-disable-next-line @typescript-eslint/no-implied-eval, no-new-func
  const evaluated = new Function(`return (${arrayBody});`)() as RawTsEntry[];
  return evaluated.map((row) => ({
    title: row.title,
    url: row.url,
    category: Array.isArray(row.category) ? row.category.join(", ") : row.category,
  }));
}

const REQUEST_PATTERN_A = /^Request:\s*(.+)$/i;
const REQUEST_BRACKET_RE = /[<>]/g;

function filterRequestTitleA(title: string): string | null {
  const match = REQUEST_PATTERN_A.exec(title);
  if (!match) return null;
  return match[1].replaceAll(REQUEST_BRACKET_RE, "").trim();
}

const REQUEST_PATTERN_B = /^(?:\[Icon Request\]|Icon request:|feat:?\s*add)\s*(.+?)(?:\s+svg|\s+logo)?$/i;
const REQUEST_PATTERN_B_FALLBACK = /^add\s+(.+)$/i;

function filterRequestTitleB(title: string): string | null {
  const match =
    REQUEST_PATTERN_B.exec(title) || REQUEST_PATTERN_B_FALLBACK.exec(title);
  if (!match) return null;
  return match[1].trim();
}

const UPSTREAMS: UpstreamConfig[] = [
  {
    tag: "catalog-a",
    repo: "simple-icons/simple-icons",
    catalogUrl:
      "https://raw.githubusercontent.com/simple-icons/simple-icons/develop/data/simple-icons.json",
    parse: parseJsonCatalog,
    filterRequestTitle: filterRequestTitleA,
  },
  {
    tag: "catalog-b",
    repo: "pheralb/svgl",
    catalogUrl:
      "https://raw.githubusercontent.com/pheralb/svgl/main/src/data/svgs.ts",
    parse: parseTsCatalog,
    filterRequestTitle: filterRequestTitleB,
  },
];

async function mineCatalog(cfg: UpstreamConfig): Promise<UpstreamEntry[]> {
  try {
    const text = await fetchText(cfg.catalogUrl);
    return cfg.parse(text);
  } catch (e) {
    console.warn(`[mine] catalog ${cfg.tag} failed: ${(e as Error).message}`);
    return [];
  }
}

async function mineRequests(cfg: UpstreamConfig, token?: string): Promise<Candidate[]> {
  try {
    const sinceISO = new Date(Date.now() - 60 * 24 * 3600 * 1000).toISOString();
    const url = `https://api.github.com/repos/${cfg.repo}/issues?state=open&since=${sinceISO}&per_page=100`;
    const issues = JSON.parse(await fetchText(url, token)) as IssueData[];
    const out: Candidate[] = [];
    for (const issue of issues) {
      const brand = cfg.filterRequestTitle(issue.title);
      if (!brand) continue;
      const norm = normalise(brand);
      if (!norm) continue;
      out.push({
        source: "request",
        upstreamRepo: cfg.repo,
        title: brand,
        normalised: norm,
        ourSlug: ourSlug(brand),
        issueNumber: issue.number,
        issueUrl: issue.html_url,
        signal: (issue.reactions?.["+1"] || 0) + (issue.reactions?.total_count || 0),
      });
    }
    return out;
  } catch (e) {
    console.warn(`[mine] requests ${cfg.tag} failed: ${(e as Error).message}`);
    return [];
  }
}

function entriesToCandidates(
  cfg: UpstreamConfig,
  entries: UpstreamEntry[],
  ours: { byNorm: Map<string, OurIcon> },
): Candidate[] {
  const out: Candidate[] = [];
  for (const entry of entries) {
    const norm = normalise(entry.title);
    if (!norm || ours.byNorm.has(norm)) continue;
    out.push({
      source: cfg.tag,
      upstreamRepo: cfg.repo,
      title: entry.title,
      normalised: norm,
      ourSlug: ourSlug(entry.title),
      hex: entry.hex,
      url: entry.url,
      svgSource: entry.svgSource,
      license: entry.license,
      category: entry.category,
      signal: 1,
    });
  }
  return out;
}

function groupCandidates(candidates: Candidate[]): Grouped[] {
  const grouped = new Map<string, Grouped>();
  for (const c of candidates) {
    const key = c.normalised;
    if (!key) continue;
    const existing = grouped.get(key);
    if (existing) {
      existing.sources.add(c.source);
      existing.signal += c.signal;
      existing.hex ??= c.hex;
      existing.svgSource ??= c.svgSource;
      existing.license ??= c.license;
      existing.url ??= c.url;
      existing.category ??= c.category;
      existing.issueNumber ??= c.issueNumber;
      existing.issueUrl ??= c.issueUrl;
    } else {
      grouped.set(key, { ...c, sources: new Set([c.source]) });
    }
  }
  return [...grouped.values()].sort((a, b) => {
    if (b.signal !== a.signal) return b.signal - a.signal;
    return a.title.localeCompare(b.title);
  });
}

function buildJsonOutput(ranked: Grouped[]) {
  return ranked.map(({ sources, ...rest }) => ({
    ...rest,
    sources: [...sources],
  }));
}

function buildTopTable(ranked: Grouped[]): string[] {
  const rows: string[] = [
    "## Top 50 brands to import",
    "",
    "| Brand | Suggested slug | Sources | Hex | License | Source SVG / URL |",
    "|-------|----------------|---------|-----|---------|------------------|",
  ];
  for (const r of ranked.slice(0, 50)) {
    const sources = [...r.sources].join(", ");
    const hex = r.hex ? `\`#${r.hex}\`` : "";
    const license = r.license || "";
    const link = r.svgSource || r.url || r.issueUrl || "";
    const linkCell = link ? `[link](${link})` : "";
    rows.push(
      `| ${r.title} | \`${r.ourSlug}\` | ${sources} | ${hex} | ${license} | ${linkCell} |`,
    );
  }
  return rows;
}

function buildRequestsTable(
  ranked: Grouped[],
  ours: { byNorm: Map<string, OurIcon> },
): string[] {
  const requests = ranked.filter((r) => r.sources.has("request"));
  const rows: string[] = ["## Open icon requests (last 60 days)", ""];
  if (requests.length === 0) {
    rows.push("_None._");
    return rows;
  }
  rows.push(
    "| Brand | Repo | Issue | Already covered? |",
    "|-------|------|-------|------------------|",
  );
  for (const r of requests) {
    const covered = ours.byNorm.has(r.normalised) ? "yes" : "**no**";
    rows.push(
      `| ${r.title} | ${r.upstreamRepo} | [#${r.issueNumber}](${r.issueUrl}) | ${covered} |`,
    );
  }
  return rows;
}

function buildHeader(
  catalogSize: number,
  ranked: Grouped[],
): string[] {
  const aOnly = ranked.filter((r) => r.sources.has("catalog-a") && r.sources.size === 1).length;
  const bOnly = ranked.filter((r) => r.sources.has("catalog-b") && r.sources.size === 1).length;
  const reqOnly = ranked.filter((r) => r.sources.has("request") && r.sources.size === 1).length;
  return [
    "# Missing icons - mining report",
    "",
    `Generated: ${new Date().toISOString()}`,
    `Catalog: **${catalogSize}** slugs &middot; ` +
      `Candidates: **${ranked.length}** &middot; ` +
      `catalog-a only: **${aOnly}** &middot; ` +
      `catalog-b only: **${bOnly}** &middot; ` +
      `requests only: **${reqOnly}**`,
    "",
  ];
}

function buildFooter(): string[] {
  return [
    "## How to import",
    "",
    "For each row above: fetch the source SVG, drop into " +
      "`public/icons/{slug}/default.svg`, append a metadata entry to " +
      "`src/data/icons.json`, then commit `feat: add {brand} icon`.",
    "",
    "Catalog-a rows ship as CC0-1.0 with a path-only mark in their brand " +
      "colour - safe to import directly. Catalog-b rows often include " +
      "light/dark variants - prefer `light.svg` + `dark.svg` instead of " +
      "just `default.svg`.",
  ];
}

function buildMarkdown(
  catalogSize: number,
  ranked: Grouped[],
  ours: { byNorm: Map<string, OurIcon> },
): string {
  return [
    ...buildHeader(catalogSize, ranked),
    ...buildTopTable(ranked),
    "",
    ...buildRequestsTable(ranked, ours),
    "",
    ...buildFooter(),
    "",
  ].join("\n");
}

async function main() {
  mkdirSync(DOCS, { recursive: true });
  const token = process.env.GH_TOKEN || process.env.GITHUB_TOKEN;
  const ours = loadOurCatalog();

  console.log(`[mine] our catalog: ${ours.bySlug.size} slugs`);

  const catalogResults = await Promise.all(UPSTREAMS.map(mineCatalog));
  const requestResults = await Promise.all(UPSTREAMS.map((cfg) => mineRequests(cfg, token)));

  const sizes = UPSTREAMS.map((cfg, i) => `${cfg.tag}=${catalogResults[i].length}`).join(", ");
  const reqSizes = UPSTREAMS.map((cfg, i) => `${cfg.tag}-requests=${requestResults[i].length}`).join(", ");
  console.log(`[mine] upstream: ${sizes}, ${reqSizes}`);

  const candidates: Candidate[] = [];
  UPSTREAMS.forEach((cfg, i) => {
    candidates.push(...entriesToCandidates(cfg, catalogResults[i], ours));
  });
  for (const requests of requestResults) {
    for (const req of requests) {
      if (!ours.byNorm.has(req.normalised)) candidates.push(req);
    }
  }

  const ranked = groupCandidates(candidates);
  console.log(`[mine] candidates: ${ranked.length} brands missing from our catalog`);

  writeFileSync(
    resolve(DOCS, "missing-icons.json"),
    JSON.stringify(buildJsonOutput(ranked), null, 2),
  );
  writeFileSync(
    resolve(DOCS, "missing-icons.md"),
    buildMarkdown(ours.bySlug.size, ranked, ours),
  );

  console.log(`[mine] wrote ${resolve(DOCS, "missing-icons.json")}`);
  console.log(`[mine] wrote ${resolve(DOCS, "missing-icons.md")}`);
}

main().catch((e) => {
  console.error("[mine] fatal:", e);
  process.exit(1);
});
