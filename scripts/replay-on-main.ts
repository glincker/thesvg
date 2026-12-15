/**
 * Snapshot the 130 fresh entries from the current branch tip, hard-reset
 * the branch onto origin/main, then replay the 10 thematic commits on
 * top of the new main. Resolves the icons.json append conflict that
 * arises when the modern-catalog PR is merged into main while this
 * branch is open.
 *
 * Local-only. Run from repo root after `git fetch origin`:
 *   pnpm tsx scripts/replay-on-main.ts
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
const STAGE = resolve(ROOT, "scripts/.stage-replay");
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

function step(label: string) {
  console.log(`\n[replay] ==> ${label}`);
}

function main() {
  // 1. Read fresh entries from current branch tip
  const before = JSON.parse(readFileSync(ICONS_JSON, "utf8")) as IconEntry[];
  const fresh = before.filter(
    (i) => i.dateAdded === TODAY && i.license === "MIT",
  );
  console.log(`[replay] found ${fresh.length} fresh entries on current branch`);

  // 2. Snapshot SVGs for those slugs
  if (existsSync(STAGE)) rmSync(STAGE, { recursive: true, force: true });
  mkdirSync(STAGE, { recursive: true });
  for (const entry of fresh) {
    const live = resolve(PUBLIC_ICONS, entry.slug);
    if (existsSync(live)) {
      cpSync(live, resolve(STAGE, entry.slug), { recursive: true });
    }
  }
  writeFileSync(
    resolve(STAGE, "fresh.json"),
    JSON.stringify(fresh, null, 2) + "\n",
  );
  console.log(`[replay] snapshotted ${fresh.length} icons to ${STAGE}`);

  // 3. Hard-reset onto origin/main
  step("hard-reset onto origin/main");
  execSync("git reset --hard origin/main", { cwd: ROOT });

  // 4. Restore SVG files
  step("restoring SVG files");
  for (const entry of fresh) {
    const stash = resolve(STAGE, entry.slug);
    const target = resolve(PUBLIC_ICONS, entry.slug);
    if (existsSync(stash)) {
      if (existsSync(target)) rmSync(target, { recursive: true, force: true });
      cpSync(stash, target, { recursive: true });
    }
  }

  // 5. Append fresh entries to icons.json (which now has main's state)
  step("merging entries into icons.json");
  const current = JSON.parse(readFileSync(ICONS_JSON, "utf8")) as IconEntry[];
  const existing = new Set(current.map((i) => i.slug));
  const additions = fresh.filter((f) => !existing.has(f.slug));
  console.log(`[replay] appending ${additions.length} entries (${fresh.length - additions.length} already in main)`);
  const merged = [...current, ...additions];
  writeFileSync(ICONS_JSON, JSON.stringify(merged, null, 2) + "\n");

  // 6. Cleanup stage
  rmSync(STAGE, { recursive: true, force: true });
  console.log("[replay] done - working tree now has all changes ready for re-grouping");
  console.log("[replay] next: run `pnpm tsx scripts/group-and-commit.ts`");
}

main();
