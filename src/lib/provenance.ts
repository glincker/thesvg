import type { IconEntry } from "@/lib/icons";

export type ProvenanceStatus = "official" | "community";

export interface Provenance {
  status: ProvenanceStatus | null;
  sourceUrl?: string;
  guidelinesUrl?: string;
  license?: string;
  dateAdded?: string;
  variants: string[];
}

// Vendor icon sets published by the vendor itself, so official by origin.
const VENDOR_COLLECTIONS = new Set(["aws", "azure", "gcp", "k8s"]);

/**
 * Official = vendor-published collection, or the brand links its own
 * guidelines/press kit. The "community" collection is always community.
 * Anything else is community contributed. Flags and badges get no label.
 */
export function provenanceStatus(
  icon: Pick<IconEntry, "collection"> & { guidelines?: string },
): ProvenanceStatus | null {
  if (icon.collection === "flags" || icon.collection === "auth-badges") return null;
  if (icon.collection === "community") return "community";
  if (VENDOR_COLLECTIONS.has(icon.collection) || icon.guidelines) return "official";
  return "community";
}

function isHttpUrl(value: string | undefined): value is string {
  return !!value && /^https?:\/\//i.test(value);
}

/** Pure derivation from existing icon data; missing fields stay undefined. */
export function getProvenance(
  icon: Pick<IconEntry, "collection" | "license" | "variants"> &
    Partial<Pick<IconEntry, "url" | "guidelines" | "dateAdded">>,
): Provenance {
  return {
    status: provenanceStatus(icon),
    sourceUrl: isHttpUrl(icon.url) ? icon.url : undefined,
    guidelinesUrl: isHttpUrl(icon.guidelines) ? icon.guidelines : undefined,
    license: icon.license?.trim() || undefined,
    dateAdded: icon.dateAdded || undefined,
    variants: Object.entries(icon.variants)
      .filter(([, v]) => !!v)
      .map(([k]) => k),
  };
}
