import Fuse from "fuse.js";
import type { IconEntry } from "./icons";

let fuseInstance: Fuse<IconEntry> | null = null;
let cachedIcons: IconEntry[] | null = null;

export function getSearchIndex(icons: IconEntry[]): Fuse<IconEntry> {
  if (fuseInstance && cachedIcons === icons) return fuseInstance;
  fuseInstance = new Fuse(icons, {
    keys: [
      { name: "title", weight: 3 },
      { name: "slug", weight: 2 },
      { name: "aliases", weight: 1.5 },
      { name: "categories", weight: 1 },
    ],
    threshold: 0.3,
    includeScore: true,
    minMatchCharLength: 2,
    // Match a term anywhere in the field, not just near its start. The
    // default (location-weighted) scoring drops brand names whose keyword
    // sits mid-string, e.g. "studio" in "Data Studio".
    ignoreLocation: true,
  });
  cachedIcons = icons;
  return fuseInstance;
}

/**
 * Codes, numbers and emoji (DEU, 276, a flag emoji, pt-br) are exact
 * identifiers. Fuzzy scoring buries or misses them, so an exact alias or
 * slug hit is listed first, then the fuzzy results without duplicates.
 */
/** Color words alias every flag that uses the color; they are filters, not identifiers, so they never jump the queue. */
const COLOR_WORDS = new Set(["red", "orange", "yellow", "green", "blue", "purple", "pink", "brown", "black", "white", "gray", "gold", "tricolor", "tricolour"]);

/** Brands naming every query word lead, so service and badge sets cannot bury them. */
function brandsFirst(results: IconEntry[], query: string): IconEntry[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const named: IconEntry[] = [];
  const rest: IconEntry[] = [];
  for (const icon of results) {
    const names = [icon.title, icon.slug, ...icon.aliases].join(" ").toLowerCase();
    const isNamedBrand = icon.collection === "brands" && words.every((w) => names.includes(w));
    (isNamedBrand ? named : rest).push(icon);
  }
  return [...named, ...rest];
}

function withExactIdentifierFirst(icons: IconEntry[], fuzzy: IconEntry[], query: string): IconEntry[] {
  const q = query.toLowerCase();
  if (COLOR_WORDS.has(q)) return fuzzy;
  const exact: IconEntry[] = [];
  for (const icon of icons) {
    if (icon.slug === q || icon.aliases.some((a) => a.toLowerCase() === q)) exact.push(icon);
  }
  if (exact.length === 0) return fuzzy;
  const seen = new Set(exact);
  return [...exact, ...fuzzy.filter((i) => !seen.has(i))];
}

export function searchIcons(
  icons: IconEntry[],
  query: string
): IconEntry[] {
  // "#ed2939" and "ed2939" are the same color query; aliases store the bare hex.
  const trimmed = query.trim().replace(/^#(?=[0-9a-f]{3,6}$)/i, "");
  if (!trimmed) return icons;
  const fuse = getSearchIndex(icons);

  // Split the query into word tokens so a multi-word query like "looker
  // studio" or "vs code" matches each word against every field, instead of
  // scoring the whole phrase as one term (which returns nothing when no
  // single field holds the full phrase). Tokens shorter than the index's
  // minMatchCharLength never match, so drop them.
  // Deduplicate tokens so a repeated word (e.g. "looker looker studio")
  // can't count twice for one icon and outrank an equally-relevant match.
  const tokens = [
    ...new Set(trimmed.toLowerCase().split(/\s+/).filter((t) => t.length >= 2)),
  ];
  // ⚡ Bolt: Use a single-pass loop instead of `.map()` to prevent
  // intermediate array allocation for single-token searches.
  if (tokens.length <= 1) {
    const results = fuse.search(trimmed);
    const out: IconEntry[] = new Array<IconEntry>(results.length);
    for (let i = 0; i < results.length; i++) {
      out[i] = results[i].item;
    }
    return withExactIdentifierFirst(icons, brandsFirst(out, trimmed), trimmed);
  }

  // Score each icon by how many tokens it matches, then by combined Fuse
  // score. Keep only the icons that match the most tokens: an icon matching
  // every token wins, but when nothing matches all of them the search still
  // returns the closest partial matches rather than an empty result.
  const agg = new Map<string, { item: IconEntry; count: number; score: number }>();
  for (let i = 0; i < tokens.length; i++) {
    const searchResults = fuse.search(tokens[i]);
    for (let j = 0; j < searchResults.length; j++) {
      const { item, score = 1 } = searchResults[j];
      const entry = agg.get(item.slug);
      if (entry !== undefined) {
        entry.count += 1;
        entry.score += score;
      } else {
        agg.set(item.slug, { item, count: 1, score });
      }
    }
  }

  const matches = [...agg.values()];
  let maxCount = 0;
  for (let i = 0; i < matches.length; i++) {
    if (matches[i].count > maxCount) maxCount = matches[i].count;
  }

  // ⚡ Bolt: Optimize chained `.filter().sort().map()` into a single loop
  // that filters items and creates the sorted output without extra allocations.
  const filtered: Array<{ item: IconEntry; count: number; score: number }> = [];
  for (let i = 0; i < matches.length; i++) {
    if (matches[i].count === maxCount) {
      filtered.push(matches[i]);
    }
  }

  filtered.sort((a, b) => a.score - b.score);

  const out: IconEntry[] = new Array<IconEntry>(filtered.length);
  for (let i = 0; i < filtered.length; i++) {
    out[i] = filtered[i].item;
  }
  return brandsFirst(out, trimmed);
}
