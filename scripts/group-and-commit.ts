/**
 * Take the 130 fresh entries currently sitting in the working tree and
 * split them into ~10 thematic commits grouped by primary category.
 * Resets the staging area between groups so each commit is just the
 * icons for that theme.
 *
 * Local-only. Run from repo root after the catalog is fully prepared:
 *   pnpm tsx scripts/group-and-commit.ts
 */

import {
  cpSync,
  existsSync,
  mkdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { resolve } from "node:path";
import { execSync } from "node:child_process";

const ROOT = resolve(process.cwd());
const ICONS_JSON = resolve(ROOT, "src/data/icons.json");
const PUBLIC_ICONS = resolve(ROOT, "public/icons");
const STAGE_DIR = resolve(ROOT, "scripts/.stage");
const TODAY = new Date().toISOString().slice(0, 10);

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

const GROUP_LABEL: Record<string, string> = {
  Language: "programming language",
  Framework: "framework",
  Library: "library",
  Database: "database",
  DevTool: "developer tool",
  VCS: "version control",
  Cloud: "cloud and infrastructure",
  Hosting: "hosting and edge",
  Storage: "storage",
  Security: "security",
  Auth: "authentication",
  CMS: "content management",
  AI: "AI",
  Design: "design tool",
  Gaming: "gaming",
  Analytics: "analytics",
  OS: "operating system",
  Software: "software",
};

function commitMessage(label: string, count: number): string {
  return `feat: add ${count} ${label} icons`;
}

function groupOf(entry: IconEntry): string {
  for (const cat of entry.categories) {
    if (GROUP_LABEL[cat]) return cat;
  }
  return "Software";
}

function applyEntries(group: IconEntry[], baseIcons: IconEntry[]): IconEntry[] {
  // Append to a fresh copy so we keep base intact.
  return [...baseIcons, ...group];
}

function main() {
  const finalIcons = JSON.parse(readFileSync(ICONS_JSON, "utf8")) as IconEntry[];
  const fresh = finalIcons.filter(
    (i) => i.dateAdded === TODAY && i.license === "MIT",
  );
  console.log(`[group] found ${fresh.length} fresh entries to split`);

  // Stash files temporarily so we can replay them per group
  if (existsSync(STAGE_DIR)) rmSync(STAGE_DIR, { recursive: true, force: true });
  mkdirSync(STAGE_DIR, { recursive: true });
  for (const entry of fresh) {
    const live = resolve(PUBLIC_ICONS, entry.slug);
    if (existsSync(live)) {
      cpSync(live, resolve(STAGE_DIR, entry.slug), { recursive: true });
    }
  }

  // Reset working tree to base state
  execSync("git checkout HEAD -- src/data/icons.json", { cwd: ROOT });
  for (const entry of fresh) {
    const live = resolve(PUBLIC_ICONS, entry.slug);
    if (existsSync(live)) rmSync(live, { recursive: true, force: true });
  }
  console.log("[group] working tree reset");

  // Group by primary category
  const groups = new Map<string, IconEntry[]>();
  for (const entry of fresh) {
    const g = groupOf(entry);
    if (!groups.has(g)) groups.set(g, []);
    groups.get(g)!.push(entry);
  }
  // Sort groups by size (largest first) so the biggest changes land in
  // the earliest commit and the smaller, more specific ones close out.
  const ordered = [...groups.entries()].sort((a, b) => b[1].length - a[1].length);
  console.log(`[group] ${ordered.length} groups`);
  for (const [g, items] of ordered) {
    console.log(`  ${GROUP_LABEL[g] || g.toLowerCase()}: ${items.length}`);
  }

  // Read base icons.json (without our 130 entries)
  let currentIcons = JSON.parse(readFileSync(ICONS_JSON, "utf8")) as IconEntry[];

  for (const [g, items] of ordered) {
    // Stage SVG files for this group
    for (const entry of items) {
      const stage = resolve(STAGE_DIR, entry.slug);
      const live = resolve(PUBLIC_ICONS, entry.slug);
      if (existsSync(stage)) {
        if (existsSync(live)) rmSync(live, { recursive: true, force: true });
        cpSync(stage, live, { recursive: true });
      }
    }
    // Update icons.json
    currentIcons = applyEntries(items, currentIcons);
    writeFileSync(ICONS_JSON, JSON.stringify(currentIcons, null, 2) + "\n");

    // Stage and commit
    execSync("git add src/data/icons.json public/icons/", { cwd: ROOT });
    const label = GROUP_LABEL[g] || g.toLowerCase();
    const msg = commitMessage(label, items.length);
    const titles = items.map((i) => i.title).slice(0, 12).join(", ");
    const body = `Onboards ${items.length} new ${label} icons.\n\nIncludes: ${titles}${items.length > 12 ? ", ..." : ""}.\n\nCo-Authored-By: Glinr <bot@glincker.com>`;
    execSync(`git commit -m ${JSON.stringify(msg)} -m ${JSON.stringify(body)}`, {
      cwd: ROOT,
    });
    console.log(`[group] committed ${label} (${items.length})`);
  }

  rmSync(STAGE_DIR, { recursive: true, force: true });
  console.log("[group] done");
}

main();
