// The `variants` map in icons.json holds the real file path for each key. File
// names are not derivable from keys (wordmarkDark may be wordmark-dark.svg, and
// default can be color.svg), so every URL must come from the map.

export const SITE_ORIGIN = "https://thesvg.org";
/** Root that serves the repo's `public/` folder, so a mapped `/icons/...` path appends directly. */
export const CDN_ORIGIN = "https://cdn.jsdelivr.net/gh/glincker/thesvg@main/public";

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

/** Same as variantUrl but on the jsDelivr CDN. */
export function variantCdnUrl(icon: VariantSource, key: string): string {
  return variantUrl(icon, key, CDN_ORIGIN);
}

/**
 * Last resort for callers that only know slug and key (no map): kebab-case guess.
 * Wrong for icons whose default is color.svg or whose file keeps camelCase.
 */
export function guessVariantPath(slug: string, key: string): string {
  return `/icons/${slug}/${key.replace(/([a-z])([A-Z])/g, "$1-$2").toLowerCase()}.svg`;
}
