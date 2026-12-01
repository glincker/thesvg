/**
 * Per-variant artwork dimensions derived from each SVG's root viewBox.
 * Pure helpers with an injectable reader so the generator and tests share them.
 */

export interface VariantMeta {
  width: number;
  height: number;
  viewBox: string;
  aspectRatio: number;
}

const SVG_TAG = /<svg\b[^>]*>/i;
const COMMENTS_AND_PROLOG = /<!--[\s\S]*?-->|<\?[\s\S]*?\?>|<!DOCTYPE[^>]*>/gi;

function attr(tag: string, name: string): string | null {
  const m = tag.match(new RegExp(`(?:^|[\\s"'])${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)')`, "i"));
  return m ? (m[1] ?? m[2] ?? "").trim() : null;
}

function toMeta(width: number, height: number, viewBox: string): VariantMeta | null {
  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) return null;
  return { width, height, viewBox, aspectRatio: Math.round((width / height) * 1000) / 1000 };
}

/** Plain numeric length only; percentages and units are not trustworthy sizes. */
function plainNumber(value: string | null): number {
  if (value === null || !/^[+-]?(?:\d+\.?\d*|\.\d+)(?:px)?$/i.test(value)) return NaN;
  return Number.parseFloat(value);
}

export function parseSvgMeta(svg: string): VariantMeta | null {
  const tag = svg.replace(COMMENTS_AND_PROLOG, "").match(SVG_TAG)?.[0];
  if (!tag) return null;

  const viewBox = attr(tag, "viewBox");
  if (viewBox) {
    const parts = viewBox.trim().split(/[\s,]+/);
    if (parts.length === 4) {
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
  meta: Record<string, VariantMeta>;
  skipped: string[];
}

/** Keys follow the order of `variants`; unreadable or unparsable variants are skipped. */
export function buildVariantMeta(
  variants: Record<string, string | undefined>,
  read: (path: string) => string | null,
): VariantMetaResult {
  const meta: Record<string, VariantMeta> = {};
  const skipped: string[] = [];
  for (const key of Object.keys(variants)) {
    const path = variants[key];
    if (!path) continue;
    const svg = read(path);
    const parsed = svg === null ? null : parseSvgMeta(svg);
    if (parsed) meta[key] = parsed;
    else skipped.push(path);
  }
  return { meta, skipped };
}
