import { formatSvg } from "@/lib/copy-formats";
import type { VariantMap } from "@/lib/variant-url";
import { slugToPascalCase } from "@/lib/code-snippets";
import { STACK_EXPORT_IMG_SIZE, STACK_REACT_PACKAGE } from "@/lib/stack-constants";

export interface StackPick {
  slug: string;
  title: string;
  variant: string;
  variants?: VariantMap;
}

/** The CDN url comes from the shared copy-format helper so the variant file naming stays in one place. */
function url(pick: StackPick): string {
  return formatSvg("", "cdn", pick.slug, pick.variant, pick.variants);
}

export function markdownBadges(picks: readonly StackPick[]): string {
  return picks.map((p) => `![${p.title}](${url(p)})`).join(" ");
}

export function htmlImages(picks: readonly StackPick[]): string {
  return picks
    .map((p) => `<img src="${url(p)}" alt="${p.title}" width="${STACK_EXPORT_IMG_SIZE}" height="${STACK_EXPORT_IMG_SIZE}" />`)
    .join("\n");
}

/** Named imports use the default variant, the package exports one component per brand. */
export function reactImport(picks: readonly StackPick[]): string {
  const names = picks.map((p) => slugToPascalCase(p.slug));
  return `import { ${names.join(", ")} } from '${STACK_REACT_PACKAGE}';`;
}
