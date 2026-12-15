/**
 * Fixup pass for the Devicon batch.
 *  - Drop entire entries whose every variant exceeds the 50KB cap
 *    (zustand, ohmyzsh).
 *  - Drop only-the-oversized variant on otherwise-good entries
 *    (djangorest line variant).
 *  - Enrich the 39 [DevTool]-only entries with more specific categories
 *    using a hand-curated map.
 *  - Strip fixed width/height on SVG roots so consumers can size freely.
 *
 * Local-only. Run from repo root:
 *   pnpm tsx scripts/fixup-devicon-batch.ts
 */

import { existsSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

const ROOT = resolve(process.cwd());
const ICONS_JSON = resolve(ROOT, "src/data/icons.json");
const PUBLIC_ICONS = resolve(ROOT, "public/icons");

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

const FIFTY_KB = 50 * 1024;

const DROP_ENTIRE: string[] = ["zustand", "ohmyzsh"];

const DROP_VARIANT: Array<{ slug: string; variant: string }> = [
  { slug: "djangorest", variant: "line" },
];

const CATEGORY_OVERRIDES: Record<string, string[]> = {
  appcelerator: ["DevTool", "Framework"],
  argocd: ["DevTool", "Cloud"],
  browserstack: ["DevTool", "Software"],
  codeac: ["DevTool", "Software"],
  codepen: ["DevTool", "Software"],
  dataspell: ["DevTool", "Database"],
  denojs: ["Framework", "Language"],
  devicon: ["DevTool", "Design"],
  gazebo: ["DevTool", "Software"],
  godot: ["Gaming", "DevTool"],
  ohmyzsh: ["DevTool", "OS"],
  pkl: ["Language"],
  apl: ["Language"],
  awk: ["Language"],
  apex: ["Language"],
  carbon: ["Design", "Framework"],
  detaspace: ["Cloud", "Hosting"],
  ghost: ["CMS", "Software"],
  haproxy: ["DevTool", "Cloud"],
  hugo: ["Framework", "CMS"],
  jaegertracing: ["DevTool", "Analytics"],
  jenkins: ["DevTool"],
  julia: ["Language"],
  k3s: ["DevTool", "Cloud"],
  k6: ["DevTool"],
  kdb: ["Database"],
  knative: ["Cloud", "DevTool"],
  knex: ["DevTool", "Database"],
  ktor: ["Framework"],
  lerna: ["DevTool"],
  liquibase: ["DevTool", "Database"],
  meilisearch: ["DevTool", "Database"],
  modx: ["CMS"],
  mongoose: ["Library", "Database"],
  nano: ["DevTool"],
  pyscript: ["Framework", "Language"],
  rspec: ["DevTool"],
  scilab: ["Software"],
  selenium: ["DevTool"],
  servicestack: ["Framework"],
  sketchup: ["Design", "Software"],
  smalltalk: ["Language"],
  sublime: ["DevTool"],
  superrent: ["Software"],
  tensorflow: ["AI", "Framework"],
  travis: ["DevTool"],
  unity: ["Gaming", "DevTool"],
  unrealengine: ["Gaming", "DevTool"],
  vagrant: ["DevTool"],
  vscode: ["DevTool"],
  webstorm: ["DevTool"],
  yarn: ["DevTool"],
  yii: ["Framework"],
  zig: ["Language"],
};

function fixSvg(svgIn: string): { svg: string; changed: boolean } {
  let svg = svgIn;
  let changed = false;
  // Drop width/height on the SVG root so icons scale freely.
  svg = svg.replace(/(<svg\b[^>]*?)\s+width=["'][^"']+["']/i, (_m, p) => {
    changed = true;
    return p;
  });
  svg = svg.replace(/(<svg\b[^>]*?)\s+height=["'][^"']+["']/i, (_m, p) => {
    changed = true;
    return p;
  });
  return { svg, changed };
}

function main() {
  const icons = JSON.parse(readFileSync(ICONS_JSON, "utf8")) as IconEntry[];

  // 1. Drop entire entries
  const dropSet = new Set(DROP_ENTIRE);
  const remaining = icons.filter((i) => {
    if (dropSet.has(i.slug) && i.dateAdded === "2026-05-05" && i.license === "MIT") {
      const dir = resolve(PUBLIC_ICONS, i.slug);
      if (existsSync(dir)) rmSync(dir, { recursive: true, force: true });
      console.log(`[fixup] dropped entire entry: ${i.slug}`);
      return false;
    }
    return true;
  });

  // 2. Drop oversized variants
  for (const { slug, variant } of DROP_VARIANT) {
    const entry = remaining.find((i) => i.slug === slug);
    if (!entry || !entry.variants[variant]) continue;
    const file = resolve(ROOT, "public", entry.variants[variant].replace(/^\//, ""));
    if (existsSync(file)) rmSync(file);
    delete entry.variants[variant];
    console.log(`[fixup] dropped variant ${slug}/${variant}`);
  }

  // 3. Enrich categories
  let catEdits = 0;
  for (const entry of remaining) {
    if (entry.dateAdded !== "2026-05-05" || entry.license !== "MIT") continue;
    const override = CATEGORY_OVERRIDES[entry.slug];
    if (override) {
      entry.categories = override;
      catEdits++;
    }
  }
  console.log(`[fixup] retagged ${catEdits} entries`);

  // 4. Strip width/height from this batch's SVGs
  let svgEdits = 0;
  for (const entry of remaining) {
    if (entry.dateAdded !== "2026-05-05" || entry.license !== "MIT") continue;
    for (const route of Object.values(entry.variants)) {
      const path = resolve(ROOT, "public", route.replace(/^\//, ""));
      if (!existsSync(path)) continue;
      const { svg, changed } = fixSvg(readFileSync(path, "utf8"));
      if (changed) {
        writeFileSync(path, svg);
        svgEdits++;
      }
    }
  }
  console.log(`[fixup] rewrote ${svgEdits} SVGs (stripped width/height)`);

  // 5. Sanity check final batch sizes
  const finalIssues: string[] = [];
  for (const entry of remaining) {
    if (entry.dateAdded !== "2026-05-05" || entry.license !== "MIT") continue;
    for (const [v, route] of Object.entries(entry.variants)) {
      const path = resolve(ROOT, "public", route.replace(/^\//, ""));
      if (!existsSync(path)) {
        finalIssues.push(`${entry.slug}/${v}: missing`);
        continue;
      }
      const stat = statSync(path);
      if (stat.size > FIFTY_KB) finalIssues.push(`${entry.slug}/${v}: ${(stat.size/1024).toFixed(1)}KB > 50KB`);
    }
  }
  console.log(`[fixup] final issues: ${finalIssues.length}`);
  for (const i of finalIssues) console.log(`  ${i}`);

  writeFileSync(ICONS_JSON, JSON.stringify(remaining, null, 2) + "\n");
  console.log(`[fixup] wrote ${ICONS_JSON} (${remaining.length} total entries)`);
}

main();
