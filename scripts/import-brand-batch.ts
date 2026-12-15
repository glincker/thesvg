/**
 * Import a batch of brand SVGs from a single upstream community catalog.
 *
 * Reads docs-local/missing-icons.json (produced by mine-missing-icons.ts),
 * fetches each candidate SVG over HTTPS from the upstream's raw URL,
 * scrubs it, writes public/icons/{slug}/default.svg, and appends an entry
 * to src/data/icons.json.
 *
 * Local-only tool, no exec/clone, no eval. Run:
 *   pnpm tsx scripts/import-brand-batch.ts [--limit=N] [--dry]
 */

import {
  existsSync,
  mkdirSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import { resolve } from "node:path";

const ROOT = resolve(process.cwd());
const ICONS_JSON = resolve(ROOT, "src/data/icons.json");
const PUBLIC_ICONS = resolve(ROOT, "public/icons");
const MISSING_JSON = resolve(ROOT, "docs-local/missing-icons.json");
const TODAY = new Date().toISOString().slice(0, 10);
const FLAT_RAW = "https://raw.githubusercontent.com/simple-icons/simple-icons/develop/icons";

const args = process.argv.slice(2);
const limit = (() => {
  const a = args.find((x) => x.startsWith("--limit="));
  return a ? parseInt(a.split("=")[1], 10) : Infinity;
})();
const dry = args.includes("--dry");

interface Candidate {
  source: "catalog-a" | "catalog-b" | "request";
  upstreamRepo: string;
  title: string;
  normalised: string;
  ourSlug: string;
  hex?: string;
  url?: string;
  svgSource?: string;
  license?: string;
  category?: string;
  sources: string[];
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

const SLUG_REPLACEMENTS: Array<[RegExp, string]> = [
  [/\+/g, "plus"],
  [/&/g, "and"],
  [/\.(?=[a-zA-Z])/g, "dot"],
  [/\./g, ""],
  [/'/g, ""],
  [/ß/g, "ss"],
  [/đ/g, "d"],
  [/ħ/g, "h"],
  [/ı/g, "i"],
  [/ł/g, "l"],
  [/ŋ/g, "n"],
  [/ø/g, "o"],
  [/ŧ/g, "t"],
];

function flatCatalogSlug(title: string): string {
  let s = title;
  for (const [from, to] of SLUG_REPLACEMENTS) s = s.replace(from, to);
  return s
    .normalize("NFD")
    .replaceAll(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replaceAll(/[^a-z0-9]/g, "");
}

const RAW_CACHE = new Map<string, string | null>();

async function fetchFlatSvg(title: string): Promise<{ slug: string; svg: string } | null> {
  const slug = flatCatalogSlug(title);
  if (RAW_CACHE.has(slug)) {
    const cached = RAW_CACHE.get(slug);
    return cached ? { slug, svg: cached } : null;
  }
  const url = `${FLAT_RAW}/${slug}.svg`;
  try {
    const res = await fetch(url, { headers: { "user-agent": "thesvg-importer" } });
    if (!res.ok) {
      RAW_CACHE.set(slug, null);
      return null;
    }
    const svg = (await res.text()).trim();
    RAW_CACHE.set(slug, svg);
    return { slug, svg };
  } catch {
    RAW_CACHE.set(slug, null);
    return null;
  }
}

function bakeFill(svg: string, hex: string): string {
  if (svg.includes("<path ") && !/<path[^>]*\bfill=/i.test(svg)) {
    return svg.replace(/<path /i, `<path fill="#${hex}" `);
  }
  return svg;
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
  community: "Community",
  iot: "IoT",
  aviation: "Aviation",
  automotive: "Automotive",
  payment: "Payment",
  crypto: "Crypto",
  devops: "DevOps",
};

function deriveCategories(c: Candidate): string[] {
  if (c.category) {
    const tokens = c.category.split(/[,/]/).map((t) => t.trim()).filter(Boolean);
    const out = tokens.map((t) => CATEGORY_MAP[t.toLowerCase()] || null).filter((x): x is string => !!x);
    if (out.length) return [...new Set(out)];
  }
  return ["Other"];
}

async function main() {
  if (!existsSync(MISSING_JSON)) {
    console.error(`[import] missing ${MISSING_JSON} - run mine-missing-icons.ts first`);
    process.exit(1);
  }

  const candidates = JSON.parse(readFileSync(MISSING_JSON, "utf8")) as Candidate[];
  const ours = JSON.parse(readFileSync(ICONS_JSON, "utf8")) as IconEntry[];
  const ourSlugs = new Set(ours.map((i) => i.slug));

  // Only handle entries that are sourced from the flat catalog (or
  // cross-listed). Modern-catalog-only entries need manual SVG sourcing
  // and aren't auto-imported.
  const targets = candidates.filter((c) => c.sources.includes("catalog-a"));
  console.log(`[import] candidates: ${candidates.length} total, ${targets.length} flat-catalog sourced`);

  const added: IconEntry[] = [];
  const skipped: { title: string; reason: string }[] = [];

  for (const c of targets) {
    if (added.length >= limit) break;
    if (!c.ourSlug) {
      skipped.push({ title: c.title, reason: "no slug" });
      continue;
    }
    if (ourSlugs.has(c.ourSlug)) {
      skipped.push({ title: c.title, reason: "slug exists" });
      continue;
    }

    const fetched = await fetchFlatSvg(c.title);
    if (!fetched) {
      skipped.push({ title: c.title, reason: "404 from flat catalog" });
      continue;
    }

    const hex = (c.hex || "000000").toUpperCase();
    const svg = bakeFill(fetched.svg, hex);

    if (!dry) {
      const dir = resolve(PUBLIC_ICONS, c.ourSlug);
      mkdirSync(dir, { recursive: true });
      writeFileSync(resolve(dir, "default.svg"), svg + "\n");
    }

    added.push({
      slug: c.ourSlug,
      title: c.title,
      aliases: [],
      hex,
      categories: deriveCategories(c),
      variants: { default: `/icons/${c.ourSlug}/default.svg` },
      license: c.license || "CC0-1.0",
      url: c.url || "",
      collection: "brands",
      dateAdded: TODAY,
    });
    ourSlugs.add(c.ourSlug);
  }

  console.log(`[import] added: ${added.length}`);
  console.log(`[import] skipped: ${skipped.length}`);
  for (const s of skipped.slice(0, 30)) console.log(`  - ${s.title}: ${s.reason}`);

  if (dry || added.length === 0) return;

  const merged = [...ours, ...added];
  writeFileSync(ICONS_JSON, JSON.stringify(merged, null, 2) + "\n");
  console.log(`[import] wrote ${added.length} new entries to ${ICONS_JSON}`);
}

main().catch((e) => {
  console.error("[import] fatal:", e);
  process.exit(1);
});
