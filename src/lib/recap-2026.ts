import { getAllIcons, type IconEntry } from "@/lib/icons";
import { existsSync } from "node:fs";
import { join } from "node:path";
import uiData from "@/data/ui-icons.json";

const uiManifest = uiData as unknown as { looks: string[]; sets: Record<string, unknown>; icons: { slug: string; score: number }[] };

const YEAR = "2026";

export interface RecapMonth {
  key: string;
  label: string;
  added: number;
  total: number;
}

export interface RecapRebrand {
  current: IconEntry;
  legacy: IconEntry;
  /** The artwork to show for each side, compared like for like. */
  currentSrc: string;
  legacySrc: string;
}

/** Legacy entries whose default artwork is a wordmark, so the fair comparison is wordmark to wordmark. */
const WORDMARK_LEGACY = new Set(["instagram-legacy"]);

/** Marks whose default artwork is light, so the black variant is shown on a light tile instead of forcing a dark one. */
const BLACK_VARIANT: Record<string, "mono" | "light"> = { glinr: "light", "glincker-legacy": "mono" };

export interface Recap {
  total: number;
  variants: number;
  addedThisYear: number;
  launchDate: string;
  months: RecapMonth[];
  collections: { name: string; count: number }[];
  rebrands: RecapRebrand[];
}

const MONTH_LABELS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** Everything on the recap page is derived from the registry at build time, nothing is hand counted. */
export function getRecap2026(): Recap {
  const icons = getAllIcons();
  const bySlug = new Map(icons.map((icon) => [icon.slug, icon]));
  const dated = icons.filter((icon) => icon.dateAdded?.startsWith(YEAR));

  const perMonth = new Map<string, number>();
  for (const icon of dated) {
    const key = (icon.dateAdded ?? "").slice(0, 7);
    perMonth.set(key, (perMonth.get(key) ?? 0) + 1);
  }
  const keys = [...perMonth.keys()].sort();
  let running = 0;
  const months = keys.map((key) => {
    const added = perMonth.get(key) ?? 0;
    running += added;
    return { key, label: MONTH_LABELS[Number(key.slice(5, 7)) - 1] ?? key, added, total: running };
  });

  const perCollection = new Map<string, number>();
  for (const icon of icons) perCollection.set(icon.collection, (perCollection.get(icon.collection) ?? 0) + 1);
  const collections = [...perCollection.entries()]
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count);

  const rebrands: RecapRebrand[] = [];
  for (const icon of icons) {
    const legacy = icon.supersedes ? bySlug.get(icon.supersedes) : undefined;
    if (legacy) {
      const wordmark = WORDMARK_LEGACY.has(legacy.slug) ? icon.variants.wordmark : undefined;
      const black = (entry: IconEntry): string | undefined => (BLACK_VARIANT[entry.slug] ? entry.variants[BLACK_VARIANT[entry.slug]] : undefined);
      rebrands.push({ current: icon, legacy, currentSrc: wordmark ?? black(icon) ?? icon.variants.default, legacySrc: black(legacy) ?? legacy.variants.default });
    }
  }
  rebrands.sort(
    (a, b) => (b.current.dateAdded ?? "").localeCompare(a.current.dateAdded ?? "") || a.current.slug.localeCompare(b.current.slug),
  );

  return {
    total: icons.length,
    variants: icons.reduce((n, icon) => n + Object.keys(icon.variants).length, 0),
    addedThisYear: dated.length,
    launchDate: dated.map((icon) => icon.dateAdded ?? "").sort()[0] ?? `${YEAR}-01-01`,
    months,
    collections,
    rebrands,
  };
}

export interface DotData {
  /** Six hex characters per icon, in registry order sorted by date added. */
  hexes: string;
  /** One digit per icon: months since March, 0 to 9. */
  months: string;
  /** One digit per icon: index into collectionNames. */
  colls: string;
  collectionNames: string[];
  collectionCounts: number[];
}

const FALLBACK_HEX = "8a8a8a";
const FIRST_MONTH = 3;

function normalizeHex(hex: string | undefined): string {
  const h = (hex ?? "").replace("#", "").toLowerCase();
  if (/^[0-9a-f]{6}$/.test(h)) return h;
  if (/^[0-9a-f]{3}$/.test(h)) return [...h].map((c) => c + c).join("");
  return FALLBACK_HEX;
}

/** One compact record per icon so the client can draw the whole library as dots. */
export function getDotData(): DotData {
  const icons = [...getAllIcons()].sort((a, b) => (a.dateAdded ?? "").localeCompare(b.dateAdded ?? "") || a.slug.localeCompare(b.slug));
  const counts = new Map<string, number>();
  for (const icon of icons) counts.set(icon.collection, (counts.get(icon.collection) ?? 0) + 1);
  const collectionNames = [...counts.keys()].sort((a, b) => (counts.get(b) ?? 0) - (counts.get(a) ?? 0));
  const index = new Map(collectionNames.map((name, i) => [name, i]));
  return {
    hexes: icons.map((i) => normalizeHex(i.hex)).join(""),
    months: icons.map((i) => String(Math.min(9, Math.max(0, Number((i.dateAdded ?? "").slice(5, 7)) - FIRST_MONTH)))).join(""),
    colls: icons.map((i) => String(index.get(i.collection) ?? 0)).join(""),
    collectionNames,
    collectionCounts: collectionNames.map((n) => counts.get(n) ?? 0),
  };
}

export interface SearchDemo {
  query: string;
  total: number;
  results: { slug: string; title: string; src: string }[];
}

const SEARCH_RESULTS_SHOWN = 12;

/** Token match over slug, title and aliases, so "ai" finds AI brands and not every word containing the letters. */
export function runSearchDemo(query: string): SearchDemo {
  const q = query.toLowerCase();
  const hits = getAllIcons().filter((icon) =>
    [icon.slug, icon.title, ...icon.aliases].some((text) => text.toLowerCase().split(/[^a-z0-9]+/).includes(q)),
  );
  return {
    query,
    total: hits.length,
    results: hits.slice(0, SEARCH_RESULTS_SHOWN).map((icon) => ({ slug: icon.slug, title: icon.title, src: icon.variants.default })),
  };
}

export interface CalendarData {
  /** Day counts from the Monday of the launch week, in column-major order (Mon to Sun per week). */
  counts: number[];
  startIso: string;
  busiest: { iso: string; count: number };
  activeDays: number;
}

const DAY_MS = 86_400_000;

/** Icons added per day across 2026, for the contribution-style calendar. */
export function getCalendar(): CalendarData {
  const perDay = new Map<string, number>();
  for (const icon of getAllIcons()) {
    if (icon.dateAdded?.startsWith(YEAR)) perDay.set(icon.dateAdded, (perDay.get(icon.dateAdded) ?? 0) + 1);
  }
  const days = [...perDay.keys()].sort();
  const first = new Date(`${days[0]}T00:00:00Z`);
  const last = new Date(`${days[days.length - 1]}T00:00:00Z`);
  const weekday = (first.getUTCDay() + 6) % 7;
  const start = new Date(first.getTime() - weekday * DAY_MS);
  const total = Math.ceil((last.getTime() - start.getTime()) / DAY_MS) + 1;
  const weeks = Math.ceil(total / 7);
  const counts = Array.from({ length: weeks * 7 }, (_, i) => perDay.get(new Date(start.getTime() + i * DAY_MS).toISOString().slice(0, 10)) ?? 0);
  const [iso, count] = [...perDay.entries()].sort((a, b) => b[1] - a[1])[0];
  return { counts, startIso: start.toISOString().slice(0, 10), busiest: { iso, count }, activeDays: perDay.size };
}

/** Position of each slug in the dot ordering, so the client can highlight a visitor's own tools. */
export function getDotIndexes(slugs: string[]): Record<string, number> {
  const sorted = [...getAllIcons()].sort((a, b) => (a.dateAdded ?? "").localeCompare(b.dateAdded ?? "") || a.slug.localeCompare(b.slug));
  const wanted = new Set(slugs);
  const out: Record<string, number> = {};
  sorted.forEach((icon, i) => {
    if (wanted.has(icon.slug)) out[icon.slug] = i;
  });
  return out;
}

export interface LibraryFacts {
  collections: number;
  categories: number;
  hueSample: string[];
}

const HUE_SAMPLE_STEP = 8;

/** Numbers and a colour sample for the share card. */
export function getLibraryFacts(): LibraryFacts {
  const icons = getAllIcons();
  return {
    collections: new Set(icons.map((i) => i.collection)).size,
    categories: new Set(icons.flatMap((i) => i.categories)).size,
    hueSample: icons.filter((_, i) => i % HUE_SAMPLE_STEP === 0).map((i) => normalizeHex(i.hex)),
  };
}

export interface UiFacts {
  total: number;
  sets: number;
  looks: string[];
  burstSlugs: string[];
  ambientSlugs: string[];
  lookSlug: string;
}

const UI_TILE_COUNT = 50;
/** Extra glyphs drawn dim behind the tile grid, so the screen reads as part of a much bigger set. */
const UI_AMBIENT_COUNT = 84;
const UI_LOOK_SEQUENCE = ["outline", "duotone", "offset", "fill", "depth", "glass-outline", "glass"];
const MIN_VERIFIED_TILES = 20;

/** The in-house UI icon set: its size, its looks in showing order and the glyphs whose every look file exists. */
export function getUiFacts(): UiFacts {
  const looks = UI_LOOK_SEQUENCE.filter((l) => uiManifest.looks.includes(l));
  const entries = [...uiManifest.icons].sort((a, b) => b.score - a.score || a.slug.localeCompare(b.slug));
  const complete = entries.filter((e) => looks.every((look) => existsSync(join(process.cwd(), "public", "ui", e.slug, `${look}.svg`))));
  // Where the generated files are not on disk (a fresh checkout before the UI build), trust the manifest instead.
  const pool = complete.length >= MIN_VERIFIED_TILES ? complete : entries;
  return {
    total: uiManifest.icons.length,
    sets: Object.keys(uiManifest.sets).length,
    looks,
    burstSlugs: pool.slice(0, UI_TILE_COUNT).map((e) => e.slug),
    ambientSlugs: pool.slice(UI_TILE_COUNT, UI_TILE_COUNT + UI_AMBIENT_COUNT).map((e) => e.slug),
    lookSlug: pool[0]?.slug ?? "",
  };
}
