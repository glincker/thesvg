export interface IconEntry {
  slug: string;
  title: string;
  aliases: string[];
  hex: string;
  categories: string[];
  variants: Record<string, string | undefined>;
  license: string;
  url?: string;
  guidelines?: string;
  links?: Record<string, string | undefined>;
  family?: string;
  dateAdded?: string;
  collection: string;
  collectionVersion?: string;
  collectionMeta?: Record<string, string | undefined>;
  supersedes?: string;
  supersededBy?: string;
}

export function buildRegistryPayload(icons: IconEntry[]) {
  return {
    total: icons.length,
    icons: icons.map((icon) => ({
      slug: icon.slug,
      title: icon.title,
      aliases: icon.aliases,
      categories: icon.categories,
      hex: icon.hex,
      url: icon.url || null,
      guidelines: icon.guidelines || null,
      links: icon.links || null,
      license: icon.license,
      variants: Object.keys(icon.variants).filter((k) => icon.variants[k]),
    })),
  };
}

export function buildCategoriesPayload(icons: IconEntry[]) {
  const counts = new Map<string, number>();
  for (const icon of icons) {
    for (const c of icon.categories) {
      counts.set(c, (counts.get(c) || 0) + 1);
    }
  }
  const categories = Array.from(counts, ([name, count]) => ({
    name,
    count,
  })).sort((a, b) => a.name.localeCompare(b.name));
  return { categories };
}

export function buildIconsFullPayload(icons: IconEntry[]) {
  // The browse surface (grid, search, quick-preview) reads every field except
  // these collection-lineage extras, so we drop them and write minified JSON
  // instead of copying the pretty-printed source. Omitting by rest-spread keeps
  // any future IconEntry field in the index by default; only the known-unused
  // heavy fields are dropped here. This shrinks the download the browse flow
  // blocks on.
  return icons.map(
    // eslint-disable-next-line @typescript-eslint/no-unused-vars -- rest-spread omit
    ({ collectionVersion, collectionMeta, supersedes, supersededBy, ...browse }) =>
      browse,
  );
}
