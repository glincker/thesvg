import { getAllIcons, type IconEntry } from "@/lib/icons";
import { getAllPopularSlugs } from "@/lib/popular-icons";
import { supersededSlugs } from "@/lib/family-current";

export const RELATED_ICONS_LIMIT = 8;

const WEIGHT = {
  parent: 9,
  child: 20,
  sibling: 4,
  subProduct: 6,
  alias: 4,
  domain: 4,
  firstWord: 3,
  word: 1,
  category: 1.2,
  sameCategorySet: 1,
  sameType: 1,
  region: 6,
  palette: 3,
  popular: 1.5,
  prominence: 0.5,
  ownStanding: 3,
} as const;

/** Words and hosts shared by more icons than this say nothing about kinship. */
const WORD_MAX_ICONS = 60;
const HOST_MAX_ICONS = 40;
/** How many of a category's most prominent icons are scored as peers. */
const CATEGORY_POOL = 80;
/** Icons hosted on these share a website, not an owner. */
const SHARED_HOSTS = new Set([
  "github.com",
  "github.io",
  "wikipedia.org",
  "wikimedia.org",
  "gitlab.com",
  "brandfolder.com",
]);

interface Meta {
  icon: IconEntry;
  group: string;
  words: string[];
  host: string | null;
  categories: Set<string>;
  names: string[];
  dedupeKey: string;
  prominence: number;
  popularity: number;
}

/** Community icons are brands too; every other collection only relates to itself. */
function groupOf(icon: IconEntry): string {
  return icon.collection === "community" ? "brands" : icon.collection;
}

const normalize = (value: string) => value.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");

/** Registrable domain, so music.apple.com and apple.com match. */
function domainOf(url: string | undefined): string | null {
  if (!url || !URL.canParse(url)) return null;
  const labels = new URL(url).hostname.replace(/^www\./, "").split(".");
  const size = labels.length > 2 && labels[labels.length - 2].length <= 3 ? 3 : 2;
  return labels.slice(-size).join(".");
}

function push(map: Map<string, Meta[]>, key: string, meta: Meta) {
  const list = map.get(key);
  if (list) list.push(meta);
  else map.set(key, [meta]);
}

/** Share of two flags' palettes that uses the same named colors (0 to 1). */
function paletteOverlap(a: IconEntry, b: IconEntry): number {
  const left = a.collectionMeta?.colorNames ?? [];
  const right = new Set(b.collectionMeta?.colorNames ?? []);
  const shared = left.filter((c) => right.has(c)).length;
  const total = left.length + right.size - shared;
  return total ? shared / total : 0;
}

export function createRelatedIndex(icons: IconEntry[], popularSlugs: string[]) {
  const popularRank = new Map(popularSlugs.map((slug, i) => [slug, i]));
  const familySize = new Map<string, number>();
  for (const icon of icons) {
    if (icon.family) familySize.set(icon.family, (familySize.get(icon.family) ?? 0) + 1);
  }

  const metas = new Map<string, Meta>();
  const byFamily = new Map<string, Meta[]>();
  const byWord = new Map<string, Meta[]>();
  const byHost = new Map<string, Meta[]>();
  const byName = new Map<string, Meta[]>();
  const byCategory = new Map<string, Meta[]>();
  const byGroup = new Map<string, Meta[]>();
  const superseded = supersededSlugs(icons);

  for (const icon of icons) {
    const group = groupOf(icon);
    const rank = popularRank.get(icon.slug);
    const familyPrefix = icon.family ? `${icon.family}-` : "";
    const meta: Meta = {
      icon,
      group,
      words: icon.slug.split("-").filter((w) => w.length > 1 && !/^\d+$/.test(w)),
      host: domainOf(icon.url),
      categories: new Set(icon.categories),
      // Flag aliases list colors and translations, which would link unrelated flags.
      names: group === "flags" ? [] : [icon.title, ...icon.aliases].map(normalize).filter(Boolean),
      dedupeKey: normalize(icon.slug.startsWith(familyPrefix) ? icon.slug.slice(familyPrefix.length) : icon.slug),
      popularity: rank === undefined ? 0 : 1 - rank / popularSlugs.length,
      // How established the brand looks: owns a family, ships many variants, has guidelines.
      prominence: Math.min(
        1,
        ((familySize.get(icon.slug) ?? 0) * 2 +
          Object.keys(icon.variants).length +
          (icon.guidelines ? 2 : 0)) / 12,
      ),
    };
    metas.set(icon.slug, meta);
    if (superseded.has(icon.slug)) continue;
    push(byGroup, group, meta);
    if (icon.family) push(byFamily, icon.family, meta);
    for (const word of meta.words) push(byWord, `${group}|${word}`, meta);
    if (meta.host && !SHARED_HOSTS.has(meta.host)) push(byHost, `${group}|${meta.host}`, meta);
    for (const name of meta.names) push(byName, `${group}|${name}`, meta);
    for (const category of meta.categories) push(byCategory, `${group}|${category}`, meta);
  }

  const standing = (m: Meta) => m.popularity * WEIGHT.popular + m.prominence * WEIGHT.prominence;
  const byStanding = (a: Meta, b: Meta) =>
    standing(b) - standing(a) || a.icon.slug.localeCompare(b.icon.slug);

  // Rarer categories say more: 0 for a category every icon has, growing as it narrows.
  const categoryWeight = new Map<string, number>();
  for (const [key, list] of byCategory) {
    const total = byGroup.get(list[0].group)?.length ?? list.length;
    categoryWeight.set(key, Math.log((total + 1) / list.length) * WEIGHT.category);
  }
  const pools = new Map<string, Meta[]>();
  for (const [key, list] of byCategory) {
    pools.set(key, [...list].sort(byStanding).slice(0, CATEGORY_POOL));
  }
  const groupPools = new Map<string, Meta[]>();
  for (const [group, list] of byGroup) {
    groupPools.set(group, [...list].sort(byStanding).slice(0, CATEGORY_POOL));
  }

  function candidatesFor(self: Meta): Set<Meta> {
    const { group, icon } = self;
    const out = new Set<Meta>();
    const add = (list: Meta[] | undefined) => list?.forEach((m) => out.add(m));
    add(byFamily.get(icon.slug));
    if (icon.family) {
      add(byFamily.get(icon.family));
      const parent = metas.get(icon.family);
      if (parent) out.add(parent);
    }
    for (const word of self.words) {
      const list = byWord.get(`${group}|${word}`);
      if (list && list.length <= WORD_MAX_ICONS) add(list);
    }
    if (self.host) {
      const list = byHost.get(`${group}|${self.host}`);
      if (list && list.length <= HOST_MAX_ICONS) add(list);
    }
    for (const name of self.names) add(byName.get(`${group}|${name}`));
    for (const category of self.categories) add(pools.get(`${group}|${category}`));
    return out;
  }

  function score(self: Meta, other: Meta): number {
    const a = self.icon;
    const b = other.icon;
    let total = 0;

    if (a.family === b.slug) total += WEIGHT.parent;
    else if (b.family === a.slug) total += WEIGHT.child;
    else if (a.family && a.family === b.family) total += WEIGHT.sibling;
    // Parent and child already count ownership; the shared name must not count it twice.
    const owned = a.family === b.slug || b.family === a.slug;
    const related = total > 0;

    // A brand's own products are ordered by how well known they are, not by its category.
    if (b.family === a.slug) return total + standing(other) * WEIGHT.ownStanding;

    let shared = 0;
    for (const category of self.categories) {
      if (!other.categories.has(category)) continue;
      shared += 1;
      total += categoryWeight.get(`${self.group}|${category}`) ?? 0;
    }
    if (shared && shared === self.categories.size && shared === other.categories.size) {
      total += WEIGHT.sameCategorySet;
    }

    if (self.group === "flags") {
      if (self.words[1] === other.words[1]) total += WEIGHT.region;
      total += paletteOverlap(a, b) * WEIGHT.palette;
    } else {
      if (!owned && (b.slug.startsWith(`${a.slug}-`) || a.slug.startsWith(`${b.slug}-`))) {
        total += WEIGHT.subProduct;
      }
      // A shared word alone is coincidence (New Balance, New Relic), so it needs a second link.
      if (!owned && (shared || related)) {
        for (const word of self.words) {
          const count = byWord.get(`${self.group}|${word}`)?.length ?? 0;
          if (count > WORD_MAX_ICONS || !other.words.includes(word)) continue;
          total += word === self.words[0] && word === other.words[0] ? WEIGHT.firstWord : WEIGHT.word;
        }
      }
      if (self.names.some((n) => other.names.includes(n))) total += WEIGHT.alias;
      const hostCount = self.host ? byHost.get(`${self.group}|${self.host}`)?.length ?? 0 : 0;
      if (self.host && self.host === other.host && hostCount <= HOST_MAX_ICONS) {
        total += WEIGHT.domain;
      }
    }

    const type = a.collectionMeta?.type;
    if (type && type === b.collectionMeta?.type) total += WEIGHT.sameType;
    return total;
  }

  /** Most related first. `exclude` holds slugs the page already shows elsewhere. */
  return function related(
    icon: IconEntry,
    exclude: Iterable<string> = [],
    limit = RELATED_ICONS_LIMIT,
  ): IconEntry[] {
    const self = metas.get(icon.slug);
    if (!self) return [];
    // Versions and the badge twin of this icon have their own links on the page.
    const base = (slug: string) => slug.replace(/-badge$/, "").replace(/-\d{4}$/, "");
    const skip = new Set([...exclude, icon.slug, icon.supersedes, icon.supersededBy]);
    const seen = new Set([self.dedupeKey]);
    for (const slug of skip) {
      const meta = slug ? metas.get(slug) : undefined;
      if (meta) seen.add(meta.dedupeKey);
    }
    const out: IconEntry[] = [];

    const take = (ranked: Meta[]) => {
      for (const meta of ranked) {
        if (out.length >= limit) return;
        const { slug } = meta.icon;
        if (meta.group !== self.group || superseded.has(slug)) continue;
        if (skip.has(slug) || seen.has(meta.dedupeKey) || base(slug) === base(icon.slug)) continue;
        skip.add(slug);
        seen.add(meta.dedupeKey);
        out.push(meta.icon);
      }
    };

    take(
      [...candidatesFor(self)]
        .map((meta) => ({ meta, total: score(self, meta) }))
        // Being a candidate is not a link: without a score it waits for the fallback.
        .filter((x) => x.total > 0)
        .map(({ meta, total }) => ({ meta, total: total + standing(meta) }))
        .sort((x, y) => y.total - x.total || x.meta.icon.slug.localeCompare(y.meta.icon.slug))
        .map((x) => x.meta),
    );
    // Nothing in common with enough icons: fill with the best known of the same collection.
    if (out.length < limit) take(groupPools.get(self.group) ?? []);
    return out;
  };
}

let index: ReturnType<typeof createRelatedIndex> | null = null;

/** Related icons over the whole library; the index is built once per build worker. */
export function getRelatedIcons(icon: IconEntry, exclude?: Iterable<string>): IconEntry[] {
  index ??= createRelatedIndex(getAllIcons(), getAllPopularSlugs());
  return index(icon, exclude);
}
