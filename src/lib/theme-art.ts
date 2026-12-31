import overrides from "@/data/theme-art.json";

interface ThemedIcon {
  slug: string;
  variants: { default?: string; light?: string; dark?: string };
}

/**
 * The files to show on a light and on a dark surface. `light` and `dark` file
 * names are not consistent across brands, so the generator records corrections.
 */
export function themeArt({ slug, variants }: ThemedIcon): { light: string; dark: string } {
  const fix = (overrides as Record<string, { light?: string; dark?: string }>)[slug];
  return {
    light: fix?.light ?? (variants.light || variants.default || ""),
    dark: fix?.dark ?? (variants.dark || variants.default || ""),
  };
}
