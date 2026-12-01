import type { IconLinks } from "@/lib/icon-links";
import iconsData from "@/data/icons.json";
import type { CollectionId } from "@/lib/collections-meta";
import { compareDateDesc } from "@/lib/icon-dates";
import type { VariantMeta } from "@/lib/variant-meta";

/**
 * The canonical list of collection ids lives in `collections-meta.ts`
 * (the single source of truth for collection metadata); this type just
 * mirrors it so the rest of this data layer has no runtime dependency
 * on that module.
 */
export type Collection = CollectionId;

/**
 * Cloud architecture collections. Their icons carry vendor taxonomy categories
 * (Compute, Networking, Integration, Kubernetes, ...) that would otherwise swamp
 * the brand categories in the sidebar. We exclude them from the default category
 * list so brand categories stay front and center; their categories still surface
 * when the user explicitly selects one of these collections.
 */
export const ARCHITECTURE_COLLECTIONS: ReadonlySet<Collection> = new Set([
  "aws",
  "azure",
  "gcp",
  "k8s",
]);

export interface IconEntry {
  slug: string;
  title: string;
  aliases: string[];
  hex: string;
  categories: string[];
  variants: {
    default: string;
    light?: string;
    dark?: string;
    mono?: string;
    color?: string;
    wordmark?: string;
    wordmarkLight?: string;
    wordmarkDark?: string;
    lockup?: string;
    lockupDark?: string;
    [key: string]: string | undefined;
  };
  /** Per-variant viewBox dimensions, keyed like `variants`. Only in /api/icons-full.json. */
  variantMeta?: Record<string, VariantMeta>;
  license: string;
  url?: string;
  guidelines?: string;
  links?: IconLinks;
  /** Slug of the parent brand icon this icon belongs to (e.g. "amazon"). */
  family?: string;
  dateAdded?: string;
  collection: Collection;
  collectionVersion?: string;
  collectionMeta?: {
    type?: string;
    parent?: string;
    /** Flags: palette as "hex:share" entries (share in percent) and color families. */
    colors?: string[];
    colorNames?: string[];
  };
  supersedes?: string;
  supersededBy?: string;
}

const icons = iconsData as IconEntry[];

// Pre-compute a Map for O(1) lookups by slug, avoiding repeated O(N) array.find calls.
// ⚡ Bolt: Use a single-pass for loop with map.set() to avoid creating intermediate tuple arrays.
const iconsBySlug = new Map<string, IconEntry>();
for (let i = 0; i < icons.length; i++) {
  const icon = icons[i];
  iconsBySlug.set(icon.slug, icon);
}

export function getAllIcons(): IconEntry[] {
  return icons;
}

export function getIconsByCollection(collection: Collection): IconEntry[] {
  return icons.filter((icon) => icon.collection === collection);
}

export function getIconBySlug(slug: string): IconEntry | undefined {
  return iconsBySlug.get(slug);
}

export function getIconsByCategory(category: string): IconEntry[] {
  // ⚡ Bolt: Single-pass for loop to avoid multiple allocations from chained .filter().some()
  // Hoisted category.toLowerCase() to prevent repeated string allocations.
  const targetCategory = category.toLowerCase();
  const out: IconEntry[] = [];
  for (let i = 0; i < icons.length; i++) {
    const icon = icons[i];
    const categories = icon.categories;
    for (let j = 0; j < categories.length; j++) {
      if (categories[j].toLowerCase() === targetCategory) {
        out.push(icon);
        break;
      }
    }
  }
  return out;
}

export function getAllCategories(): string[] {
  const cats = new Set<string>();
  for (const icon of icons) {
    for (const c of icon.categories) {
      cats.add(c);
    }
  }
  return [...cats].sort();
}

export function getCategoryCounts(collection?: Collection): { name: string; count: number }[] {
  const counts = new Map<string, number>();
  // Default view: count brand-relevant collections only, so cloud architecture
  // taxonomy (Compute, Integration, Kubernetes, ...) does not bury brand
  // categories. When a specific collection is requested, count just that one.
  // ⚡ Bolt: Use a single-pass for loop to prevent allocating intermediate arrays.
  for (let i = 0; i < icons.length; i++) {
    const icon = icons[i];
    const match = collection
      ? icon.collection === collection
      : !ARCHITECTURE_COLLECTIONS.has(icon.collection);

    if (match) {
      const categories = icon.categories;
      for (let j = 0; j < categories.length; j++) {
        const c = categories[j];
        counts.set(c, (counts.get(c) || 0) + 1);
      }
    }
  }
  // ⚡ Bolt: Use Array.from with mapping function instead of [...counts.entries()].map()
  // to prevent intermediate tuple array allocations.
  return Array.from(counts, ([name, count]) => ({ name, count }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

export function getIconCount(): number {
  return icons.length;
}

export function getCollectionCount(collection: Collection): number {
  return icons.filter((i) => i.collection === collection).length;
}

/**
 * Rounds a total down to the nearest hundred so copy like "7,600+ icons"
 * stays true as the library grows and never needs a hand edit per batch.
 * Callers append the "+".
 */
export function roundDownToHundred(n: number): number {
  return Math.floor(n / 100) * 100;
}

export function getFormattedIconCount(): string {
  return roundDownToHundred(icons.length).toLocaleString("en-US");
}

/** Specialty collections that ship hundreds of entries on one date stay out of the main feed, or they would fill it. */
const FEED_EXCLUDED_COLLECTIONS = new Set(["flags"]);

export function getRecentlyAddedIcons(limit = 12): IconEntry[] {
  return icons
    .filter((i) => i.dateAdded && !FEED_EXCLUDED_COLLECTIONS.has(i.collection))
    .sort((a, b) => compareDateDesc(a.dateAdded, b.dateAdded))
    .slice(0, limit);
}

export function getVariantCount(): number {
  let count = 0;
  for (const icon of icons) {
    count += Object.values(icon.variants).filter(Boolean).length;
  }
  return count;
}

export function getCollections(): { name: Collection; count: number }[] {
  const counts = new Map<Collection, number>();
  for (const icon of icons) {
    counts.set(icon.collection, (counts.get(icon.collection) || 0) + 1);
  }
  // ⚡ Bolt: Use Array.from with mapping function instead of [...counts.entries()].map()
  // to prevent intermediate tuple array allocations.
  return Array.from(counts, ([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count);
}
