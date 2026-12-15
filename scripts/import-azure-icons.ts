/**
 * Import Azure Service Icons into thesvg icons.json.
 *
 * Reads from the official Azure icon package directory and:
 *   1. Parses service icons from 29 category folders
 *   2. Generates slugs (azure-{name}) and maps categories
 *   3. Copies SVGs to public/icons/{slug}/
 *   4. Merges into icons.json with collection: "azure"
 *
 * Usage: npx tsx scripts/import-azure-icons.ts [path-to-azure-icons]
 *
 * Default path: ~/Desktop/azure/Azure_Public_Service_Icons/Icons/
 */

import * as fs from "fs";
import * as os from "os";
import * as path from "path";

// ── Types ──────────────────────────────────────────────────────────────

interface IconEntry {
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
  collectionVersion: string;
  collectionMeta?: {
    type?: string;
    parent?: string;
  };
}

// ── Config ─────────────────────────────────────────────────────────────

const ROOT = path.resolve(__dirname, "..");
const ICONS_JSON = path.join(ROOT, "src/data/icons.json");
const PUBLIC_ICONS = path.join(ROOT, "public/icons");
const TODAY = new Date().toISOString().slice(0, 10);
const COLLECTION_VERSION = "2026-Q1";

const AZURE_PATH = process.argv[2]
  ? path.resolve(process.argv[2])
  : path.join(os.homedir(), "Desktop/azure/Azure_Public_Service_Icons/Icons");

// Azure category hex colors (Azure brand colors per category)
const CATEGORY_COLORS: Record<string, string> = {
  "ai + machine learning": "0078D4",
  "analytics": "0078D4",
  "app services": "0078D4",
  "azure ecosystem": "0078D4",
  "azure stack": "0078D4",
  "blockchain": "0078D4",
  "compute": "F25022",
  "containers": "F25022",
  "databases": "0078D4",
  "devops": "7FBA00",
  "general": "0078D4",
  "hybrid + multicloud": "0078D4",
  "identity": "FFB900",
  "integration": "7FBA00",
  "intune": "0078D4",
  "iot": "00A4EF",
  "management + governance": "7FBA00",
  "menu": "0078D4",
  "migrate": "0078D4",
  "migration": "0078D4",
  "mixed reality": "0078D4",
  "mobile": "0078D4",
  "monitor": "00A4EF",
  "networking": "0078D4",
  "new icons": "0078D4",
  "other": "0078D4",
  "security": "DD344C",
  "storage": "0078D4",
  "web": "0078D4",
};

// Friendly category names
const CATEGORY_MAP: Record<string, string> = {
  "ai + machine learning": "AI",
  "analytics": "Analytics",
  "app services": "App Services",
  "azure ecosystem": "Azure Ecosystem",
  "azure stack": "Azure Stack",
  "blockchain": "Blockchain",
  "compute": "Compute",
  "containers": "Containers",
  "databases": "Database",
  "devops": "DevOps",
  "general": "General",
  "hybrid + multicloud": "Hybrid Cloud",
  "identity": "Identity",
  "integration": "Integration",
  "intune": "Intune",
  "iot": "IoT",
  "management + governance": "Management",
  "menu": "General",
  "migrate": "Migration",
  "migration": "Migration",
  "mixed reality": "Mixed Reality",
  "mobile": "Mobile",
  "monitor": "Monitoring",
  "networking": "Networking",
  "new icons": "General",
  "other": "General",
  "security": "Security",
  "storage": "Storage",
  "web": "Web",
};

// ── Helpers ─────────────────────────────────────────────────────────────

function ensureDir(dirPath: string): void {
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
  }
}

function slugify(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function copyFile(src: string, dest: string): void {
  fs.copyFileSync(src, dest);
}

function extractServiceName(filename: string): string {
  // 00028-icon-service-Batch-AI.svg -> Batch AI
  // 00056-icon-service-CDN-Profiles.svg -> CDN Profiles
  const match = filename.match(/^\d+\s*-icon-service-(.+?)\.svg$/i);
  if (!match) return filename.replace(/\.svg$/i, "");
  // Replace hyphens with spaces to get the friendly title
  return match[1].replace(/-/g, " ");
}

// ── Import Function ──────────────────────────────────────────────────────

function importServiceIcons(azurePath: string): IconEntry[] {
  const iconMap = new Map<string, IconEntry>();

  const categoryDirs = fs
    .readdirSync(azurePath)
    .filter((entry) => fs.statSync(path.join(azurePath, entry)).isDirectory());

  for (const catDir of categoryDirs) {
    const rawCategory = catDir.toLowerCase();
    const category = CATEGORY_MAP[rawCategory] ?? rawCategory;
    const hex = CATEGORY_COLORS[rawCategory] ?? "0078D4";

    const catPath = path.join(azurePath, catDir);
    const svgFiles = fs
      .readdirSync(catPath)
      .filter((f) => f.toLowerCase().endsWith(".svg"));

    for (const svgFile of svgFiles) {
      const serviceName = extractServiceName(svgFile);
      const slug = `azure-${slugify(serviceName)}`;

      // If slug already exists (same service in multiple categories), merge categories
      const existing = iconMap.get(slug);
      if (existing) {
        if (!existing.categories.includes(category)) {
          existing.categories.push(category);
        }
        continue;
      }

      const iconDir = path.join(PUBLIC_ICONS, slug);
      ensureDir(iconDir);

      copyFile(path.join(catPath, svgFile), path.join(iconDir, "default.svg"));

      const variants: Record<string, string> = {
        default: `/icons/${slug}/default.svg`,
      };

      iconMap.set(slug, {
        slug,
        title: serviceName,
        aliases: [],
        hex,
        categories: [category],
        variants,
        license: "MIT",
        url: "https://azure.microsoft.com/en-us/products/",
        dateAdded: TODAY,
        collection: "azure",
        collectionVersion: COLLECTION_VERSION,
        collectionMeta: { type: "service" },
      });
    }
  }

  return [...iconMap.values()];
}

// ── Main ────────────────────────────────────────────────────────────────

function main() {
  if (!fs.existsSync(AZURE_PATH)) {
    console.error(`Azure icons directory not found: ${AZURE_PATH}`);
    console.error("Usage: npx tsx scripts/import-azure-icons.ts [path-to-azure-icons]");
    process.exit(1);
  }

  console.log(`Azure icons source: ${AZURE_PATH}`);
  console.log(`Collection version: ${COLLECTION_VERSION}`);

  // Import service icons
  console.log("\nImporting service icons...");
  const serviceIcons = importServiceIcons(AZURE_PATH);
  console.log(`  ${serviceIcons.length} service icons`);

  const allAzureIcons = [...serviceIcons];
  console.log(`\nTotal Azure icons: ${allAzureIcons.length}`);

  // Check for slug collisions (already handled via merge, but report any remaining)
  const slugSet = new Set<string>();
  let collisions = 0;
  for (const icon of allAzureIcons) {
    if (slugSet.has(icon.slug)) {
      console.log(`  COLLISION: ${icon.slug} (${icon.title})`);
      collisions++;
    }
    slugSet.add(icon.slug);
  }
  if (collisions > 0) {
    console.log(`  ${collisions} slug collisions found!`);
  }

  // Load existing icons.json and merge
  console.log("\nLoading existing icons.json...");
  const existing: IconEntry[] = JSON.parse(fs.readFileSync(ICONS_JSON, "utf-8"));
  const nonAzure = existing.filter((i) => i.collection !== "azure");
  console.log(`  Existing non-Azure icons: ${nonAzure.length}`);
  console.log(`  Removing old Azure icons: ${existing.length - nonAzure.length}`);

  // Merge and sort
  const merged = [...nonAzure, ...allAzureIcons];
  merged.sort((a, b) => a.slug.localeCompare(b.slug));

  console.log(`  Final total: ${merged.length} icons`);

  fs.writeFileSync(ICONS_JSON, JSON.stringify(merged, null, 2) + "\n");
  console.log("\nWrote updated icons.json");

  // Summary
  console.log("\n── Summary ──");
  console.log(`  Brand icons:      ${nonAzure.length}`);
  console.log(`  Azure service:    ${serviceIcons.length}`);
  console.log(`  Azure total:      ${allAzureIcons.length}`);
  console.log(`  Grand total:      ${merged.length}`);
  console.log(`  Version:          ${COLLECTION_VERSION}`);
}

main();
