/**
 * Import a batch of brand SVGs from the modern community catalog via its
 * public JSON API.
 *
 * Reads docs-local/missing-icons.json (produced by mine-missing-icons.ts),
 * fetches each catalog-b candidate's metadata + SVG over HTTPS, scrubs,
 * writes public/icons/{slug}/{default,light,dark}.svg, appends entry.
 *
 * Local-only tool, no exec/clone, no eval. Run:
 *   pnpm tsx scripts/import-modern-batch.ts [--limit=N] [--dry]
 */

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

const ROOT = resolve(process.cwd());
const ICONS_JSON = resolve(ROOT, "src/data/icons.json");
const PUBLIC_ICONS = resolve(ROOT, "public/icons");
const MISSING_JSON = resolve(ROOT, "docs-local/missing-icons.json");
const TODAY = new Date().toISOString().slice(0, 10);
const API = "https://api.svgl.app";

const args = process.argv.slice(2);
const limit = (() => {
  const a = args.find((x) => x.startsWith("--limit="));
  return a ? parseInt(a.split("=")[1], 10) : Infinity;
})();
const dry = args.includes("--dry");

interface Candidate {
  source: "catalog-a" | "catalog-b" | "request";
  title: string;
  normalised: string;
  ourSlug: string;
  hex?: string;
  url?: string;
  license?: string;
  category?: string;
  sources: string[];
}

interface ModernEntry {
  id: number;
  title: string;
  category: string | string[];
  route: string | { light: string; dark: string };
  wordmark?: string | { light: string; dark: string };
  url?: string;
  brandUrl?: string;
}

interface IconEntry {
  slug: string;
  title: string;
  aliases: string[];
  hex: string;
  categories: string[];
  variants: Record<string, string>;
  license: string;
  url: string;
  collection: string;
  dateAdded: string;
}

function normalise(value: string): string {
  return value
    .normalize("NFKD")
    .replaceAll(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replaceAll(/[^a-z0-9]/g, "");
}

const CATEGORY_MAP: Record<string, string> = {
  ai: "AI",
  hardware: "Hardware",
  software: "Software",
  platform: "Platform",
  privacy: "Privacy",
  design: "Design",
  productivity: "Productivity",
  social: "Social",
  finance: "Finance",
  gaming: "Gaming",
  entertainment: "Entertainment",
  music: "Music",
  education: "Education",
  developer: "DevTool",
  devtool: "DevTool",
  database: "Database",
  cloud: "Cloud",
  hosting: "Hosting",
  security: "Security",
  storage: "Storage",
  browser: "Browser",
  cms: "CMS",
  language: "Language",
  framework: "Framework",
  library: "Library",
  os: "OS",
  analytics: "Analytics",
  communication: "Communication",
  communications: "Communication",
  messaging: "Messaging",
  automation: "Automation",
  ecommerce: "E-commerce",
  "e-commerce": "E-commerce",
  shopping: "Shopping",
  vcs: "VCS",
  health: "Health",
  google: "Cloud",
};

function deriveCategories(cat: string | string[] | undefined): string[] {
  const raw = Array.isArray(cat) ? cat : cat ? [cat] : [];
  const out = raw
    .map((t) => CATEGORY_MAP[t.trim().toLowerCase()])
    .filter((x): x is string => !!x);
  return out.length ? [...new Set(out)] : ["Other"];
}

async function fetchJson<T>(url: string): Promise<T> {
  const res = await fetch(url, { headers: { "user-agent": "thesvg-importer" } });
  if (!res.ok) throw new Error(`${res.status} ${res.statusText} for ${url}`);
  return (await res.json()) as T;
}

async function fetchSvg(url: string): Promise<string | null> {
  try {
    const res = await fetch(url, { headers: { "user-agent": "thesvg-importer" } });
    if (!res.ok) return null;
    return (await res.text()).trim();
  } catch {
    return null;
  }
}

function svgHasGradient(svg: string): boolean {
  return /<linearGradient|<radialGradient/i.test(svg);
}

function pickPrimaryHex(svg: string, fallback?: string): string {
  if (fallback && /^[0-9a-fA-F]{3,8}$/.test(fallback)) return fallback.toUpperCase();
  // Try to lift the first plausible hex out of the SVG
  const m = svg.match(/#([0-9a-fA-F]{6})/);
  if (m) return m[1].toUpperCase();
  return "000000";
}

async function main() {
  if (!existsSync(MISSING_JSON)) {
    console.error(`[import-modern] missing ${MISSING_JSON} - run mine-missing-icons.ts first`);
    process.exit(1);
  }

  const candidates = JSON.parse(readFileSync(MISSING_JSON, "utf8")) as Candidate[];
  const ours = JSON.parse(readFileSync(ICONS_JSON, "utf8")) as IconEntry[];
  const ourSlugs = new Set(ours.map((i) => i.slug));
  const ourNorms = new Set<string>();
  for (const i of ours) {
    ourNorms.add(normalise(i.slug));
    ourNorms.add(normalise(i.title));
    for (const a of i.aliases || []) ourNorms.add(normalise(a));
  }

  console.log("[import-modern] fetching modern catalog index...");
  const index = await fetchJson<ModernEntry[]>(API);
  console.log(`[import-modern] index size: ${index.length}`);

  const indexByNorm = new Map<string, ModernEntry>();
  for (const e of index) indexByNorm.set(normalise(e.title), e);

  // Modern-catalog-only candidates that aren't already covered.
  const targets = candidates.filter(
    (c) => c.sources.includes("catalog-b") && !c.sources.includes("catalog-a"),
  );
  console.log(`[import-modern] candidates: ${targets.length} modern-catalog-only`);

  const added: IconEntry[] = [];
  const skipped: { title: string; reason: string }[] = [];

  for (const c of targets) {
    if (added.length >= limit) break;
    if (!c.ourSlug || ourSlugs.has(c.ourSlug) || ourNorms.has(c.normalised)) {
      skipped.push({ title: c.title, reason: "already covered" });
      continue;
    }

    const upstream = indexByNorm.get(c.normalised);
    if (!upstream) {
      skipped.push({ title: c.title, reason: "not found in modern index" });
      continue;
    }

    let defaultSvg: string | null = null;
    let lightSvg: string | null = null;
    let darkSvg: string | null = null;

    if (typeof upstream.route === "string") {
      defaultSvg = await fetchSvg(upstream.route);
    } else if (upstream.route && typeof upstream.route === "object") {
      lightSvg = await fetchSvg(upstream.route.light);
      darkSvg = await fetchSvg(upstream.route.dark);
      defaultSvg = lightSvg || darkSvg;
    }

    if (!defaultSvg) {
      skipped.push({ title: c.title, reason: "could not fetch SVG" });
      continue;
    }

    const variants: Record<string, string> = {
      default: `/icons/${c.ourSlug}/default.svg`,
    };
    if (lightSvg) variants["light"] = `/icons/${c.ourSlug}/light.svg`;
    if (darkSvg) variants["dark"] = `/icons/${c.ourSlug}/dark.svg`;

    if (!dry) {
      const dir = resolve(PUBLIC_ICONS, c.ourSlug);
      mkdirSync(dir, { recursive: true });
      writeFileSync(resolve(dir, "default.svg"), defaultSvg + "\n");
      if (lightSvg) writeFileSync(resolve(dir, "light.svg"), lightSvg + "\n");
      if (darkSvg) writeFileSync(resolve(dir, "dark.svg"), darkSvg + "\n");
    }

    const hex = pickPrimaryHex(defaultSvg, c.hex);
    const categories = deriveCategories(upstream.category);

    added.push({
      slug: c.ourSlug,
      title: c.title,
      aliases: [],
      hex,
      categories,
      variants,
      license: "brand-use",
      url: upstream.url || c.url || "",
      collection: "brands",
      dateAdded: TODAY,
    });
    ourSlugs.add(c.ourSlug);
    ourNorms.add(c.normalised);
  }

  console.log(`[import-modern] added: ${added.length}`);
  console.log(`[import-modern] skipped: ${skipped.length}`);
  for (const s of skipped.slice(0, 30)) console.log(`  - ${s.title}: ${s.reason}`);

  if (dry || added.length === 0) return;

  const merged = [...ours, ...added];
  writeFileSync(ICONS_JSON, JSON.stringify(merged, null, 2) + "\n");
  console.log(`[import-modern] wrote ${added.length} new entries to ${ICONS_JSON}`);
}

main().catch((e) => {
  console.error("[import-modern] fatal:", e);
  process.exit(1);
});
