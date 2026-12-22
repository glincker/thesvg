// The `variants` map in icons.json holds the real file path for each key. File
// names are not derivable from keys (wordmarkDark may be wordmark-dark.svg, and
// default can be color.svg), so every URL must come from the map.

export const SITE_ORIGIN = "https://thesvg.org";
/**
 * jsDelivr serves the npm packages, not the git repo: its `gh/` route rejects tags once the repo passes
 * its 50 MB limit. Brand SVGs live in @thesvg/static, flags in @thesvg/flags.
 */
export const JSDELIVR_NPM = "https://cdn.jsdelivr.net/npm";
export const CDN_STATIC_BASE = `${JSDELIVR_NPM}/@thesvg/static@latest/dist/svg`;
export const CDN_FLAGS_BASE = `${JSDELIVR_NPM}/@thesvg/flags@latest/dist/svg`;

// Flag variant files map onto the flags package folders (default is the 4x3 rectangle).
const FLAG_FOLDER: Record<string, string> = { default: "4x3", square: "1x1", circle: "circle" };
const FLAG_PATH = /^\/icons\/flag-([a-z0-9-]+)\/(default|square|circle)\.svg$/;

interface VariantSource {
  slug: string;
  variants: Record<string, string | undefined>;
}

export type VariantMap = Record<string, string | undefined>;

/** Mapped path for a key, or the default variant's path when the key is missing. */
export function variantPath(icon: VariantSource, key: string): string {
  return icon.variants[key] ?? icon.variants.default ?? `/icons/${icon.slug}/default.svg`;
}

/** Absolute URL for one variant, e.g. https://thesvg.org/icons/glinr/wordmark-dark.svg. */
export function variantUrl(icon: VariantSource, key: string, base: string = SITE_ORIGIN): string {
  return `${base}${variantPath(icon, key)}`;
}

/** CDN URL for a mapped `/icons/<slug>/<file>.svg` path, routed to the package that ships it. */
export function cdnUrlForPath(path: string): string {
  const flag = FLAG_PATH.exec(path);
  if (flag) return `${CDN_FLAGS_BASE}/${FLAG_FOLDER[flag[2]]}/${flag[1]}.svg`;
  return `${CDN_STATIC_BASE}${path.replace(/^\/icons/, "")}`;
}

/** Same as variantUrl but on the jsDelivr CDN. */
export function variantCdnUrl(icon: VariantSource, key: string): string {
  return cdnUrlForPath(variantPath(icon, key));
}

/**
 * Last resort for callers that only know slug and key (no map): kebab-case guess.
 * Wrong for icons whose default is color.svg or whose file keeps camelCase.
 */
export function guessVariantPath(slug: string, key: string): string {
  return `/icons/${slug}/${key.replace(/([a-z])([A-Z])/g, "$1-$2").toLowerCase()}.svg`;
}
