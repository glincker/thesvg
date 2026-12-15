/**
 * Fixup pass for the modern-catalog batch on PR #136.
 *
 *  - Strip fixed width/height on the SVG root so consumers can size
 *    icons via CSS / attributes instead of being locked to the upstream
 *    pixel dimensions.
 *  - Add a viewBox to any SVG that has explicit pixel dimensions but no
 *    viewBox (leedlime case).
 *  - Tighten obviously-wrong categories that came out of the upstream's
 *    multi-tag taxonomy (e.g. "Entertainment" on Acrobat Scan).
 *  - Recategorise Dracula away from the placeholder "Other".
 *
 * Local-only. Run from repo root:
 *   pnpm tsx scripts/fixup-modern-batch.ts
 */

import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";

const ROOT = resolve(process.cwd());
const ICONS_JSON = resolve(ROOT, "src/data/icons.json");

interface IconEntry {
  slug: string;
  title: string;
  aliases: string[];
  hex: string;
  categories: string[];
  variants: Record<string, string>;
  license: string;
  url: string;
  collection: string;
  dateAdded: string;
}

function fixSvg(svgIn: string): { svg: string; changed: boolean } {
  let svg = svgIn;
  let changed = false;

  // Lift the dimensions before stripping them in case we need them
  // to synthesise a viewBox.
  const widthMatch = svg.match(/<svg\b[^>]*?\bwidth=["']([\d.]+)(?:px)?["']/i);
  const heightMatch = svg.match(/<svg\b[^>]*?\bheight=["']([\d.]+)(?:px)?["']/i);
  const hasViewBox = /<svg\b[^>]*?\bviewBox=/i.test(svg);

  if (!hasViewBox && widthMatch && heightMatch) {
    const w = widthMatch[1];
    const h = heightMatch[1];
    svg = svg.replace(
      /<svg\b/i,
      `<svg viewBox="0 0 ${w} ${h}"`,
    );
    changed = true;
  }

  // Drop width/height on the SVG root so consumers can scale freely.
  // Only target attributes on the opening <svg> tag, not nested <rect>s.
  svg = svg.replace(/(<svg\b[^>]*?)\s+width=["'][^"']+["']/i, (_m, prefix) => {
    changed = true;
    return prefix;
  });
  svg = svg.replace(/(<svg\b[^>]*?)\s+height=["'][^"']+["']/i, (_m, prefix) => {
    changed = true;
    return prefix;
  });

  return { svg, changed };
}

const CATEGORY_OVERRIDES: Record<string, string[]> = {
  dracula: ["Design", "Software"],
  // Drop spurious "Entertainment" tag from clearly-productivity Adobe tools
  "acrobat-scan": ["Software", "Productivity"],
  "adobe-aero": ["Design", "Software"],
  "adobe-sign": ["Software", "Productivity"],
  audition: ["Design", "Music", "Software"],
  captivate: ["Software", "Education", "Design"],
  "captivate-prime": ["Software", "Platform", "Education"],
  capture: ["Design", "Software"],
  "fill-and-sign": ["Software", "Productivity"],
  fresco: ["Design", "Software"],
  "http-dynamic-streaming": ["Software", "Hosting"],
  "presenter-video-express": ["Software", "Education"],
  // Tighten a couple more
  "indesign-server": ["Design", "Software", "Platform"],
  "media-server": ["Software", "Hosting"],
  portfolio: ["Software", "Design"],
};

function main() {
  const icons = JSON.parse(readFileSync(ICONS_JSON, "utf8")) as IconEntry[];
  const today = "2026-05-05";
  const fresh = icons.filter(
    (i) => i.dateAdded === today && i.license === "brand-use",
  );
  console.log(`[fixup] found ${fresh.length} entries to scan`);

  let svgEdits = 0;
  for (const entry of fresh) {
    for (const route of Object.values(entry.variants)) {
      const path = resolve(ROOT, "public", route.replace(/^\//, ""));
      if (!existsSync(path)) continue;
      const original = readFileSync(path, "utf8");
      const { svg, changed } = fixSvg(original);
      if (changed) {
        writeFileSync(path, svg);
        svgEdits++;
      }
    }
  }
  console.log(`[fixup] rewrote ${svgEdits} SVG file(s) (stripped width/height, added viewBox where missing)`);

  let catEdits = 0;
  for (const entry of fresh) {
    const override = CATEGORY_OVERRIDES[entry.slug];
    if (override) {
      entry.categories = override;
      catEdits++;
    }
  }
  console.log(`[fixup] retagged ${catEdits} categories`);

  writeFileSync(ICONS_JSON, JSON.stringify(icons, null, 2) + "\n");
  console.log(`[fixup] wrote ${ICONS_JSON}`);
}

main();
