/**
 * Import a batch of brand icons from a third community catalog (Devicon).
 *
 * Pulls https://raw.githubusercontent.com/devicons/devicon/master/devicon.json
 * (MIT-licensed) and adds any names + altnames not already in our slug
 * + alias index. Picks the most useful variant set per icon:
 *   default <- original.svg (full color)
 *   mono    <- plain.svg    (single color, if available)
 *   line    <- line.svg     (outline, if available)
 *   wordmark<- original-wordmark.svg (if available)
 *
 * Local-only. Run from repo root:
 *   pnpm tsx scripts/import-devicon-batch.ts [--limit=N] [--dry]
 */

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

const ROOT = resolve(process.cwd());
const ICONS_JSON = resolve(ROOT, "src/data/icons.json");
const PUBLIC_ICONS = resolve(ROOT, "public/icons");
const TODAY = new Date().toISOString().slice(0, 10);

const MANIFEST_URL = "https://raw.githubusercontent.com/devicons/devicon/master/devicon.json";
const ICONS_BASE = "https://raw.githubusercontent.com/devicons/devicon/master/icons";

const args = process.argv.slice(2);
const limit = (() => {
  const a = args.find((x) => x.startsWith("--limit="));
  return a ? parseInt(a.split("=")[1], 10) : Infinity;
})();
const dry = args.includes("--dry");

interface DeviconEntry {
  name: string;
  altnames?: string[];
  tags?: string[];
  versions?: { svg?: string[]; font?: string[] };
  color?: string;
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

function titleCase(name: string): string {
  // adonisjs -> AdonisJS, react-native -> React Native
  return name
    .split(/[-_]/)
    .map((p) => {
      // keep known acronyms as-is once seen often enough
      const knownLower = new Set(["js", "ts", "jsx", "tsx", "ai", "ui", "ux", "css", "html", "sql", "api"]);
      if (knownLower.has(p.toLowerCase()))
        return p.toUpperCase().replace(/X$/, "x"); // jsx -> JSx? overkill; leave uppercase
      return p.charAt(0).toUpperCase() + p.slice(1);
    })
    .join(" ")
    .trim();
}

const TAG_TO_CATEGORY: Record<string, string> = {
  language: "Language",
  programming: "Language",
  framework: "Framework",
  library: "Library",
  database: "Database",
  tool: "DevTool",
  cli: "DevTool",
  ide: "DevTool",
  editor: "DevTool",
  "version-control": "VCS",
  vcs: "VCS",
  cms: "CMS",
  cloud: "Cloud",
  hosting: "Hosting",
  container: "DevTool",
  containerization: "DevTool",
  "operating-system": "OS",
  os: "OS",
  linux: "OS",
  testing: "DevTool",
  test: "DevTool",
  build: "DevTool",
  bundler: "DevTool",
  package: "DevTool",
  ci: "DevTool",
  "ci-cd": "DevTool",
  ai: "AI",
  ml: "AI",
  design: "Design",
  ui: "Design",
  game: "Gaming",
  gaming: "Gaming",
  security: "Security",
  monitoring: "Analytics",
  analytics: "Analytics",
  authentication: "Auth",
  auth: "Auth",
  api: "Software",
  serverless: "Cloud",
  data: "Database",
  storage: "Storage",
  search: "Software",
  ml_framework: "AI",
};

function deriveCategories(tags: string[] | undefined): string[] {
  if (!tags || tags.length === 0) return ["DevTool"];
  const out = new Set<string>();
  for (const t of tags) {
    const mapped = TAG_TO_CATEGORY[t.toLowerCase()];
    if (mapped) out.add(mapped);
  }
  if (out.size === 0) out.add("DevTool");
  return [...out];
}

async function fetchText(url: string): Promise<string | null> {
  try {
    const res = await fetch(url, { headers: { "user-agent": "thesvg-importer" } });
    if (!res.ok) return null;
    return (await res.text()).trim();
  } catch {
    return null;
  }
}

interface FetchResult {
  default: string;
  mono?: string;
  line?: string;
  wordmark?: string;
}

async function fetchVariants(
  name: string,
  available: string[],
): Promise<FetchResult | null> {
  const has = new Set(available);
  const tryFetch = async (suffix: string) =>
    has.has(suffix) ? await fetchText(`${ICONS_BASE}/${name}/${name}-${suffix}.svg`) : null;

  const original = await tryFetch("original");
  const plain = await tryFetch("plain");
  const line = await tryFetch("line");
  const wordmark = await tryFetch("original-wordmark");

  const def = original || plain || line;
  if (!def) return null;
  const out: FetchResult = { default: def };
  if (plain && plain !== original) out.mono = plain;
  if (line && line !== original && line !== plain) out.line = line;
  if (wordmark) out.wordmark = wordmark;
  return out;
}

async function main() {
  console.log("[devicon] fetching manifest...");
  const manifestText = await fetchText(MANIFEST_URL);
  if (!manifestText) {
    console.error("[devicon] could not fetch manifest");
    process.exit(1);
  }
  const manifest = JSON.parse(manifestText) as DeviconEntry[];
  console.log(`[devicon] manifest: ${manifest.length} entries`);

  const icons = JSON.parse(readFileSync(ICONS_JSON, "utf8")) as IconEntry[];
  const ourSlugs = new Set(icons.map((i) => i.slug));
  const ourNorms = new Set<string>();
  for (const i of icons) {
    ourNorms.add(normalise(i.slug));
    ourNorms.add(normalise(i.title));
    for (const a of i.aliases || []) ourNorms.add(normalise(a));
  }

  const targets = manifest.filter((m) => {
    const norms = [m.name, ...(m.altnames || [])].map(normalise);
    return !norms.some((n) => ourNorms.has(n)) && !ourSlugs.has(m.name);
  });
  console.log(`[devicon] candidates: ${targets.length} not in our catalog`);

  const added: IconEntry[] = [];
  const skipped: { name: string; reason: string }[] = [];

  for (const t of targets) {
    if (added.length >= limit) break;
    const svgs = t.versions?.svg || [];
    if (!svgs.length) {
      skipped.push({ name: t.name, reason: "no svg variants" });
      continue;
    }
    const fetched = await fetchVariants(t.name, svgs);
    if (!fetched) {
      skipped.push({ name: t.name, reason: "fetch failed" });
      continue;
    }

    const slug = t.name;
    const variants: Record<string, string> = {
      default: `/icons/${slug}/default.svg`,
    };
    if (fetched.mono) variants["mono"] = `/icons/${slug}/mono.svg`;
    if (fetched.line) variants["line"] = `/icons/${slug}/line.svg`;
    if (fetched.wordmark) variants["wordmark"] = `/icons/${slug}/wordmark.svg`;

    if (!dry) {
      const dir = resolve(PUBLIC_ICONS, slug);
      mkdirSync(dir, { recursive: true });
      writeFileSync(resolve(dir, "default.svg"), fetched.default + "\n");
      if (fetched.mono) writeFileSync(resolve(dir, "mono.svg"), fetched.mono + "\n");
      if (fetched.line) writeFileSync(resolve(dir, "line.svg"), fetched.line + "\n");
      if (fetched.wordmark) writeFileSync(resolve(dir, "wordmark.svg"), fetched.wordmark + "\n");
    }

    const hex = (t.color || "").replace(/^#/, "").toUpperCase() || "000000";

    added.push({
      slug,
      title: titleCase(t.name),
      aliases: (t.altnames || []).map(titleCase),
      hex,
      categories: deriveCategories(t.tags),
      variants,
      license: "MIT",
      url: "",
      collection: "brands",
      dateAdded: TODAY,
    });
    ourSlugs.add(slug);
  }

  console.log(`[devicon] added: ${added.length}`);
  console.log(`[devicon] skipped: ${skipped.length}`);
  for (const s of skipped.slice(0, 20)) console.log(`  - ${s.name}: ${s.reason}`);

  if (dry || added.length === 0) return;

  const merged = [...icons, ...added];
  writeFileSync(ICONS_JSON, JSON.stringify(merged, null, 2) + "\n");
  console.log(`[devicon] wrote ${added.length} new entries to ${ICONS_JSON}`);
}

main().catch((e) => {
  console.error("[devicon] fatal:", e);
  process.exit(1);
});
