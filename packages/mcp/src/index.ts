#!/usr/bin/env node
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import Fuse from "fuse.js";
import { createRequire } from "module";
import { fileURLToPath } from "url";
import path from "path";
import { DEFAULT_LOOK, MAX_QUERY_LENGTH } from "./ui.js";
import { flagHintLines } from "./flag-hint.js";
import { uiCategories, uiGet, uiLooks, uiSearch, uiUrl } from "./ui-tools.js";

// --- Constants ---

// Brand SVGs come from @thesvg/static and flags from @thesvg/flags: jsDelivr's gh route
// rejects releases once the repo passes its 50 MB limit, the npm route does not.
const CDN_BASE =
  "https://cdn.jsdelivr.net/npm/@thesvg/static@latest/dist/svg";

const FLAGS_CDN_BASE = "https://cdn.jsdelivr.net/npm/@thesvg/flags@latest/dist/svg";
const FLAG_FOLDER: Record<string, string> = { default: "4x3", square: "1x1", circle: "circle" };

const FETCH_TIMEOUT_MS = 10_000;

// --- Types ---

interface RawIcon {
  slug: string;
  title: string;
  aliases: string[];
  hex: string;
  categories: string[];
  variants: Record<string, string>;
  license: string;
  url?: string;
  dateAdded: string;
  collection: string;
  guidelines?: string;
  collectionMeta?: { colors?: string[]; colorNames?: string[] };
}

interface IconEntry {
  slug: string;
  name: string;
  variants: string[];
  /** Variant key to file path, e.g. wordmarkDark to /icons/x/wordmark-dark.svg. */
  variantPaths: Record<string, string>;
  categories: string[];
  hex: string;
  license: string;
  url?: string;
  aliases: string[];
  /** Flags only: palette as "hex:share" entries and color families. */
  colors?: string[];
  colorNames?: string[];
}

interface SearchResult {
  slug: string;
  name: string;
  variants: string[];
  categories: string[];
}

// --- Data loading ---

// icons.json is bundled at build time; no network dependency at startup.
// Tradeoff: the binary grows by ~2-3 MB but works offline and starts instantly.
// To refresh data, rebuild the package after pulling the latest icons.json.

let indexCache: IconEntry[] | null = null;
let fuseCache: Fuse<IconEntry> | null = null;

function loadIndex(): IconEntry[] {
  if (indexCache) return indexCache;

  // icons.json is copied into the same directory as index.js at build time.
  const __dirname = path.dirname(fileURLToPath(import.meta.url));
  const require = createRequire(import.meta.url);
  const iconsPath = path.join(__dirname, "icons.json");
  const raw = require(iconsPath) as RawIcon[];

  indexCache = raw.map((icon) => ({
    slug: icon.slug,
    name: icon.title,
    variants: Object.keys(icon.variants),
    variantPaths: icon.variants,
    categories: icon.categories ?? [],
    hex: icon.hex,
    license: icon.license,
    url: icon.url,
    aliases: icon.aliases ?? [],
    ...(icon.collectionMeta?.colors ? { colors: icon.collectionMeta.colors, colorNames: icon.collectionMeta.colorNames ?? [] } : {}),
  }));

  return indexCache;
}

function getFuse(): Fuse<IconEntry> {
  if (fuseCache) return fuseCache;

  const icons = loadIndex();
  fuseCache = new Fuse(icons, {
    keys: [
      { name: "slug", weight: 0.4 },
      { name: "name", weight: 0.4 },
      { name: "aliases", weight: 0.2 },
    ],
    threshold: 0.35,
    includeScore: true,
  });

  return fuseCache;
}

// --- Helpers ---

// The mapped path is the real file name; kebab-case is only a last-resort guess.
function buildCdnUrl(icon: IconEntry, variant: string): string {
  const mapped = icon.variantPaths[variant];
  const flag = mapped ? /^\/icons\/flag-([a-z0-9-]+)\/(default|square|circle)\.svg$/.exec(mapped) : null;
  if (flag) return `${FLAGS_CDN_BASE}/${FLAG_FOLDER[flag[2]]}/${flag[1]}.svg`;
  if (mapped && mapped.startsWith("/icons/")) return `${CDN_BASE}${mapped.slice("/icons".length)}`;
  const file = variant.replace(/([a-z])([A-Z])/g, "$1-$2").toLowerCase();
  return `${CDN_BASE}/${encodeURIComponent(icon.slug)}/${encodeURIComponent(file)}.svg`;
}

function findIcon(slug: string): IconEntry | undefined {
  return loadIndex().find((i) => i.slug === slug);
}

// --- Search ---

export { MAX_QUERY_LENGTH };

export function searchIcons(query: string, limit = 20): SearchResult[] {
  if (query.length > MAX_QUERY_LENGTH) {
    throw new RangeError(
      `Search query must be at most ${MAX_QUERY_LENGTH} characters.`
    );
  }
  query = query.trim().replace(/^#(?=[0-9a-f]{3,6}$)/i, "");
  const fuse = getFuse();
  const results = fuse.search(query, { limit });
  const ordered = results.map((r) => r.item);
  // Codes, numbers and emoji (DEU, 276, a flag emoji) are exact identifiers:
  // fuzzy scoring buries them, so exact alias and slug hits go first.
  const q = query.trim().toLowerCase();
  const COLOR_WORDS = ["red", "orange", "yellow", "green", "blue", "purple", "pink", "brown", "black", "white", "gray", "gold", "tricolor", "tricolour"];
  const exact = q && !COLOR_WORDS.includes(q) ? loadIndex().filter((i) => i.slug === q || i.aliases.some((a) => a.toLowerCase() === q)) : [];
  const merged = [...exact, ...ordered.filter((i) => !exact.includes(i))].slice(0, limit);
  return merged.map((item) => ({
    slug: item.slug,
    name: item.name,
    variants: item.variants,
    categories: item.categories,
  }));
}

// --- MCP Server ---

// Optional on every tool; "brand" keeps all existing calls identical.
const kindSchema = z
  .enum(["brand", "ui"])
  .optional()
  .default("brand")
  .describe("Icon kind: 'brand' (default) or 'ui' for UI icons.");

const lookSchema = z
  .string()
  .optional()
  .default(DEFAULT_LOOK)
  .describe(
    "UI icon look (kind 'ui' only): outline, glass, duotone, offset, fill, glass-outline, depth. Defaults to 'outline'."
  );

const server = new McpServer({
  name: "thesvg",
  version: "0.6.0",
});

// Tool: search_icons
server.tool(
  "search_icons",
  "Search for brand SVG icons from thesvg.org by name or slug. Returns matching icons with slug, name, variants, and categories. Use get_icon or get_icon_url to retrieve the actual SVG.",
  {
    query: z
      .string()
      .max(
        MAX_QUERY_LENGTH,
        `Search query must be at most ${MAX_QUERY_LENGTH} characters.`
      )
      .describe(
        `Brand name or partial slug to search for (max ${MAX_QUERY_LENGTH} characters)`
      ),
    limit: z
      .number()
      .int()
      .min(1)
      .max(100)
      .optional()
      .default(20)
      .describe("Maximum number of results (1-100, default 20)"),
    kind: kindSchema,
  },
  async ({ query, limit, kind }) => {
    if (kind === "ui") return uiSearch(query, limit);
    try {
      const results = searchIcons(query, limit);

      if (results.length === 0) {
        return {
          content: [
            {
              type: "text",
              text: `No icons found matching "${query}".`,
            },
          ],
        };
      }

      const lines = [
        `Found ${results.length} icon${results.length === 1 ? "" : "s"} for "${query}":`,
        "",
        ...results.map(
          (icon) =>
            `- **${icon.name}** (slug: \`${icon.slug}\`)` +
            (icon.variants.length > 0
              ? ` | variants: ${icon.variants.join(", ")}`
              : "") +
            (icon.categories.length > 0
              ? ` | categories: ${icon.categories.join(", ")}`
              : "")
        ),
      ];

      return {
        content: [{ type: "text", text: [...lines, ...flagHintLines(results.map((r) => r.slug))].join("\n") }],
      };
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      return {
        content: [{ type: "text", text: `Error searching icons: ${message}` }],
        isError: true,
      };
    }
  }
);

// Tool: get_icon
server.tool(
  "get_icon",
  "Fetch the raw SVG content for a specific brand icon from the jsDelivr CDN. Returns SVG markup, metadata, and the CDN URL.",
  {
    slug: z
      .string()
      .describe(
        "Icon slug identifier (e.g. 'github', 'stripe', 'openai'). Use search_icons to find slugs."
      ),
    variant: z
      .string()
      .optional()
      .default("default")
      .describe(
        "Icon variant to fetch: 'default', 'mono', 'light', 'dark', 'wordmark', 'color'. Defaults to 'default'. Use list_variants to see what a specific icon supports."
      ),
    kind: kindSchema,
    look: lookSchema,
  },
  async ({ slug, variant, kind, look }) => {
    if (kind === "ui") return uiGet(slug, look);
    try {
      const icon = findIcon(slug);
      if (!icon) {
        return {
          content: [
            {
              type: "text",
              text: `Icon not found: "${slug}". Use search_icons to find the correct slug.`,
            },
          ],
          isError: true,
        };
      }

      const resolvedVariant = variant ?? "default";
      const cdnUrl = buildCdnUrl(icon, resolvedVariant);

      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
      let res: Response;
      try {
        res = await fetch(cdnUrl, { signal: controller.signal });
      } finally {
        clearTimeout(timer);
      }
      if (!res.ok) {
        return {
          content: [
            {
              type: "text",
              text: `Could not fetch SVG for "${slug}" variant "${resolvedVariant}" (${res.status}). Available variants: ${icon.variants.join(", ")}.`,
            },
          ],
          isError: true,
        };
      }

      const svg = await res.text();

      const lines = [
        `# ${icon.name}`,
        "",
        `**Slug**: \`${icon.slug}\``,
        `**Variant**: ${resolvedVariant}`,
        `**CDN URL**: ${cdnUrl}`,
        icon.categories.length > 0
          ? `**Categories**: ${icon.categories.join(", ")}`
          : null,
        `**Brand color**: #${icon.hex}`,
        icon.colors ? `**Palette**: ${icon.colors.map((c) => c.replace(":", " (") + "%)").join(", ")}` : null,
        icon.colorNames && icon.colorNames.length > 0 ? `**Color families**: ${icon.colorNames.join(", ")}` : null,
        `**Available variants**: ${icon.variants.join(", ")}`,
        icon.url ? `**Website**: ${icon.url}` : null,
        "",
        "```svg",
        svg,
        "```",
      ].filter((line): line is string => line !== null);

      return {
        content: [{ type: "text", text: [...lines, ...flagHintLines([slug])].join("\n") }],
      };
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      return {
        content: [{ type: "text", text: `Error fetching icon: ${message}` }],
        isError: true,
      };
    }
  }
);

// Tool: list_variants
server.tool(
  "list_variants",
  "List all available variants for a specific brand icon. Variants may include: default, mono, light, dark, wordmark, wordmarkLight, wordmarkDark, lockup, lockupDark, color.",
  {
    slug: z
      .string()
      .describe(
        "Icon slug identifier (e.g. 'github', 'openai'). Use search_icons to find slugs."
      ),
    kind: kindSchema,
  },
  async ({ slug, kind }) => {
    if (kind === "ui") return uiLooks(slug);
    try {
      const icon = findIcon(slug);
      if (!icon) {
        return {
          content: [
            {
              type: "text",
              text: `Icon not found: "${slug}". Use search_icons to find the correct slug.`,
            },
          ],
          isError: true,
        };
      }

      const lines = [
        `**${icon.name}** (\`${icon.slug}\`) has ${icon.variants.length} variant${icon.variants.length === 1 ? "" : "s"}:`,
        "",
        ...icon.variants.map(
          (v) => `- \`${v}\` -- ${buildCdnUrl(icon, v)}`
        ),
      ];

      return {
        content: [{ type: "text", text: lines.join("\n") }],
      };
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      return {
        content: [
          { type: "text", text: `Error listing variants: ${message}` },
        ],
        isError: true,
      };
    }
  }
);

// Tool: get_icon_url
server.tool(
  "get_icon_url",
  "Get a jsDelivr CDN URL for a brand icon without fetching the SVG content. Use this to embed icons in HTML, Markdown, Notion, Webflow, or any img tag. Cheaper than get_icon when you only need the URL.",
  {
    slug: z
      .string()
      .describe(
        "Icon slug identifier (e.g. 'github', 'stripe', 'openai'). Use search_icons to find slugs."
      ),
    variant: z
      .string()
      .optional()
      .default("default")
      .describe(
        "Icon variant: 'default', 'mono', 'light', 'dark', 'wordmark', 'color'. Defaults to 'default'."
      ),
    kind: kindSchema,
    look: lookSchema,
  },
  async ({ slug, variant, kind, look }) => {
    if (kind === "ui") return uiUrl(slug, look);
    try {
      const icon = findIcon(slug);
      if (!icon) {
        return {
          content: [
            {
              type: "text",
              text: `Icon not found: "${slug}". Use search_icons to find the correct slug.`,
            },
          ],
          isError: true,
        };
      }

      const resolvedVariant = variant ?? "default";
      if (!icon.variants.includes(resolvedVariant)) {
        return {
          content: [
            {
              type: "text",
              text: `Variant "${resolvedVariant}" not available for "${slug}". Available variants: ${icon.variants.join(", ")}.`,
            },
          ],
          isError: true,
        };
      }

      const url = buildCdnUrl(icon, resolvedVariant);
      const name = icon.name;

      return {
        content: [
          {
            type: "text",
            text: [
              `**CDN URL** for \`${slug}\` (variant: ${resolvedVariant}):`,
              "",
              url,
              "",
              "Example usage:",
              "```html",
              `<img src="${url}" alt="${name}" width="32" height="32" />`,
              "```",
              "",
              "```markdown",
              `![${name}](${url})`,
              "```",
              ...flagHintLines([slug]),
            ].join("\n"),
          },
        ],
      };
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      return {
        content: [
          { type: "text", text: `Error building icon URL: ${message}` },
        ],
        isError: true,
      };
    }
  }
);

// Tool: list_categories
server.tool(
  "list_categories",
  "List all icon categories available in thesvg.org library with icon counts. Use this to discover what categories exist in the library and to inform follow-up search_icons queries.",
  { kind: kindSchema },
  async ({ kind }) => {
    if (kind === "ui") return uiCategories();
    try {
      const icons = loadIndex();
      const counts = new Map<string, number>();
      for (const icon of icons) {
        for (const cat of icon.categories) {
          counts.set(cat, (counts.get(cat) ?? 0) + 1);
        }
      }

      // ⚡ Bolt: Use Array.from with mapping function instead of Array.from(counts.entries()).map()
      const sorted = Array.from(counts, ([name, count]) => ({ name, count }))
        .sort((a, b) => b.count - a.count);

      if (sorted.length === 0) {
        return {
          content: [{ type: "text", text: "No categories found." }],
        };
      }

      const lines = [
        `${sorted.length} categories across ${icons.length} icons:`,
        "",
        ...sorted.map(
          (cat) =>
            `- **${cat.name}** - ${cat.count} icon${cat.count === 1 ? "" : "s"}`
        ),
      ];

      return {
        content: [{ type: "text", text: lines.join("\n") }],
      };
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      return {
        content: [
          { type: "text", text: `Error listing categories: ${message}` },
        ],
        isError: true,
      };
    }
  }
);

// --- Start ---

const transport = new StdioServerTransport();
await server.connect(transport);
