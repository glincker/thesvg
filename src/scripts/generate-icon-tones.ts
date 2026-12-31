/**
 * Writes src/data/icon-tones.json: slug -> "dark" | "light" for icons whose
 * default artwork is painted entirely in near-black or near-white. Neutral
 * icons are omitted. Run as part of the build; the card reads this map to pick
 * a contrast disc for the preview tile.
 * Also writes src/data/theme-art.json: replacements for `light`/`dark` files
 * that would vanish on the surface they are named for.
 */
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { toneFromSvg } from "../lib/icon-tone";
import raster from "../data/icon-tone-raster.json";

const root = process.cwd();
const publicDir = join(root, "public");
const dataDir = join(root, "src", "data");
const out = join(dataDir, "icon-tones.json");

interface IconDefault {
  slug: string;
  variants: { default: string; light?: string; dark?: string };
}

const icons: IconDefault[] = JSON.parse(readFileSync(join(dataDir, "icons.json"), "utf8"));

const rasterDark = new Set<string>(raster.dark);
const rasterLight = new Set<string>(raster.light);
const tones: Record<string, "dark" | "light"> = {};
let scanned = 0;
for (const { slug, variants } of icons) {
  const file = join(publicDir, variants.default);
  if (!existsSync(file)) continue;
  scanned++;

  // The raster map measures default.svg. A mapped default can be a different asset.
  const usesRasterSource = variants.default === `/icons/${slug}/default.svg`;
  const tone = usesRasterSource && rasterDark.has(slug)
    ? "dark"
    : usesRasterSource && rasterLight.has(slug)
      ? "light"
      : toneFromSvg(readFileSync(file, "utf8"));
  if (tone !== "neutral") tones[slug] = tone;
}

writeFileSync(out, JSON.stringify(tones, null, 1) + "\n");
const dark = Object.values(tones).filter((t) => t === "dark").length;
console.log(`[icon-tones] ${scanned} icons scanned: ${dark} dark, ${Object.keys(tones).length - dark} light`);

function filtered(file: string): boolean {
  const path = join(publicDir, file);
  return existsSync(path) && readFileSync(path, "utf8").includes("<filter");
}

// First candidate that does not vanish on the surface; none means keep the named file.
function visible(candidates: Array<string | undefined>, vanishing: "light" | "dark"): string | undefined {
  return candidates.find((c) => c && existsSync(join(publicDir, c)) && toneFromSvg(readFileSync(join(publicDir, c), "utf8")) !== vanishing);
}

const art: Record<string, { light?: string; dark?: string }> = {};
for (const { slug, variants } of icons) {
  const { default: base, light, dark } = variants;
  const onLight = light || base;
  const onDark = dark || base;
  if (onLight === onDark) continue;
  const fix: { light?: string; dark?: string } = {};
  // A filter repaints the file, so its fills say nothing: leave the named file alone.
  const forLight = filtered(onLight) ? undefined : visible([onLight, base, onDark], "light");
  const forDark = filtered(onDark) ? undefined : visible([onDark, base, onLight], "dark");
  if (forLight && forLight !== onLight) fix.light = forLight;
  if (forDark && forDark !== onDark) fix.dark = forDark;
  if (fix.light || fix.dark) art[slug] = fix;
}
writeFileSync(join(dataDir, "theme-art.json"), JSON.stringify(art, null, 1) + "\n");
console.log(`[theme-art] ${Object.keys(art).length} icons use a corrected light or dark file`);
