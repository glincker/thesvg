import { getAllIcons, type IconEntry } from "@/lib/icons";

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
}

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
    if (legacy) rebrands.push({ current: icon, legacy });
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
