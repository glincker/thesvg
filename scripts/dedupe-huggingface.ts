/**
 * Dedupe HuggingFace entries in icons.json.
 *
 * Issue #369: search returns both "Hugging Face" (slug: hugging-face) and
 * "HuggingFace" (slug: huggingface). They are the same brand.
 *
 * Resolution:
 *   - Keep `hugging-face` as the canonical slug (matches project hyphenated convention
 *     e.g. coca-cola, bbc-news, johnson-and-johnson).
 *   - Add "huggingface" and "HuggingFace" as aliases so search still resolves it.
 *   - Remove the duplicate `huggingface` entry from icons.json.
 *   - Keep public/icons/huggingface/ folder on disk so existing jsDelivr URLs
 *     keep working (non-breaking change).
 *
 * Run from repo root:
 *   pnpm tsx scripts/dedupe-huggingface.ts
 */

import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

const ROOT = resolve(process.cwd());
const ICONS_JSON = resolve(ROOT, "src/data/icons.json");

interface IconEntry {
  slug: string;
  title: string;
  aliases: string[];
  hex: string;
  categories: string[];
  variants: Record<string, string>;
  license: string;
  url: string;
  guidelines?: string;
  dateAdded: string;
  collection: string;
}

const raw = readFileSync(ICONS_JSON, "utf8");
const icons: IconEntry[] = JSON.parse(raw);

const canonical = icons.find((i) => i.slug === "hugging-face");
const duplicate = icons.find((i) => i.slug === "huggingface");

if (!canonical) {
  throw new Error("Expected hugging-face entry in icons.json");
}
if (!duplicate) {
  console.log("No huggingface duplicate found. Nothing to do.");
  process.exit(0);
}

const newAliases = new Set([...canonical.aliases, "huggingface", "HuggingFace"]);
canonical.aliases = [...newAliases];

const next = icons.filter((i) => i.slug !== "huggingface");

writeFileSync(ICONS_JSON, JSON.stringify(next, null, 2) + "\n", "utf8");

console.log(`Removed duplicate slug 'huggingface'.`);
console.log(`'hugging-face' aliases now: ${canonical.aliases.join(", ")}`);
console.log(`Entries: ${icons.length} -> ${next.length}`);
