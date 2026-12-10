// Removes page data the static client never requests: each __next._full.txt duplicates the route's own .txt file.
import { readFileSync, readdirSync, rmSync } from "node:fs";
import { join } from "node:path";

const OUT = "out";
const COPY = "__next._full.txt";

function original(dir) {
  return dir === OUT ? join(OUT, "index.txt") : `${dir}.txt`;
}

function readIfPresent(path) {
  try {
    return readFileSync(path);
  } catch (error) {
    if (error.code === "ENOENT") return null;
    throw error;
  }
}

let removed = 0;
let kept = 0;
let bytes = 0;

function walk(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) walk(path);
    else if (entry.name === COPY) {
      const copy = readFileSync(path);
      // Only an exact duplicate is safe to drop.
      if (readIfPresent(original(dir))?.equals(copy)) {
        rmSync(path);
        removed += 1;
        bytes += copy.length;
      } else kept += 1;
    }
  }
}

walk(OUT);
process.stdout.write(`Removed ${removed} duplicate ${COPY} files (${Math.round(bytes / 1_000_000)} MB), kept ${kept}\n`);
// Zero means Next changed its output layout, so the step needs a fresh look.
if (removed === 0) process.exitCode = 1;
