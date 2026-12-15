/**
 * Import Kubernetes/CNCF icons into thesvg icons.json.
 *
 * Fetches from the official Kubernetes community GitHub repository and:
 *   1. Downloads unlabeled resource icons (clean, no text labels)
 *   2. Downloads control plane component icons
 *   3. Downloads infrastructure component icons (unlabeled)
 *   4. Generates slugs (k8s-{name}) and maps categories
 *   5. Saves SVGs to public/icons/{slug}/
 *   6. Merges into icons.json with collection: "k8s"
 *
 * Usage: npx tsx scripts/import-k8s-icons.ts
 */

import * as fs from "fs";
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
const COLLECTION_VERSION = "2026";

const K8S_HEX = "326CE5"; // Kubernetes blue
const K8S_URL = "https://kubernetes.io";

const GITHUB_RAW_BASE =
  "https://raw.githubusercontent.com/kubernetes/community/main/icons/svg";

// ── Icon Maps ──────────────────────────────────────────────────────────

/**
 * Short filename -> full display name for resources/unlabeled.
 * Files are at: icons/svg/resources/unlabeled/{key}.svg
 */
const RESOURCES: Record<string, string> = {
  "pod": "Pod",
  "deploy": "Deployment",
  "svc": "Service",
  "rs": "ReplicaSet",
  "ds": "DaemonSet",
  "sts": "StatefulSet",
  "job": "Job",
  "cronjob": "CronJob",
  "cm": "ConfigMap",
  "secret": "Secret",
  "ing": "Ingress",
  "ns": "Namespace",
  "pv": "PersistentVolume",
  "pvc": "PersistentVolumeClaim",
  "sc": "StorageClass",
  "hpa": "HorizontalPodAutoscaler",
  "sa": "ServiceAccount",
  "role": "Role",
  "rb": "RoleBinding",
  "c-role": "ClusterRole",
  "crb": "ClusterRoleBinding",
  "netpol": "NetworkPolicy",
  "quota": "ResourceQuota",
  "limits": "LimitRange",
  "ep": "Endpoints",
  "psp": "PodSecurityPolicy",
  "crd": "CustomResourceDefinition",
  "vol": "Volume",
  "group": "Group",
  "user": "User",
};

/**
 * Short filename -> full display name for control_plane_components/labeled.
 * Files are at: icons/svg/control_plane_components/labeled/{key}.svg
 *
 * Note: The labeled directory is used for control plane as there is no
 * separate unlabeled variant in the upstream repo for these components.
 */
const CONTROL_PLANE: Record<string, string> = {
  "api": "API Server",
  "c-c-m": "Cloud Controller Manager",
  "c-m": "Controller Manager",
  "etcd": "etcd",
  "k-proxy": "kube-proxy",
  "kubelet": "kubelet",
  "sched": "Scheduler",
};

/**
 * Short filename -> full display name for infrastructure_components/unlabeled.
 * Files are at: icons/svg/infrastructure_components/unlabeled/{key}.svg
 */
const INFRA: Record<string, string> = {
  "master": "Control Plane Node",
  "node": "Worker Node",
  "etcd": "etcd Cluster",
};

/**
 * Map resource short names to their subcategory within Kubernetes.
 */
const RESOURCE_SUBCATEGORY: Record<string, string> = {
  "pod": "Compute",
  "deploy": "Compute",
  "rs": "Compute",
  "ds": "Compute",
  "sts": "Compute",
  "job": "Compute",
  "cronjob": "Compute",
  "svc": "Networking",
  "ing": "Networking",
  "ep": "Networking",
  "netpol": "Networking",
  "pv": "Storage",
  "pvc": "Storage",
  "sc": "Storage",
  "vol": "Storage",
  "sa": "Security",
  "role": "Security",
  "rb": "Security",
  "c-role": "Security",
  "crb": "Security",
  "psp": "Security",
  "cm": "Config",
  "secret": "Config",
  "quota": "Config",
  "limits": "Config",
  "ns": "Config",
  "hpa": "Autoscaling",
  "crd": "Extensibility",
  "group": "Identity",
  "user": "Identity",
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

async function fetchSvg(url: string): Promise<string | null> {
  try {
    const res = await fetch(url);
    if (!res.ok) {
      if (res.status === 404) {
        return null; // silently skip missing icons
      }
      console.warn(`  WARN: HTTP ${res.status} for ${url}`);
      return null;
    }
    return await res.text();
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.warn(`  WARN: fetch failed for ${url}: ${message}`);
    return null;
  }
}

function writeSvg(iconDir: string, filename: string, content: string): string {
  ensureDir(iconDir);
  fs.writeFileSync(path.join(iconDir, filename), content, "utf-8");
  return path.join(iconDir, filename);
}

// ── Import Functions ────────────────────────────────────────────────────

async function importResources(): Promise<IconEntry[]> {
  const icons: IconEntry[] = [];
  console.log("\nImporting K8s resource icons (unlabeled)...");

  for (const [shortName, displayName] of Object.entries(RESOURCES)) {
    const url = `${GITHUB_RAW_BASE}/resources/unlabeled/${shortName}.svg`;
    const svgContent = await fetchSvg(url);

    if (!svgContent) {
      console.log(`  SKIP: ${shortName} (not found at ${url})`);
      continue;
    }

    const slug = `k8s-${slugify(displayName)}`;
    const iconDir = path.join(PUBLIC_ICONS, slug);
    writeSvg(iconDir, "default.svg", svgContent);

    const subcategory = RESOURCE_SUBCATEGORY[shortName] || "Workloads";
    const categories = ["Kubernetes", subcategory];

    icons.push({
      slug,
      title: displayName,
      aliases: [shortName],
      hex: K8S_HEX,
      categories,
      variants: {
        default: `/icons/${slug}/default.svg`,
      },
      license: "Apache-2.0",
      url: K8S_URL,
      dateAdded: TODAY,
      collection: "k8s",
      collectionVersion: COLLECTION_VERSION,
      collectionMeta: { type: "resource" },
    });

    process.stdout.write(`  + ${slug}\n`);
  }

  return icons;
}

async function importControlPlane(): Promise<IconEntry[]> {
  const icons: IconEntry[] = [];
  console.log("\nImporting K8s control plane icons...");

  for (const [shortName, displayName] of Object.entries(CONTROL_PLANE)) {
    const url = `${GITHUB_RAW_BASE}/control_plane_components/labeled/${shortName}.svg`;
    const svgContent = await fetchSvg(url);

    if (!svgContent) {
      console.log(`  SKIP: ${shortName} (not found at ${url})`);
      continue;
    }

    const slug = `k8s-${slugify(displayName)}`;
    const iconDir = path.join(PUBLIC_ICONS, slug);
    writeSvg(iconDir, "default.svg", svgContent);

    icons.push({
      slug,
      title: displayName,
      aliases: [shortName],
      hex: K8S_HEX,
      categories: ["Kubernetes", "Control Plane"],
      variants: {
        default: `/icons/${slug}/default.svg`,
      },
      license: "Apache-2.0",
      url: K8S_URL,
      dateAdded: TODAY,
      collection: "k8s",
      collectionVersion: COLLECTION_VERSION,
      collectionMeta: { type: "control-plane" },
    });

    process.stdout.write(`  + ${slug}\n`);
  }

  return icons;
}

async function importInfrastructure(): Promise<IconEntry[]> {
  const icons: IconEntry[] = [];
  console.log("\nImporting K8s infrastructure icons (unlabeled)...");

  for (const [shortName, displayName] of Object.entries(INFRA)) {
    const url = `${GITHUB_RAW_BASE}/infrastructure_components/unlabeled/${shortName}.svg`;
    const svgContent = await fetchSvg(url);

    if (!svgContent) {
      console.log(`  SKIP: ${shortName} (not found at ${url})`);
      continue;
    }

    const slug = `k8s-${slugify(displayName)}`;
    const iconDir = path.join(PUBLIC_ICONS, slug);
    writeSvg(iconDir, "default.svg", svgContent);

    icons.push({
      slug,
      title: displayName,
      aliases: [shortName],
      hex: K8S_HEX,
      categories: ["Kubernetes", "Infrastructure"],
      variants: {
        default: `/icons/${slug}/default.svg`,
      },
      license: "Apache-2.0",
      url: K8S_URL,
      dateAdded: TODAY,
      collection: "k8s",
      collectionVersion: COLLECTION_VERSION,
      collectionMeta: { type: "infrastructure" },
    });

    process.stdout.write(`  + ${slug}\n`);
  }

  return icons;
}

// ── Main ────────────────────────────────────────────────────────────────

async function main(): Promise<void> {
  console.log("Kubernetes icon import");
  console.log(`Source: ${GITHUB_RAW_BASE}`);
  console.log(`Output: ${PUBLIC_ICONS}`);
  console.log(`icons.json: ${ICONS_JSON}`);

  // Fetch all icon groups in sequence (rate-limit friendly, predictable logs)
  const resourceIcons = await importResources();
  const controlPlaneIcons = await importControlPlane();
  const infraIcons = await importInfrastructure();

  const allK8sIcons = [...resourceIcons, ...controlPlaneIcons, ...infraIcons];
  console.log(`\nTotal K8s icons downloaded: ${allK8sIcons.length}`);

  // Check for slug collisions within the new set
  const slugSet = new Set<string>();
  let collisions = 0;
  for (const icon of allK8sIcons) {
    if (slugSet.has(icon.slug)) {
      console.warn(`  COLLISION: ${icon.slug} (${icon.title})`);
      collisions++;
    }
    slugSet.add(icon.slug);
  }
  if (collisions > 0) {
    console.warn(`  ${collisions} slug collision(s) found - check the name maps`);
  }

  // Load existing icons.json, strip old k8s entries, merge new ones
  console.log("\nLoading existing icons.json...");
  const existing: IconEntry[] = JSON.parse(fs.readFileSync(ICONS_JSON, "utf-8"));
  const nonK8s = existing.filter((i) => i.collection !== "k8s");
  console.log(`  Existing non-K8s icons: ${nonK8s.length}`);
  console.log(`  Removing old K8s icons: ${existing.length - nonK8s.length}`);

  // Merge and sort alphabetically by slug
  const merged = [...nonK8s, ...allK8sIcons];
  merged.sort((a, b) => a.slug.localeCompare(b.slug));

  console.log(`  Final total: ${merged.length} icons`);

  fs.writeFileSync(ICONS_JSON, JSON.stringify(merged, null, 2) + "\n");
  console.log("\nWrote updated icons.json");

  // Summary
  console.log("\n── Summary ──");
  console.log(`  Existing (non-K8s): ${nonK8s.length}`);
  console.log(`  K8s resources:      ${resourceIcons.length}`);
  console.log(`  K8s control plane:  ${controlPlaneIcons.length}`);
  console.log(`  K8s infrastructure: ${infraIcons.length}`);
  console.log(`  K8s total:          ${allK8sIcons.length}`);
  console.log(`  Grand total:        ${merged.length}`);
  console.log(`  Collection version: ${COLLECTION_VERSION}`);
}

main().catch((err) => {
  console.error("Fatal error:", err instanceof Error ? err.message : err);
  process.exit(1);
});
