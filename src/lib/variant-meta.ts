/**
 * Per-variant artwork metadata. Dimensions come from each SVG's root viewBox.
 * An injectable SVG reader lets the generator and tests share dimension parsing.
 */

export type ArtworkType = "symbol" | "wordmark" | "combination";

export type VariantArtworkTypes = Readonly<Record<string, Readonly<Record<string, ArtworkType>>>>;

export interface VariantMeta {
  width: number;
  height: number;
  viewBox: string;
  aspectRatio: number;
  artworkType?: ArtworkType;
}

const SVG_TAG = /^\s*<svg(?=[\s/>])(?:[^"'<>]|"[^"]*"|'[^']*')*>/i;
const COMMENTS_AND_PROLOG = /<!--[\s\S]*?-->|<\?[\s\S]*?\?>|<!DOCTYPE[^>[]*(?:\[[\s\S]*?\]\s*)?>/gi;
const ATTRIBUTE = /\s([^\s=/<>"']+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g;
const SVG_NUMBER = /^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i;

function attr(tag: string, name: string): string | null {
  const target = name.toLowerCase();
  for (const [, key, doubleQuoted, singleQuoted] of tag.matchAll(ATTRIBUTE)) {
    if (key.toLowerCase() === target) return (doubleQuoted ?? singleQuoted).trim();
  }
  return null;
}

function toMeta(width: number, height: number, viewBox: string): VariantMeta | null {
  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) return null;
  return { width, height, viewBox, aspectRatio: Math.round((width / height) * 1000) / 1000 };
}

/** Plain numeric length only; percentages and units are not trustworthy sizes. */
function plainNumber(value: string | null): number {
  const number = value?.replace(/px$/i, "");
  return number && SVG_NUMBER.test(number) ? Number(number) : NaN;
}

export function parseSvgMeta(svg: string): VariantMeta | null {
  const tag = svg.replace(COMMENTS_AND_PROLOG, "").match(SVG_TAG)?.[0];
  if (!tag) return null;

  const viewBox = attr(tag, "viewBox");
  if (viewBox) {
    const parts = viewBox.split(/\s*,\s*|\s+/);
    if (parts.length === 4 && parts.every((part) => SVG_NUMBER.test(part))) {
      const nums = parts.map(Number);
      if (nums.every(Number.isFinite)) {
        const meta = toMeta(nums[2], nums[3], parts.join(" "));
        if (meta) return meta;
      }
    }
  }

  const width = plainNumber(attr(tag, "width"));
  const height = plainNumber(attr(tag, "height"));
  return toMeta(width, height, `0 0 ${width} ${height}`);
}

export interface VariantMetaResult {
  meta: Record<string, VariantFileMeta>;
  skipped: string[];
}

export interface VariantFileMeta extends VariantMeta {
  path: string;
}

/** Keys follow the order of `variants`; unreadable or unparsable variants are skipped. */
export function buildVariantMeta(
  variants: Record<string, string | undefined>,
  read: (path: string) => string | null,
): VariantMetaResult {
  const meta: Record<string, VariantFileMeta> = {};
  const skipped: string[] = [];
  for (const key of Object.keys(variants)) {
    const path = variants[key];
    if (!path) continue;
    const svg = read(path);
    const parsed = svg === null ? null : parseSvgMeta(svg);
    if (parsed) meta[key] = { ...parsed, path };
    else skipped.push(path);
  }
  return { meta, skipped };
}

export function applyVariantArtworkTypes(
  meta: Record<string, Record<string, VariantMeta>>,
  artworkTypes: VariantArtworkTypes,
): void {
  for (const [slug, variants] of Object.entries(artworkTypes)) {
    for (const [variant, artworkType] of Object.entries(variants)) {
      if (!Object.hasOwn(meta, slug) || !Object.hasOwn(meta[slug], variant)) {
        throw new Error(`Missing variant metadata for curated artwork ${slug}/${variant}`);
      }
      meta[slug][variant].artworkType = artworkType;
    }
  }
}
