import { COLLECTION_IDS } from "@/lib/collections-meta";
import { compareDateDesc } from "@/lib/icon-dates";
import type { Collection, IconEntry } from "@/lib/icons";
import { getAllPopularSlugs, getPopularSlugs } from "@/lib/popular-icons";

// Package managers, runtimes and languages lead the developer-facing slides.
const DEV_SLUGS = [
  "npm", "pnpm", "yarn", "bun", "deno", "nodejs", "typescript", "javascript", "python", "go", "rust", "java",
  "php", "ruby", "swift", "kotlin", "react", "vue", "svelte", "angular", "nextjs", "vite", "docker", "tailwindcss",
  "webpack", "esbuild", "babel", "eslint", "prettier", "github", "jsdelivr", "unpkg",
];

export const DEV_FLOAT_SLUGS = [...DEV_SLUGS, ...getPopularSlugs("brands").filter((slug) => !DEV_SLUGS.includes(slug))];

export const HERO_ROW_ICON_LIMIT = 70;

export interface HeroVisualIcon {
  slug: string;
  title: string;
  variants: Pick<IconEntry["variants"], "default" | "light" | "dark">;
}

interface CollectionHeroData {
  popularIcons: IconEntry[];
  recentIcons: IconEntry[];
  topCategories: { name: string; count: number }[];
  rowCandidates: HeroVisualIcon[];
}

export interface HomeHeroData {
  collections: Record<Collection, CollectionHeroData>;
  slideIcons: Record<string, HeroVisualIcon>;
}

function visualIcon({ slug, title, variants: { default: logo, light, dark } }: IconEntry): HeroVisualIcon {
  return { slug, title, variants: { default: logo, light, dark } };
}

/** Collect the icons the landing can display before the visitor searches or filters. */
export function getHomeHeroData(icons: IconEntry[], recentAcrossCollections: IconEntry[]): HomeHeroData {
  const bySlug = new Map(icons.map((icon) => [icon.slug, icon]));
  const getEntries = (slugs: Iterable<string>): IconEntry[] => {
    const entries: IconEntry[] = [];
    for (const slug of slugs) {
      const entry = bySlug.get(slug);
      if (entry) entries.push(entry);
    }
    return entries;
  };

  const collections = Object.fromEntries(COLLECTION_IDS.map((collection) => {
    const entries = icons.filter((icon) => icon.collection === collection);
    const counts = new Map<string, number>();
    for (const { categories } of entries) {
      for (const category of categories) counts.set(category, (counts.get(category) ?? 0) + 1);
    }
    const topCategories = Array.from(counts, ([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 8);
    const recentIcons = collection === "brands" ? recentAcrossCollections : entries
      .filter((icon) => icon.dateAdded)
      .sort((a, b) => compareDateDesc(a.dateAdded, b.dateAdded))
      .slice(0, 12);

    return [collection, {
      popularIcons: getEntries(getPopularSlugs(collection)),
      recentIcons,
      topCategories,
      rowCandidates: entries.slice(0, HERO_ROW_ICON_LIMIT).map(visualIcon),
    }];
  })) as Record<Collection, CollectionHeroData>;

  const slideSlugs = new Set([...getAllPopularSlugs(), ...DEV_FLOAT_SLUGS]);
  const slideIcons = Object.fromEntries(getEntries(slideSlugs).map((icon) => [icon.slug, visualIcon(icon)]));
  return { collections, slideIcons };
}
