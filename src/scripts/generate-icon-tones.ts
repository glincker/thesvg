/**
 * Writes src/data/icon-tones.json: slug -> "dark" | "light" for icons whose
 * default artwork is painted entirely in near-black or near-white. Neutral
 * icons are omitted. Run as part of the build; the card reads this map to pick
 * a contrast disc for the preview tile.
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
  variants: { default: string };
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
