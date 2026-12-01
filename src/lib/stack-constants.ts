/** Limits and fixed lists for the /stack page. One file so nothing is hardcoded in the parser, matcher or UI. */

/** Pasted text beyond this is ignored, so a stray huge paste cannot freeze the tab. */
export const STACK_MAX_INPUT_CHARS = 200_000;

/** Most names looked up in one run. */
export const STACK_MAX_NAMES = 1_000;

/** package.json fields whose keys count as part of the stack. */
export const STACK_DEP_FIELDS = [
  "dependencies",
  "devDependencies",
  "peerDependencies",
  "optionalDependencies",
] as const;

/** Variants the picker offers, in display order. Only those an icon actually ships are shown. */
export const STACK_VARIANTS = ["default", "mono", "light", "dark"] as const;
export type StackVariant = (typeof STACK_VARIANTS)[number];

/** Collections that never match a dependency name: cloud taxonomy, country flags and auth badge art. */
export const STACK_EXCLUDED_COLLECTIONS: ReadonlySet<string> = new Set([
  "aws",
  "azure",
  "gcp",
  "k8s",
  "flags",
  "auth-badges",
]);

/** Lower rank wins when two icons claim the same name, so the official brand beats a community copy. */
export const STACK_COLLECTION_RANK: Readonly<Record<string, number>> = { brands: 0, community: 1 };

/** Pixel size used by the HTML img row export. */
export const STACK_EXPORT_IMG_SIZE = 32;

export const STACK_REACT_PACKAGE = "@thesvg/react";
