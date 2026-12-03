// Rules for what /submit accepts as a file or pasted markup, before the content checks run.
import { MAX_SVG_BYTES } from "./svg-validation";

// Slightly oversized files still load so the size check can explain why, far larger ones are refused outright.
export const MAX_LOAD_BYTES = MAX_SVG_BYTES * 20;

export type RejectReason = "type" | "empty" | "tooBig" | "notSvg" | "read";

export function rejectFile(name: string, size: number): RejectReason | null {
  if (!/\.svg$/i.test(name)) return "type";
  if (size === 0) return "empty";
  return size > MAX_LOAD_BYTES ? "tooBig" : null;
}

export function rejectMarkup(content: string): RejectReason | null {
  if (!content.trim()) return "empty";
  if (byteLength(content) > MAX_LOAD_BYTES) return "tooBig";
  return /<svg[\s/>]/i.test(content) ? null : "notSvg";
}

export function byteLength(content: string): number {
  return new TextEncoder().encode(content).length;
}

export function toKebabCase(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

export function filenameToName(filename: string): string {
  return filename
    .replace(/\.svg$/i, "")
    .replace(/[-_]/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}
