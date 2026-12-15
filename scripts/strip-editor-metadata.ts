/**
 * Strip Inkscape/Sodipodi editor metadata from SVGs.
 *
 * Issue #368: Some SVGs use the `sodipodi:` or `inkscape:` prefix without
 * declaring `xmlns:sodipodi` / `xmlns:inkscape`, causing XML parse errors
 * in Chrome/Chromium ("Namespace prefix sodipodi on namedview is not defined").
 *
 * Fix: remove sodipodi/inkscape elements and attributes. They are editor
 * metadata only and have no rendering effect.
 *
 * Run from repo root:
 *   pnpm tsx scripts/strip-editor-metadata.ts
 *
 * Options:
 *   --dry  print what would change without writing files
 */

import { readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { resolve, join } from "node:path";

const ROOT = resolve(process.cwd());
const PUBLIC_ICONS = resolve(ROOT, "public/icons");
const DRY_RUN = process.argv.includes("--dry");

const ELEMENT_RE = /<(?:sodipodi|inkscape):[^>]*?(?:\/>|>[\s\S]*?<\/(?:sodipodi|inkscape):[^>]+>)/g;
const SELF_CLOSE_RE = /<(?:sodipodi|inkscape):[^>]*?\/>/g;
const ATTR_RE = /\s+(?:sodipodi|inkscape):[a-zA-Z-]+\s*=\s*"[^"]*"/g;
const XMLNS_SVG_DUP_RE = /\s+xmlns:svg="http:\/\/www\.w3\.org\/2000\/svg"/;

function clean(svg: string): string {
  let out = svg;
  out = out.replace(ELEMENT_RE, "");
  out = out.replace(SELF_CLOSE_RE, "");
  out = out.replace(ATTR_RE, "");
  out = out.replace(XMLNS_SVG_DUP_RE, "");
  out = out.replace(/\s{2,}/g, " ");
  out = out.replace(/>\s+</g, "><");
  return out.trim() + "\n";
}

function walkSvgs(dir: string): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    const s = statSync(full);
    if (s.isDirectory()) {
      out.push(...walkSvgs(full));
    } else if (entry.endsWith(".svg")) {
      out.push(full);
    }
  }
  return out;
}

async function main() {
  const files = walkSvgs(PUBLIC_ICONS);
  let changed = 0;
  let scanned = 0;

  for (const file of files) {
    scanned++;
    const original = readFileSync(file, "utf8");
    if (!/(sodipodi|inkscape):/i.test(original)) continue;

    const cleaned = clean(original);
    if (cleaned === original) continue;

    const rel = file.replace(ROOT + "/", "");
    const delta = original.length - cleaned.length;
    console.log(`  ${rel}  (-${delta} bytes)`);

    if (!DRY_RUN) {
      writeFileSync(file, cleaned, "utf8");
    }
    changed++;
  }

  console.log(`\nScanned ${scanned} SVGs. ${DRY_RUN ? "Would change" : "Changed"} ${changed}.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
