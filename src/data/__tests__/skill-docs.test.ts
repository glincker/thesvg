import { existsSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { expect } from "vitest";
import { unit } from "skillunit/vitest";
import iconsData from "@/data/icons.json";
import {
  buildCategoriesPayload,
  buildIconsFullPayload,
  buildRegistryPayload,
  type IconEntry,
} from "@/lib/api-payloads";
import { generateSnippet } from "@/lib/code-snippets";
import {
  CDN_STATIC_BASE,
  SITE_ORIGIN,
  variantCdnUrl,
  variantUrl,
} from "@/lib/variant-url";

const CDN_ICONS_JSON_URL = CDN_STATIC_BASE.replace(/\/svg$/, "/icons.json");

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");
const SKILL = "skills/thesvg/SKILL.md";
const AWS_EXAMPLE = "skills/thesvg/examples/aws-architecture-diagram.md";

const icons = iconsData as IconEntry[];
const iconsBySlug = new Map(icons.map((icon) => [icon.slug, icon]));

function readJson<T>(relPath: string): T {
  return JSON.parse(readFileSync(join(ROOT, relPath), "utf8")) as T;
}

function getIcon(slug: string): IconEntry {
  const icon = iconsBySlug.get(slug);
  expect(icon, `unknown icon slug "${slug}" in src/data/icons.json`).toBeDefined();
  return icon!;
}

function assertIconUrlExists(url: string): void {
  if (url.includes("{")) return;
  let rel: string | undefined;
  if (url.startsWith(`${CDN_STATIC_BASE}/`)) {
    rel = url.slice(`${CDN_STATIC_BASE}/`.length);
  } else if (url.startsWith(`${SITE_ORIGIN}/icons/`)) {
    rel = url.slice(`${SITE_ORIGIN}/icons/`.length);
  }
  if (!rel) return;
  expect(
    existsSync(join(ROOT, "public/icons", rel)),
    `missing icon file for documented URL ${url}`,
  ).toBe(true);
}

unit("catalog-count-floor", { target: `${SKILL}#thesvg-agent-skill` }, (u) => {
  const floor = Math.floor(icons.length / 1000) * 1000;
  expect(floor).toBeGreaterThan(0);
  u.syncMatch(/\b[\d,]+\+ brand SVGs\b/, `${floor.toLocaleString("en-US")}+ brand SVGs`);
});

unit("ui-icons-boundary", { target: `${SKILL}#when-to-use-this-skill` }, (u) => {
  const uiReactPkg = readJson<{ name: string }>("packages/ui-react/package.json");
  u.syncMatch(/`@thesvg\/ui-[a-z-]+`/, `\`${uiReactPkg.name}\``);
});

unit("primary-url-template", { target: `${SKILL}#primary-recommended-for-agents` }, (u) => {
  u.syncCodeBlock("", `${CDN_STATIC_BASE}{path}`);
});

unit("alternate-url-template", { target: `${SKILL}#alternate-for-end-user-facing-ui` }, (u) => {
  u.syncCodeBlock("", `${SITE_ORIGIN}/icons{path}`);
});

// Markdown remains the source of truth for which example URLs are showcased;
// this test validates every documented URL against CDN_STATIC_BASE and public/icons/.
unit("url-examples", { target: `${SKILL}#examples` }, (u) => {
  const urls = u.section.urls();
  expect(urls.length).toBeGreaterThanOrEqual(5);
  for (const url of urls) {
    expect(url.startsWith(`${CDN_STATIC_BASE}/`)).toBe(true);
    assertIconUrlExists(url);
  }
});

unit("catalog-endpoints-schema", { target: `${SKILL}#finding-the-right-slug` }, (u) => {
  u.syncMatch(/GET https:\/\/cdn\.jsdelivr\.net\/[^\s]+\/icons\.json/, `GET ${CDN_ICONS_JSON_URL}`);
  const urls = u.section.urls();
  expect(urls).toContain(CDN_ICONS_JSON_URL);
  expect(urls).toContain(`${SITE_ORIGIN}/api/icons-full.json`);
  expect(urls).toContain(`${SITE_ORIGIN}/api/registry.json`);

  const registry = buildRegistryPayload(icons);
  expect(registry.total).toBe(icons.length);
  expect(Array.isArray(registry.icons[0].variants)).toBe(true);

  const full = buildIconsFullPayload(icons);
  expect(Array.isArray(full)).toBe(true);
  expect(Array.isArray(full[0]?.aliases)).toBe(true);
  expect(full[0]?.variants.default?.startsWith("/icons/")).toBe(true);
  expect(buildCategoriesPayload(icons).categories.length).toBeGreaterThan(0);

  // Verify @thesvg/static dist/icons.json relative path rule & field list match what SKILL.md documents.
  const staticBuilder = readFileSync(join(ROOT, "packages/static/scripts/build.mjs"), "utf8");
  expect(staticBuilder).toContain('publicPath.replace(/^\\/icons\\//, "")');
  expect(staticBuilder).toContain(
    "manifest.push({ slug: icon.slug, title: icon.title, hex: icon.hex, categories: icon.categories, variants });",
  );
  expect(u.section.text).toContain("without a leading slash");
  expect(u.section.text).toContain("omits `aliases`");

  // Every key dropped by /api/icons-full.json must be documented in #finding-the-right-slug.
  const sourceKeys = new Set(icons.flatMap((icon) => Object.keys(icon)));
  const fullKeys = new Set(full.flatMap((icon) => Object.keys(icon)));
  const droppedKeys = [...sourceKeys].filter((k) => !fullKeys.has(k)).sort();
  const documentedCodes = new Set(u.section.codes());
  for (const dropped of droppedKeys) {
    expect(
      documentedCodes.has(dropped),
      `/api/icons-full.json omits "${dropped}" but SKILL.md#finding-the-right-slug does not document it`,
    ).toBe(true);
  }

  u.syncCodeBlock("", `GET ${SITE_ORIGIN}/api/categories.json`, 1);
});

unit("delivery-formats", { target: `${SKILL}#how-to-deliver-the-icon` }, (u) => {
  const github = getIcon("github");
  const reactPkg = readJson<{ name: string }>("packages/react/package.json");
  const cliPkg = readJson<{ name: string }>("packages/cli/package.json");
  const reactSnippet = generateSnippet("github", "GitHub", "react");
  const importMatch = /import \{ (\w+) \} from ['"]([^'"]+)['"]/.exec(reactSnippet);
  expect(importMatch).not.toBeNull();
  const [, componentName, pkgName] = importMatch!;
  expect(pkgName).toBe(reactPkg.name);

  const siteDefault = variantUrl(github, "default");
  const cdnDefault = variantCdnUrl(github, "default");
  assertIconUrlExists(siteDefault);
  assertIconUrlExists(cdnDefault);

  // Keyed partial table sync: updates the 4 pure-code rows while leaving the
  // prose row ("Raw SVG fetched by your agent code") untouched; syncMatch keeps its CDN URL synced.
  u.syncTable({
    keyColumn: "User context",
    column: "What to return",
    values: {
      "Markdown / README / docs": `\`![GitHub](${siteDefault})\``,
      "HTML / web project": `\`<img src="${siteDefault}" width="32" height="32" alt="GitHub" />\``,
      "React component (their project uses `@thesvg/react`)": `\`import { ${componentName} } from "${reactPkg.name}"; <${componentName} width={24} />\``,
      "CLI / shell user": `\`npx ${cliPkg.name} add github\``,
    },
  });
  u.syncMatch(/Fetch `https:\/\/[^\s`]+\/github\/[a-z-]+\.svg`/, `Fetch \`${cdnDefault}\``);
});

// Markdown remains the source of truth for curated cloud slugs;
// every code span in the curated list must resolve in icons.json and on disk (no prefix pre-filter that could hide typos).
unit("cloud-architecture-slugs", { target: `${SKILL}#cloud-architecture-diagrams` }, (u) => {
  const cloudSlugs = u.section
    .listItems()
    .flatMap((item) => [...item.matchAll(/`([^`]+)`/g)].map((m) => m[1]!));
  expect(cloudSlugs.length).toBeGreaterThanOrEqual(10);

  for (const slug of cloudSlugs) {
    assertIconUrlExists(variantUrl(getIcon(slug), "default"));
  }
});

unit("submit-url", { target: `${SKILL}#submitting-a-missing-brand` }, (u) => {
  u.syncCodeBlock("", `${SITE_ORIGIN}/submit`);
});

unit("related-installable-integrations", { target: `${SKILL}#related-installable-integrations` }, (u) => {
  const figmaManifest = readJson<{ id: string }>("extensions/figma/manifest.json");
  const vscodePkg = readJson<{ publisher: string; name: string }>("extensions/vscode/package.json");
  const raycastPkg = readJson<{ author: string; name: string }>("extensions/raycast/package.json");
  const mcpPkg = readJson<{ name: string }>("packages/mcp/package.json");

  u.syncMatch(
    /\*\*Figma plugin\*\*: `https:\/\/www\.figma\.com\/community\/plugin\/\d+`/,
    `**Figma plugin**: \`https://www.figma.com/community/plugin/${figmaManifest.id}\``,
  );
  u.syncMatch(
    /\*\*VS Code extension\*\*: `[^`]+`/,
    `**VS Code extension**: \`${vscodePkg.publisher}.${vscodePkg.name}\``,
  );
  u.syncMatch(
    /\*\*Raycast\*\*: `[^`]+`/,
    `**Raycast**: \`${raycastPkg.author}/${raycastPkg.name}\``,
  );
  u.syncMatch(
    /\*\*MCP server\*\*: `[^`]+`/,
    `**MCP server**: \`${mcpPkg.name}\``,
  );
});

unit("aws-diagram-components", { target: `${AWS_EXAMPLE}#what-claude-returns` }, (u) => {
  const slugs = u.section.table("theSVG slug");
  const components = u.section.table("Component");
  expect(slugs.length).toBeGreaterThan(0);
  expect(components.length).toBe(slugs.length);

  const iconCells: Record<string, string> = {};
  for (let i = 0; i < slugs.length; i++) {
    const slug = slugs[i]!;
    const icon = getIcon(slug);
    for (const tier of ["default", "16", "32", "64"] as const) {
      expect(icon.variants[tier], `${slug} missing variant "${tier}"`).toBeDefined();
      assertIconUrlExists(variantUrl(icon, tier));
    }
    iconCells[slug] = `<img src="${variantUrl(icon, "default")}" width="32" height="32" alt="${components[i]}" />`;
  }

  // Sync ONLY the derived "Icon" column by key "theSVG slug" on `pnpm skill:sync`,
  // leaving human-authored Component and Role columns untouched.
  u.syncTable({ keyColumn: "theSVG slug", column: "Icon", values: iconCells });
  u.syncCodeBlock("", `${SITE_ORIGIN}/icons/{slug}/default.svg`);
  u.syncMatch(
    /`https:\/\/[^\s`]+\/icons\/aws-aws-lambda\/64\.svg`/,
    `\`${variantUrl(getIcon("aws-aws-lambda"), "64")}\``,
  );
});
