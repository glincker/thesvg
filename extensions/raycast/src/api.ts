const BASE_URL = "https://thesvg.org";

export interface Preferences {
  defaultVariant: string;
}

export interface IconEntry {
  slug: string;
  title: string;
  aliases: string[];
  categories: string[];
  hex: string;
  url: string | null;
  variants: string[];
}

export interface IconDetail {
  slug: string;
  title: string;
  aliases: string[];
  categories: string[];
  hex: string;
  url: string | null;
  variants: Record<string, { url: string; svg: string }>;
  cdn: {
    jsdelivr: string;
    direct: string;
  };
}

interface RegistryResponse {
  total: number;
  icons: IconEntry[];
}

export interface SearchResult {
  total: number;
  icons: IconEntry[];
}

export interface Category {
  name: string;
  count: number;
}

interface FullRow extends Omit<IconEntry, "variants" | "url"> {
  url?: string | null;
  variants: Record<string, string>;
}

let cachedRegistry: RegistryResponse | null = null;
// slug -> variant key -> file path (e.g. wordmarkDark -> /icons/x/wordmark-dark.svg)
const variantPaths = new Map<string, Record<string, string>>();

// icons-full.json carries the real file path per variant key; registry.json only has the keys.
async function fetchRegistry(): Promise<RegistryResponse> {
  if (cachedRegistry) return cachedRegistry;
  const res = await fetch(`${BASE_URL}/api/icons-full.json`);
  if (!res.ok) throw new Error(`API error: ${res.status}`);
  const rows = (await res.json()) as FullRow[];
  for (const row of rows) variantPaths.set(row.slug, row.variants);
  cachedRegistry = {
    total: rows.length,
    icons: rows.map((row) => ({
      slug: row.slug,
      title: row.title,
      aliases: row.aliases,
      categories: row.categories,
      hex: row.hex,
      url: row.url ?? null,
      variants: Object.keys(row.variants),
    })),
  };
  return cachedRegistry;
}

// Mapped path when the index is loaded, else a kebab-case guess (wrong for a few icons).
function variantFilePath(slug: string, variant: string): string {
  const mapped = variantPaths.get(slug)?.[variant];
  if (mapped) return mapped;
  const file = variant.replace(/([a-z])([A-Z])/g, "$1-$2").toLowerCase();
  return `/icons/${slug}/${file}.svg`;
}

function exactMatchRank(icon: IconEntry, query: string): number {
  if (icon.slug.toLowerCase() === query) return 0;
  if (icon.title.toLowerCase() === query) return 1;
  if (icon.aliases.some((alias) => alias.toLowerCase() === query)) return 2;
  return 3;
}

export async function searchIcons(
  query?: string,
  category?: string,
  limit = 50,
): Promise<SearchResult> {
  const data = await fetchRegistry();
  let filtered = data.icons;

  if (query) {
    const q = query.toLowerCase();
    filtered = filtered.filter(
      (icon) =>
        icon.title.toLowerCase().includes(q) ||
        icon.slug.toLowerCase().includes(q) ||
        icon.aliases.some((a) => a.toLowerCase().includes(q)) ||
        icon.categories.some((c) => c.toLowerCase().includes(q)),
    );
    filtered.sort((a, b) => exactMatchRank(a, q) - exactMatchRank(b, q));
  }

  if (category && category !== "all") {
    const cat = category.toLowerCase();
    filtered = filtered.filter((icon) =>
      icon.categories.some((c) => c.toLowerCase() === cat),
    );
  }

  return {
    total: data.total,
    icons: filtered.slice(0, limit),
  };
}

async function fetchSvg(url: string): Promise<string> {
  const res = await fetch(url);
  if (!res.ok) return "";
  return res.text();
}

export async function getIcon(slug: string): Promise<IconDetail> {
  const data = await fetchRegistry();
  const entry = data.icons.find((i) => i.slug === slug);
  if (!entry) throw new Error(`Icon not found: ${slug}`);

  // Fetch SVG content for all variants in parallel
  const variantEntries = await Promise.all(
    entry.variants.map(async (v) => {
      const url = getIconUrl(slug, v);
      const svg = await fetchSvg(url);
      return [v, { url, svg }] as const;
    }),
  );

  return {
    slug: entry.slug,
    title: entry.title,
    aliases: entry.aliases,
    categories: entry.categories,
    hex: entry.hex,
    url: entry.url,
    variants: Object.fromEntries(variantEntries),
    cdn: {
      jsdelivr: getCdnUrl(slug),
      direct: getIconUrl(slug),
    },
  };
}

export async function getCategories(): Promise<Category[]> {
  const res = await fetch(`${BASE_URL}/api/categories.json`);
  if (!res.ok) throw new Error(`API error: ${res.status}`);
  const data: { categories: Category[] } = await res.json();
  return data.categories;
}

export function getIconUrl(slug: string, variant = "default"): string {
  return `${BASE_URL}${variantFilePath(slug, variant)}`;
}

export function getIconPageUrl(slug: string): string {
  return `${BASE_URL}/icon/${slug}`;
}

export function getCdnUrl(slug: string, variant = "default"): string {
  return `https://cdn.jsdelivr.net/gh/glincker/thesvg@main/public${variantFilePath(slug, variant)}`;
}

// --- Copy format helpers ---

function toPascalCase(str: string): string {
  return str
    .replace(/[^a-zA-Z0-9]+(.)/g, (_, c: string) => c.toUpperCase())
    .replace(/^(.)/, (_, c: string) => c.toUpperCase());
}

function svgToJsxAttrs(svg: string): string {
  return svg
    .replace(/\bclass="/g, 'className="')
    .replace(/\bxmlns="[^"]*"/g, "")
    .replace(
      /\b([a-z]+)-([a-z])/g,
      (_, a: string, b: string) => `${a}${b.toUpperCase()}`,
    );
}

export function toJsx(svg: string, componentName: string): string {
  const name = toPascalCase(componentName);
  const jsxSvg = svgToJsxAttrs(svg);
  return `export function ${name}Icon(props) {\n  return (\n    ${jsxSvg.replace(/<svg/, "<svg {...props}")}\n  );\n}`;
}

export function toHtmlImg(slug: string, title: string): string {
  const url = getIconUrl(slug);
  return `<img src="${url}" alt="${title}" width="24" height="24" />`;
}

export function toDataUri(svg: string): string {
  const encoded = encodeURIComponent(svg)
    .replace(/'/g, "%27")
    .replace(/"/g, "%22");
  return `data:image/svg+xml,${encoded}`;
}
