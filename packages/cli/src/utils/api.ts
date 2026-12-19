// Registry API client - fetches the static manifest and filters client-side.
// thesvg ships as a static site; there is no dynamic API.

const BASE_URL = "https://thesvg.org";
const REGISTRY_PATH = "/api/registry.json";
// registry.json only lists variant keys; icons-full.json maps each key to its real file path.
const FULL_PATH = "/api/icons-full.json";

export interface IconVariants {
  default: string;
  light?: string;
  dark?: string;
  mono?: string;
  wordmark?: string;
  wordmarkLight?: string;
  wordmarkDark?: string;
  lockup?: string;
  lockupDark?: string;
}

export interface IconEntry {
  slug: string;
  title: string;
  aliases: string[];
  hex: string;
  categories: string[];
  variants: IconVariants;
  license: string;
  url?: string;
  guidelines?: string;
}

export interface IconListResponse {
  total: number;
  offset: number;
  limit: number;
  icons: IconEntry[];
}

interface RegistryIcon {
  slug: string;
  title: string;
  aliases: string[];
  categories: string[];
  hex: string;
  url: string | null;
  license: string;
  variants: string[];
}

interface RegistryDocument {
  total: number;
  icons: RegistryIcon[];
}

function isRegistryIcon(value: unknown): value is RegistryIcon {
  if (typeof value !== "object" || value === null) return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v["slug"] === "string" &&
    typeof v["title"] === "string" &&
    Array.isArray(v["aliases"]) &&
    Array.isArray(v["categories"]) &&
    typeof v["hex"] === "string" &&
    typeof v["license"] === "string" &&
    Array.isArray(v["variants"])
  );
}

function isRegistryDocument(value: unknown): value is RegistryDocument {
  if (typeof value !== "object" || value === null) return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v["total"] === "number" &&
    Array.isArray(v["icons"]) &&
    v["icons"].every(isRegistryIcon)
  );
}

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly statusCode?: number
  ) {
    super(message);
    this.name = "ApiError";
  }
}

let cachedRegistry: RegistryDocument | null = null;

let cachedPaths: Map<string, Record<string, string>> | null | undefined;

export function __resetCachedRegistryForTest() {
  cachedRegistry = null;
  cachedPaths = undefined;
}

// Best effort and tried once: null means callers fall back to a kebab-case file name guess.
async function loadVariantPaths(): Promise<Map<string, Record<string, string>> | null> {
  if (cachedPaths !== undefined) return cachedPaths;
  cachedPaths = null;
  try {
    const response = await fetch(`${BASE_URL}${FULL_PATH}`);
    if (!response.ok) return null;
    const rows: unknown = await response.json();
    if (!Array.isArray(rows)) return null;
    const map = new Map<string, Record<string, string>>();
    for (const row of rows) {
      if (typeof row !== "object" || row === null) continue;
      const r = row as Record<string, unknown>;
      if (typeof r["slug"] !== "string" || typeof r["variants"] !== "object" || r["variants"] === null) continue;
      map.set(r["slug"], r["variants"] as Record<string, string>);
    }
    cachedPaths = map;
  } catch {
    cachedPaths = null;
  }
  return cachedPaths;
}

async function resolveVariantPath(slug: string, variant: string): Promise<string> {
  const variants = (await loadVariantPaths())?.get(slug);
  const mapped =
    variants && Object.hasOwn(variants, variant) && typeof variants[variant] === "string"
      ? variants[variant]
      : undefined;
  if (mapped) return mapped;
  return `/icons/${encodeURIComponent(slug)}/${variantToFilename(variant)}.svg`;
}

async function fetchRegistry(): Promise<RegistryDocument> {
  if (cachedRegistry) return cachedRegistry;

  const url = `${BASE_URL}${REGISTRY_PATH}`;
  let response: Response;

  try {
    response = await fetch(url);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown network error";
    throw new ApiError(`Network error fetching ${url}: ${message}`);
  }

  if (!response.ok) {
    throw new ApiError(
      `Failed to fetch registry: HTTP ${response.status}`,
      response.status
    );
  }

  let json: unknown;
  try {
    json = await response.json();
  } catch {
    throw new ApiError(`Invalid JSON response from ${url}`);
  }

  if (!isRegistryDocument(json)) {
    throw new ApiError("Unexpected registry shape");
  }

  cachedRegistry = json;
  return json;
}

function variantsArrayToObject(
  slug: string,
  variants: string[],
  paths?: Record<string, string>
): IconVariants {
  const ownPath = (key: string): string | undefined =>
    paths && Object.hasOwn(paths, key) && typeof paths[key] === "string"
      ? paths[key]
      : undefined;
  const result: IconVariants = {
    default: ownPath("default") ?? `/icons/${slug}/default.svg`,
  };
  for (const variant of variants) {
    if (variant === "default") continue;
    // Define the key directly so "__proto__" never invokes the inherited setter.
    Object.defineProperty(result, variant, {
      value: ownPath(variant) ?? `/icons/${slug}/${variantToFilename(variant)}.svg`,
      enumerable: true,
      writable: true,
      configurable: true,
    });
  }
  return result;
}

function toIconEntry(icon: RegistryIcon, paths?: Record<string, string>): IconEntry {
  const entry: IconEntry = {
    slug: icon.slug,
    title: icon.title,
    aliases: icon.aliases,
    hex: icon.hex,
    categories: icon.categories,
    variants: variantsArrayToObject(icon.slug, icon.variants, paths),
    license: icon.license,
  };
  if (icon.url) entry.url = icon.url;
  return entry;
}

/**
 * Fetch a single icon by slug from the registry.
 */
export async function fetchIcon(slug: string): Promise<IconEntry> {
  const registry = await fetchRegistry();
  const found = registry.icons.find((i) => i.slug === slug);
  if (!found) {
    throw new ApiError(`Not found: ${slug}`, 404);
  }
  return toIconEntry(found, (await loadVariantPaths())?.get(slug));
}

/**
 * Fetch the full icon list, optionally filtered by category.
 */
export async function fetchIconList(options?: {
  category?: string;
  query?: string;
  limit?: number;
}): Promise<IconListResponse> {
  const registry = await fetchRegistry();
  let icons = registry.icons;

  if (options?.category) {
    const wanted = options.category.toLowerCase();
    const filtered: RegistryIcon[] = [];
    for (let i = 0; i < icons.length; i++) {
      const icon = icons[i];
      const cats = icon.categories;
      let match = false;
      for (let j = 0; j < cats.length; j++) {
        if (cats[j].toLowerCase() === wanted) {
          match = true;
          break;
        }
      }
      if (match) filtered.push(icon);
    }
    icons = filtered;
  }

  if (options?.query) {
    const q = options.query.toLowerCase().replace(/^#/, "");
    const filtered: RegistryIcon[] = [];
    for (let i = 0; i < icons.length; i++) {
      const icon = icons[i];
      if (icon.slug.toLowerCase().includes(q)) {
        filtered.push(icon);
        continue;
      }
      if (icon.title.toLowerCase().includes(q)) {
        filtered.push(icon);
        continue;
      }
      const aliases = icon.aliases;
      let aliasMatch = false;
      for (let j = 0; j < aliases.length; j++) {
        if (aliases[j].toLowerCase().includes(q)) {
          aliasMatch = true;
          break;
        }
      }
      if (aliasMatch) filtered.push(icon);
    }
    icons = filtered;
  }

  const total = icons.length;
  const limit = options?.limit;
  const limited = limit !== undefined ? icons.slice(0, limit) : icons;

  return {
    total,
    offset: 0,
    limit: limit ?? total,
    icons: limited.map((i) => toIconEntry(i)),
  };
}

/**
 * Fetch the raw SVG content for a given icon + variant from the CDN.
 */
export async function fetchSvgContent(
  slug: string,
  variant: string = "default"
): Promise<string> {
  const url = `${BASE_URL}${await resolveVariantPath(slug, variant)}`;

  let response: Response;
  try {
    response = await fetch(url);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown network error";
    throw new ApiError(`Network error fetching SVG from ${url}: ${message}`);
  }

  if (!response.ok) {
    if (response.status === 404) {
      throw new ApiError(
        `SVG not found for "${slug}" (variant: ${variant})`,
        404
      );
    }
    throw new ApiError(
      `Failed to fetch SVG: HTTP ${response.status}`,
      response.status
    );
  }

  return response.text();
}

function variantToFilename(variant: string): string {
  return variant.replace(/([a-z])([A-Z])/g, "$1-$2").toLowerCase();
}
