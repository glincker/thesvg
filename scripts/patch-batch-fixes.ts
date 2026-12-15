/**
 * Apply review fixes to the brand batch from feat/expand-brand-catalog:
 *  - populate `url` for all 32 entries
 *  - assign real categories instead of "Other"
 *  - rename two slugs to match existing project conventions:
 *      b-r-automation -> bandr-automation (matches 1and1, atandt, handm)
 *      c-builder      -> cplusplus-builder (matches existing cplusplus)
 *
 * Local-only patch tool. Run from repo root:
 *   pnpm tsx scripts/patch-batch-fixes.ts
 */

import {
  existsSync,
  mkdirSync,
  readFileSync,
  renameSync,
  writeFileSync,
} from "node:fs";
import { resolve, dirname } from "node:path";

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

interface Patch {
  url: string;
  categories: string[];
  rename?: string;
}

const PATCHES: Record<string, Patch> = {
  aeromexico: { url: "https://www.aeromexico.com", categories: ["Aviation"] },
  "aldi-sud": { url: "https://www.aldi-sued.de", categories: ["Shopping"] },
  "b-r-automation": {
    url: "https://www.br-automation.com",
    categories: ["Hardware"],
    rename: "bandr-automation",
  },
  bakalari: { url: "https://www.bakalari.cz", categories: ["Education"] },
  "c-builder": {
    url: "https://www.embarcadero.com/products/cbuilder",
    categories: ["DevTool"],
    rename: "cplusplus-builder",
  },
  cachyos: { url: "https://cachyos.org", categories: ["OS", "Linux"] },
  cinny: { url: "https://cinny.in", categories: ["Communication"] },
  dicebear: { url: "https://www.dicebear.com", categories: ["Design", "DevTool"] },
  "dungeons-dragons": { url: "https://dnd.wizards.com", categories: ["Gaming"] },
  "eclipse-vert-x": { url: "https://vertx.io", categories: ["Framework"] },
  faker: { url: "https://fakerjs.dev", categories: ["DevTool", "Library"] },
  fluxer: { url: "https://fluxer.app", categories: ["DevTool"] },
  "google-display-video-360": {
    url: "https://marketingplatform.google.com/about/display-video-360/",
    categories: ["Analytics"],
  },
  "helium-browser": {
    url: "https://github.com/imputnet/helium-macos",
    categories: ["Browser"],
  },
  "hilton-hotels-resorts": {
    url: "https://www.hilton.com/en/brands/hilton-hotels/",
    categories: ["Shopping"],
  },
  "ile-de-france-mobilites": {
    url: "https://www.iledefrance-mobilites.fr",
    categories: ["Transportation"],
  },
  "l-equipe": { url: "https://www.lequipe.fr", categories: ["Entertainment"] },
  "langchain-corporate": {
    url: "https://www.langchain.com",
    categories: ["AI", "Framework"],
  },
  "metro-de-la-ciudad-de-mexico": {
    url: "https://www.metro.cdmx.gob.mx",
    categories: ["Transportation"],
  },
  "metro-de-paris": {
    url: "https://www.ratp.fr/se-deplacer/metro",
    categories: ["Transportation"],
  },
  "moonshot-ai": { url: "https://www.moonshot.cn", categories: ["AI"] },
  muller: { url: "https://www.mueller.de", categories: ["Shopping"] },
  obb: { url: "https://www.oebb.at", categories: ["Transportation"] },
  "picard-surgeles": { url: "https://www.picard.fr", categories: ["Shopping"] },
  rte: { url: "https://www.rte.ie", categories: ["Entertainment"] },
  "sao-paulo-metro": {
    url: "https://www.metro.sp.gov.br",
    categories: ["Transportation"],
  },
  softcatala: { url: "https://www.softcatala.org", categories: ["Software"] },
  "tele-quebec": {
    url: "https://www.telequebec.tv",
    categories: ["Entertainment"],
  },
  telefonica: { url: "https://www.telefonica.com", categories: ["Communication"] },
  trmnl: { url: "https://usetrmnl.com", categories: ["Hardware"] },
  ty: { url: "https://www.ty.com", categories: ["Other"] },
  zabka: { url: "https://www.zabka.pl", categories: ["Shopping"] },
};

function main() {
  const icons = JSON.parse(readFileSync(ICONS_JSON, "utf8")) as IconEntry[];
  const seen = new Set<string>();
  let patched = 0;

  for (const entry of icons) {
    const patch = PATCHES[entry.slug];
    if (!patch) continue;
    if (seen.has(entry.slug)) continue;
    seen.add(entry.slug);

    entry.url = patch.url;
    entry.categories = patch.categories;

    if (patch.rename) {
      const oldSlug = entry.slug;
      const newSlug = patch.rename;
      const oldDir = resolve(PUBLIC_ICONS, oldSlug);
      const newDir = resolve(PUBLIC_ICONS, newSlug);
      if (existsSync(oldDir) && !existsSync(newDir)) {
        mkdirSync(dirname(newDir), { recursive: true });
        renameSync(oldDir, newDir);
        console.log(`[patch] renamed dir ${oldSlug} -> ${newSlug}`);
      }
      entry.slug = newSlug;
      const remappedVariants: Record<string, string> = {};
      for (const [k, v] of Object.entries(entry.variants)) {
        remappedVariants[k] = v.replace(`/icons/${oldSlug}/`, `/icons/${newSlug}/`);
      }
      entry.variants = remappedVariants;
    }
    patched++;
  }

  writeFileSync(ICONS_JSON, JSON.stringify(icons, null, 2) + "\n");
  console.log(`[patch] updated ${patched} entries in ${ICONS_JSON}`);
}

main();
