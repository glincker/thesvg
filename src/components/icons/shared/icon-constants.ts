import type { CopyFormat } from "@/lib/copy-formats";
import { guessVariantPath, type VariantMap } from "@/lib/variant-url";

export const FORMAT_BUTTONS: {
  value: CopyFormat;
  label: string;
  description: string;
}[] = [
  { value: "svg", label: "SVG", description: "Raw SVG markup" },
  { value: "jsx", label: "JSX", description: "React component" },
  { value: "vue", label: "Vue", description: "Vue single-file component" },
  { value: "cdn", label: "CDN", description: "jsDelivr CDN link" },
  { value: "data-uri", label: "URI", description: "Base64 data URI" },
];

export const FORMAT_LABELS = (() => {
  const map = new Map<string, string>();
  for (let i = 0; i < FORMAT_BUTTONS.length; i++) {
    map.set(FORMAT_BUTTONS[i].value, FORMAT_BUTTONS[i].label);
  }
  return map;
})();

export const CDN_BASE =
  "https://cdn.jsdelivr.net/gh/glincker/thesvg@main/public/icons";

export function getJsDelivrUrl(slug: string, variant: string, variants?: VariantMap): string {
  const path = variants?.[variant] ?? guessVariantPath(slug, variant);
  return `${CDN_BASE.replace(/\/icons$/, "")}${path}`;
}
