import { getAllIcons, getIconBySlug } from "@/lib/icons";
import type { IconEntry } from "@/lib/icons";
import { currentOnly, preferCurrentSlug } from "@/lib/family-current";

/**
 * Brand families group icons by owner (Amazon, Google, ...). A family is a
 * parent brand icon plus every icon whose `family` field points at it.
 * Families are orthogonal to categories: a category says what a product
 * does, a family says who it belongs to.
 */

/** A parent needs at least this many members to get a family page. */
export const FAMILY_MIN_MEMBERS = 4;

export interface FamilySummary {
  slug: string;
  title: string;
  /** Members including the parent icon itself. */
  count: number;
  logo: string;
}

let index: Map<string, IconEntry[]> | null = null;

function getIndex(): Map<string, IconEntry[]> {
  if (index) return index;
  const map = new Map<string, IconEntry[]>();
  for (const icon of getAllIcons()) {
    if (!icon.family) continue;
    const list = map.get(icon.family) ?? [];
    list.push(icon);
    map.set(icon.family, list);
  }
  for (const list of map.values()) {
    list.sort((a, b) => a.title.localeCompare(b.title));
  }
  index = map;
  return map;
}

/** Child icons of a family (the parent itself is not included). */
export function getFamilyChildren(parentSlug: string): IconEntry[] {
  return currentOnly(getIndex().get(parentSlug) ?? []);
}

/** Parent icon first, then members alphabetically. */
export function getFamilyMembers(parentSlug: string): IconEntry[] {
  const parent = getIconBySlug(parentSlug);
  const children = getFamilyChildren(parentSlug);
  return parent ? [parent, ...children] : children;
}

export function getFamilySlugs(): string[] {
  return getFamilySummaries().map((f) => f.slug);
}

export function getFamilySummaries(): FamilySummary[] {
  const out: FamilySummary[] = [];
  for (const [slug, all] of getIndex()) {
    const parent = getIconBySlug(slug);
    if (!parent) continue;
    const children = currentOnly(all);
    if (children.length + 1 < FAMILY_MIN_MEMBERS) continue;
    out.push({
      slug,
      title: parent.title,
      count: children.length + 1,
      logo: parent.variants.default,
    });
  }
  return out.sort((a, b) => b.count - a.count || a.title.localeCompare(b.title));
}

/**
 * The family an icon belongs to, as the parent slug, or null when it has
 * none (or its family is too small to have a page). An icon that heads its
 * own family (GitHub, inside Microsoft) resolves to that one.
 */
export function getFamilySlugFor(icon: IconEntry): string | null {
  const hasPage = (slug: string) =>
    getFamilyChildren(slug).length + 1 >= FAMILY_MIN_MEMBERS && !!getIconBySlug(slug);
  if (hasPage(icon.slug)) return icon.slug;
  return icon.family && hasPage(icon.family) ? icon.family : null;
}

/** How many siblings the icon page needs; the full list lives on the family page. */
const SIBLINGS_SHOWN = 6;

/**
 * Siblings for the "More from <family>" strip: same primary category
 * first, then the rest, never the icon itself. Keeps the page payload to a
 * handful of icons even for a 100+ member family.
 */
export function pickFamilySiblings(
  members: IconEntry[],
  icon: IconEntry,
): IconEntry[] {
  const primary = icon.categories[0];
  const same: IconEntry[] = [];
  const rest: IconEntry[] = [];

  // ⚡ Bolt: Single-pass for loop avoiding redundant array allocations (.filter().filter())
  for (const m of members) {
    if (m.slug === icon.slug) continue;
    if (m.categories[0] === primary) {
      same.push(m);
    } else {
      rest.push(m);
    }
  }

  const out: IconEntry[] = [];
  for (const m of same) {
    if (out.length >= SIBLINGS_SHOWN) return out;
    out.push(m);
  }
  for (const m of rest) {
    if (out.length >= SIBLINGS_SHOWN) return out;
    out.push(m);
  }

  return out;
}

export interface FamilySectionRule {
  title: string;
  /** Matched against the icon slug. First matching rule wins. */
  match: RegExp;
}

/**
 * Product-area groups for large families, where category names are too
 * generic to group by (most Google icons are simply "Google"). Families
 * without an entry fall back to category sections. Anything unmatched
 * lands in a final catch-all, so a new icon never disappears.
 */
export const FAMILY_SECTION_RULES: Record<string, FamilySectionRule[]> = {
  microsoft: [
    { title: "Dynamics 365", match: /dynamics/ },
    { title: "Fabric and data", match: /fabric|power-bi|sql|synapse|purview/ },
    { title: "Azure and cloud", match: /azure|entra|defender|intune|cloud/ },
    { title: "Microsoft 365", match: /365|office|excel|word|powerpoint|outlook|teams|onedrive|sharepoint|onenote|access|clipchamp|designer|editor|loop|planner|forms|visio|project/ },
    { title: "Developers", match: /github|visual-studio|vscode|dotnet|typescript|powershell|nuget|playwright|copilot/ },
  ],
  google: [
    {
      title: "Workspace",
      match: /gmail|drive|docs|sheets|slides|forms|calendar|meet|chat|keep|sites|tasks|contacts|jamboard|classroom|workspace|vids/,
    },
    {
      title: "AI",
      match: /gemini|bard|notebooklm|veo|imagen|nano|antigravity|gemma|ai-studio|deepmind|genkit|jules|duet|labs/,
    },
    {
      title: "Cloud and developers",
      match: /cloud|gcp|firebase|firestore|bigquery|looker|vertex|colab|kaggle|flutter|dart|^go$|angular|tensorflow|apps-script|dialogflow|apigee|chrome-web-store|android-studio|pagespeed|lighthouse|material|polymer|bazel/,
    },
    {
      title: "Ads and analytics",
      match: /ads|adsense|admob|analytics|tag-manager|search-console|optimize|data-studio|merchant|my-business|campaign/,
    },
    {
      title: "Android and devices",
      match: /android|pixel|nest|fitbit|wear|chromecast|chrome-os|assistant|home|stadia|auto|tv/,
    },
    {
      title: "Apps and services",
      match: /maps|earth|photos|youtube|play|translate|lens|podcasts|music|news|arts|books|pay|wallet|chrome|search|voice|duo|trends|scholar|blogger|waze|fi$|google$/,
    },
  ],
};

/** Families at least this large use curated groups when rules exist. */
export const FAMILY_GROUPING_MIN = 30;

/**
 * Flagship products shown as large tiles at the top of a family page.
 * Slugs that do not exist are skipped, so the list can name products
 * before their icons land.
 */
export const FAMILY_FEATURED: Record<string, string[]> = {
  microsoft: ["github", "microsoft-azure", "linkedin", "microsoft-copilot"],
  meta: ["instagram", "whatsapp", "facebook", "threads"],
  apple: ["ios", "macos", "apple-music", "icloud"],
  adobe: ["photoshop", "illustrator", "adobe-creative-cloud", "acrobat-reader"],
  salesforce: ["slack", "tableau", "mulesoft", "heroku"],
  alibaba: ["alibaba-cloud", "aliexpress", "taobao", "qwen"],
  bytedance: ["tiktok", "capcut", "doubao", "trae"],
  tencent: ["wechat", "qq", "riot-games", "supercell"],
  disney: ["disney-plus", "hulu", "espn", "marvel-studios"],
  ibm: ["red-hat", "terraform", "ansible", "hashicorp"],
  atlassian: ["jira", "confluence", "trello", "bitbucket"],
  oracle: ["java", "mysql", "virtualbox"],
  sony: ["playstation", "crunchyroll"],
  xai: ["x", "grok", "twitter"],
  anthropic: ["claude", "claude-code"],
  proton: ["proton-mail", "proton-vpn", "proton-drive", "proton-pass"],
  automattic: ["wordpress", "woocommerce", "tumblr", "gravatar"],
  canonical: ["ubuntu", "snapcraft", "canonical-multipass", "canonical-juju"],
  kde: ["kde-plasma", "kde-neon", "krita", "kdenlive"],
  mozilla: ["firefox", "thunderbird", "mdn-web-docs", "pocket"],
  github: ["github-copilot", "github-actions", "npm", "githubcodespaces"],
  vercel: ["nextdotjs", "turborepo", "v0", "nuxt"],
  jetbrains: ["intellij-idea", "pycharm", "webstorm", "rider"],
  elastic: ["elasticsearch", "kibana", "logstash", "beats"],
  cisco: ["webex", "splunk"],
  amazon: ["amazon-prime", "amazon-music", "amazon-kindle", "aws"],
  google: ["gmail", "google-drive", "youtube", "google-maps", "gemini", "chrome"],
};

export interface FamilyTheme {
  /** Short editorial line under the family name. */
  tagline: string;
  /** Two brand colors that tint the page. */
  accents: [string, string];
}

/**
 * Per-family identity. The page tints itself from `accents`, and the
 * tagline is the headline. Families without an entry fall back to the
 * parent icon's own hex and a generic line.
 */
export const FAMILY_THEME: Record<string, FamilyTheme> = {
  amazon: { tagline: "From the cart to the cloud", accents: ["#FF9900", "#146EB4"] },
  google: { tagline: "Every Google product, one set", accents: ["#4285F4", "#EA4335"] },
  microsoft: { tagline: "Windows to Azure to GitHub", accents: ["#0078D4", "#F25022"] },
  meta: { tagline: "Feeds, chats and headsets", accents: ["#0866FF", "#E1306C"] },
  apple: { tagline: "Hardware, software and services", accents: ["#0A84FF", "#A2AAAD"] },
  adobe: { tagline: "The creative suite, end to end", accents: ["#FA0F00", "#FF61F6"] },
  salesforce: { tagline: "Customer 360 and its acquisitions", accents: ["#00A1E0", "#032D60"] },
  alibaba: { tagline: "Commerce, cloud and AI at scale", accents: ["#FF6A00", "#1677FF"] },
  bytedance: { tagline: "Short video and the tools behind it", accents: ["#FE2C55", "#25F4EE"] },
  tencent: { tagline: "Chat, games and cloud", accents: ["#07C160", "#12B7F5"] },
  disney: { tagline: "Streaming, sports and studios", accents: ["#113CCF", "#8A6CFF"] },
  ibm: { tagline: "Enterprise, open source and HashiCorp", accents: ["#0F62FE", "#8A3FFC"] },
  atlassian: { tagline: "How teams plan, build and ship", accents: ["#0052CC", "#2684FF"] },
  oracle: { tagline: "Databases, Java and cloud", accents: ["#F80000", "#5B5B5B"] },
  sony: { tagline: "Play, watch and listen", accents: ["#0070D1", "#6E6E73"] },
  xai: { tagline: "X, Grok and the xAI stack", accents: ["#6E6E73", "#1D9BF0"] },
  proton: { tagline: "Private mail, VPN and storage", accents: ["#6D4AFF", "#1C1340"] },
  automattic: { tagline: "Publishing, commerce and more", accents: ["#3858E9", "#873EFF"] },
  canonical: { tagline: "Ubuntu and the tools around it", accents: ["#E95420", "#772953"] },
  kde: { tagline: "A desktop and the apps for it", accents: ["#1D99F3", "#31363B"] },
  mozilla: { tagline: "Browser, mail and web docs", accents: ["#FF7139", "#9059FF"] },
  github: { tagline: "Code, CI and packages", accents: ["#8250DF", "#2DA44E"] },
  anthropic: { tagline: "Claude and the tools around it", accents: ["#D97757", "#6E6E73"] },
  vercel: { tagline: "Frameworks, tooling and the platform", accents: ["#7928CA", "#0070F3"] },
  jetbrains: { tagline: "An IDE for every language", accents: ["#FE315D", "#7866FF"] },
  elastic: { tagline: "Search, observability and security", accents: ["#00BFB3", "#FEC514"] },
  cisco: { tagline: "Networking, collaboration and security", accents: ["#049FD9", "#6E6E73"] },
};

/** Icon shown in the "architecture icons" button for a family. */
export const FAMILY_COLLECTION_ICON: Record<string, string> = {
  amazon: "aws-amazon-ec2",
  google: "google-cloud",
  microsoft: "microsoft-azure",
};

export interface OtherFamily {
  slug: string;
  title: string;
  count: number;
  logos: string[];
  accents: [string, string];
}

/** Other families for the "More families" row, largest first. */
export function getOtherFamilies(currentSlug: string, limit = 6): OtherFamily[] {
  return getFamilySummaries()
    .filter((f) => f.slug !== currentSlug)
    .slice(0, limit)
    .map((f) => {
      const members = getFamilyMembers(f.slug);
      const featured = getFamilyFeatured(f.slug);
      // ⚡ Bolt: Convert `featured` array to a Set for O(1) lookups to avoid O(N*M) filtering overhead.
      const featuredSet = new Set(featured);
      const logos = [...featured, ...members.filter((m) => !featuredSet.has(m))]
        .slice(0, 4)
        .map((m) => m.variants.default);
      return {
        slug: f.slug,
        title: f.title,
        count: f.count,
        logos,
        accents: FAMILY_THEME[f.slug]?.accents ?? ["#f97316", "#a1a1aa"],
      };
    });
}

/** Flagship icons for a family, upgraded to refreshed marks where they exist. */
export function getFamilyFeatured(parentSlug: string): IconEntry[] {
  const members = getFamilyMembers(parentSlug);
  const has = (s: string) => members.some((m) => m.slug === s);
  const out: IconEntry[] = [];
  for (const slug of FAMILY_FEATURED[parentSlug] ?? []) {
    const current = preferCurrentSlug(slug, has);
    const icon = members.find((m) => m.slug === current);
    if (icon && !out.includes(icon)) out.push(icon);
  }
  return out;
}
