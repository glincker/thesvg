#!/usr/bin/env node

/**
 * Generate re-export modules that proxy @thesvg/icons.
 * This lets `import x from "thesvg/github"` work by re-exporting
 * from `@thesvg/icons/github`.
 */

import { readdirSync, writeFileSync, mkdirSync, rmSync } from "node:fs";
import { join, resolve } from "node:path";

const ROOT = resolve(import.meta.dirname, "..");
const DIST = join(ROOT, "dist");
const ICONS_DIST = resolve(ROOT, "../icons/dist");

// Get all icon slugs from the @thesvg/icons dist
const jsFiles = readdirSync(ICONS_DIST)
  .filter((f) => f.endsWith(".js") && f !== "index.js" && f !== "types.js");

rmSync(DIST, { recursive: true, force: true });
mkdirSync(DIST, { recursive: true });

let count = 0;

for (const file of jsFiles) {
  const slug = file.replace(".js", "");

  // ESM re-export
  writeFileSync(
    join(DIST, `${slug}.js`),
    `export * from "@thesvg/icons/${slug}";\nexport { default } from "@thesvg/icons/${slug}";\n`,
  );

  // CJS re-export
  writeFileSync(
    join(DIST, `${slug}.cjs`),
    `"use strict";\nmodule.exports = require("@thesvg/icons/${slug}");\n`,
  );

  // DTS re-export
  writeFileSync(
    join(DIST, `${slug}.d.ts`),
    `export * from "@thesvg/icons/${slug}";\nexport { default } from "@thesvg/icons/${slug}";\n`,
  );

  count++;
}

// Barrel re-exports
writeFileSync(
  join(DIST, "index.js"),
  `export * from "@thesvg/icons";\n`,
);
writeFileSync(
  join(DIST, "index.cjs"),
  `"use strict";\nmodule.exports = require("@thesvg/icons");\n`,
);
writeFileSync(
  join(DIST, "index.d.ts"),
  `export * from "@thesvg/icons";\n`,
);

// Types re-export
writeFileSync(
  join(DIST, "types.d.ts"),
  `export type { IconModule, IconVariants } from "@thesvg/icons";\n`,
);

console.log(`Built ${count} re-export modules.`);
