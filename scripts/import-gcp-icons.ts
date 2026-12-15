/**
 * Import GCP (Google Cloud Platform) Icons into thesvg icons.json.
 *
 * Reads from a flat directory of GCP SVG files and:
 *   1. Parses filenames to derive slugs and titles
 *   2. Auto-categorizes icons by keyword matching
 *   3. Copies SVGs to public/icons/{slug}/
 *   4. Merges into icons.json with collection: "gcp"
 *
 * Usage: npx tsx scripts/import-gcp-icons.ts [path-to-gcp-icons]
 *
 * Default path: ~/Desktop/azure/google/gcp-icons/
 */

import * as fs from "fs";
import * as path from "path";
import * as os from "os";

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

const GCP_PATH = process.argv[2]
  ? path.resolve(process.argv[2])
  : path.join(os.homedir(), "Desktop/azure/google/gcp-icons");

const COLLECTION_VERSION = "2026-Q1";

// Auto-categorization rules based on service name keywords
const CATEGORY_RULES: Array<{ keywords: string[]; category: string }> = [
  {
    keywords: [
      "compute-engine", "cloud-run", "app-engine", "cloud-functions",
      "gke", "kubernetes", "bare-metal", "batch", "cloud-gpu",
      "cloud-tpu", "vmware",
    ],
    category: "Compute",
  },
  {
    keywords: ["cloud-storage", "filestore", "persistent-disk", "local-ssd", "transfer"],
    category: "Storage",
  },
  {
    keywords: [
      "bigquery", "dataflow", "dataproc", "dataplex", "dataprep",
      "data-fusion", "data-catalog", "datalab", "datastream", "datashare",
      "data-studio", "looker", "analytics-hub",
    ],
    category: "Analytics",
  },
  {
    keywords: [
      "cloud-sql", "spanner", "firestore", "bigtable", "memorystore",
      "datastore", "database-migration",
    ],
    category: "Database",
  },
  {
    keywords: [
      "vpc", "cloud-cdn", "cloud-dns", "cloud-vpn", "cloud-nat",
      "load-balancing", "cloud-router", "cloud-routes", "interconnect",
      "network", "traffic-director", "cloud-armor", "cloud-external-ip",
      "cloud-firewall",
    ],
    category: "Networking",
  },
  {
    keywords: [
      "automl", "vision", "speech", "dialogflow", "vertexai",
      "natural-language", "translation", "video-intelligence", "document-ai",
      "recommendations-ai", "tensorflow", "ai-hub", "ai-platform",
      "contact-center-ai", "healthcare-nlp", "media-translation",
    ],
    category: "AI",
  },
  {
    keywords: [
      "iam", "identity", "beyondcorp", "binary-authorization", "certificate",
      "cloud-hsm", "cloud-ids", "cloud-ekm", "key-management", "key-access",
      "phishing-protection", "secret-manager", "security-command-center",
      "security-health", "security-key", "web-risk", "web-security-scanner",
      "risk-manager", "policy-analyzer", "data-loss-prevention",
      "assured-workloads",
    ],
    category: "Security",
  },
  {
    keywords: ["iot"],
    category: "IoT",
  },
  {
    keywords: [
      "cloud-build", "cloud-deploy", "cloud-code", "cloud-shell",
      "cloud-scheduler", "artifact-registry", "container-registry",
      "source-code", "debugger", "error-reporting", "cloud-test-lab",
      "cloud-tasks",
    ],
    category: "DevOps",
  },
  {
    keywords: [
      "cloud-monitoring", "cloud-logging", "cloud-ops", "trace",
      "profiler", "stackdriver", "performance-dashboard",
    ],
    category: "Monitoring",
  },
  {
    keywords: [
      "pubsub", "eventarc", "workflows", "cloud-composer", "cloud-endpoints",
      "api", "apigee", "connectors",
    ],
    category: "Integration",
  },
  {
    keywords: ["anthos", "migrate"],
    category: "Hybrid Cloud",
  },
  {
    keywords: ["google-maps", "fleet-engine", "google-play"],
    category: "Platform",
  },
];

// Google brand colors per category
const CATEGORY_COLORS: Record<string, string> = {
  "Compute": "4285F4",
  "Storage": "4285F4",
  "Analytics": "4285F4",
  "Database": "4285F4",
  "Networking": "4285F4",
  "AI": "4285F4",
  "Security": "EA4335",
  "IoT": "34A853",
  "DevOps": "FBBC04",
  "Monitoring": "34A853",
  "Integration": "4285F4",
  "Hybrid Cloud": "4285F4",
  "Platform": "34A853",
  "General": "4285F4",
};

// Well-known aliases for common GCP services
const KNOWN_ALIASES: Record<string, string[]> = {
  "gcp-google-kubernetes-engine": ["GKE"],
  "gcp-cloud-storage": ["GCS"],
  "gcp-bigquery": ["BQ"],
  "gcp-compute-engine": ["GCE"],
  "gcp-cloud-functions": ["GCF"],
  "gcp-cloud-run": ["Cloud Run"],
  "gcp-app-engine": ["GAE"],
  "gcp-cloud-sql": ["Cloud SQL"],
  "gcp-cloud-spanner": ["Spanner"],
  "gcp-cloud-bigtable": ["Bigtable"],
  "gcp-vertexai": ["Vertex AI"],
  "gcp-cloud-pub-sub": ["Pub/Sub", "PubSub"],
  "gcp-artifact-registry": ["AR"],
  "gcp-secret-manager": ["Secret Manager"],
  "gcp-cloud-build": ["Cloud Build"],
  "gcp-cloud-deploy": ["Cloud Deploy"],
};

// Skip these - they already exist in the "brands" collection
const SKIP_SLUGS = new Set([
  "gcp-google-analytics", "gcp-google-apps-script", "gcp-google-calendar",
  "gcp-google-cloud", "gcp-google-drive", "gcp-google-maps",
  "gcp-google-meet", "gcp-google-play", "gcp-google-sheets",
  "gcp-google-tag-manager", "gcp-dialogflow", "gcp-looker",
]);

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

function deriveSlug(filename: string): string {
  const base = filename.replace(/\.svg$/i, "");
  if (base.startsWith("gcp-")) {
    // already in the right namespace
    return base;
  }
  if (base.startsWith("google-")) {
    // prefix with gcp- to keep within the gcp collection namespace
    return `gcp-${base}`;
  }
  // fallback: prefix with gcp-
  return `gcp-${slugify(base)}`;
}

function deriveTitle(slug: string): string {
  // Strip leading "gcp-" to get the display name
  const withoutCollection = slug.replace(/^gcp-/, "");
  // Title-case each word
  return withoutCollection
    .split("-")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

function categorize(slug: string): string {
  const lower = slug.toLowerCase();
  for (const rule of CATEGORY_RULES) {
    for (const keyword of rule.keywords) {
      if (lower.includes(keyword)) {
        return rule.category;
      }
    }
  }
  return "General";
}

// ── Import Function ──────────────────────────────────────────────────────

function importGcpIcons(gcpPath: string): IconEntry[] {
  const iconMap = new Map<string, IconEntry>();

  const svgFiles = fs
    .readdirSync(gcpPath)
    .filter((f) => f.toLowerCase().endsWith(".svg"));

  for (const svgFile of svgFiles) {
    const slug = deriveSlug(svgFile);
    const title = deriveTitle(slug);
    const category = categorize(slug);
    const hex = CATEGORY_COLORS[category] ?? "4285F4";
    const aliases = KNOWN_ALIASES[slug] ?? [];

    // Skip icons that exist in brands collection
    if (SKIP_SLUGS.has(slug)) {
      continue;
    }

    // Collision detection
    if (iconMap.has(slug)) {
      console.log(`  COLLISION: ${slug} (from ${svgFile})`);
      continue;
    }

    const iconDir = path.join(PUBLIC_ICONS, slug);
    ensureDir(iconDir);

    copyFile(path.join(gcpPath, svgFile), path.join(iconDir, "default.svg"));

    iconMap.set(slug, {
      slug,
      title,
      aliases,
      hex,
      categories: [category],
      variants: {
        default: `/icons/${slug}/default.svg`,
      },
      license: "Apache-2.0",
      url: "https://cloud.google.com/",
      dateAdded: TODAY,
      collection: "gcp",
      collectionVersion: COLLECTION_VERSION,
      collectionMeta: { type: "service" },
    });
  }

  return [...iconMap.values()];
}

// ── Main ────────────────────────────────────────────────────────────────

function main() {
  if (!fs.existsSync(GCP_PATH)) {
    console.error(`GCP icons directory not found: ${GCP_PATH}`);
    console.error("Usage: npx tsx scripts/import-gcp-icons.ts [path-to-gcp-icons]");
    process.exit(1);
  }

  console.log(`GCP icons source: ${GCP_PATH}`);
  console.log(`Collection version: ${COLLECTION_VERSION}`);

  // Import icons
  console.log("\nImporting GCP icons...");
  const gcpIcons = importGcpIcons(GCP_PATH);
  console.log(`  ${gcpIcons.length} icons imported`);

  // Check for slug collisions (already reported inline above)
  const slugSet = new Set<string>();
  let collisions = 0;
  for (const icon of gcpIcons) {
    if (slugSet.has(icon.slug)) {
      collisions++;
    }
    slugSet.add(icon.slug);
  }
  if (collisions > 0) {
    console.log(`  ${collisions} slug collisions detected`);
  }

  // Load existing icons.json and merge
  console.log("\nLoading existing icons.json...");
  const existing: IconEntry[] = JSON.parse(fs.readFileSync(ICONS_JSON, "utf-8"));
  const nonGcp = existing.filter((i) => i.collection !== "gcp");
  console.log(`  Existing non-GCP icons: ${nonGcp.length}`);
  console.log(`  Removing old GCP icons: ${existing.length - nonGcp.length}`);

  // Merge and sort
  const merged = [...nonGcp, ...gcpIcons];
  merged.sort((a, b) => a.slug.localeCompare(b.slug));

  console.log(`  Final total: ${merged.length} icons`);

  fs.writeFileSync(ICONS_JSON, JSON.stringify(merged, null, 2) + "\n");
  console.log("\nWrote updated icons.json");

  // Category breakdown
  const byCat = new Map<string, number>();
  for (const icon of gcpIcons) {
    const cat = icon.categories[0] ?? "General";
    byCat.set(cat, (byCat.get(cat) ?? 0) + 1);
  }

  // Summary
  console.log("\n── Summary ──");
  console.log(`  Non-GCP icons:  ${nonGcp.length}`);
  console.log(`  GCP icons:      ${gcpIcons.length}`);
  console.log(`  Grand total:    ${merged.length}`);
  console.log(`  Version:        ${COLLECTION_VERSION}`);
  console.log("\n── GCP by category ──");
  const sortedCats = [...byCat.entries()].sort((a, b) => b[1] - a[1]);
  for (const [cat, count] of sortedCats) {
    console.log(`  ${cat.padEnd(16)} ${count}`);
  }
}

main();
