// The /submit draft, kept in local storage so a refresh does not lose work.

export const DRAFT_STORAGE_KEY = "thesvg:submit-draft";

export interface SubmitDraft {
  iconName: string;
  slug: string;
  slugEdited: boolean;
  websiteUrl: string;
  guidelinesUrl: string;
  hex: string;
  categories: string[];
  licenseId: string;
  licenseOther: string;
  svgName: string;
  svg: string;
}

export const EMPTY_DRAFT: SubmitDraft = {
  iconName: "",
  slug: "",
  slugEdited: false,
  websiteUrl: "",
  guidelinesUrl: "",
  hex: "",
  categories: [],
  licenseId: "",
  licenseOther: "",
  svgName: "",
  svg: "",
};

/** Stored data is untrusted (old shapes, hand edits), so every field is type checked. */
export function parseDraft(raw: string | null): SubmitDraft {
  if (!raw) return EMPTY_DRAFT;
  try {
    const data: unknown = JSON.parse(raw);
    if (typeof data !== "object" || data === null) return EMPTY_DRAFT;
    const record = data as Record<string, unknown>;
    const text = (key: keyof SubmitDraft): string => {
      const value = record[key];
      return typeof value === "string" ? value : "";
    };
    return {
      iconName: text("iconName"),
      slug: text("slug"),
      slugEdited: record.slugEdited === true,
      websiteUrl: text("websiteUrl"),
      guidelinesUrl: text("guidelinesUrl"),
      hex: text("hex"),
      categories: Array.isArray(record.categories) ? record.categories.filter((c): c is string => typeof c === "string") : [],
      licenseId: text("licenseId"),
      licenseOther: text("licenseOther"),
      svgName: text("svgName"),
      svg: text("svg"),
    };
  } catch {
    return EMPTY_DRAFT;
  }
}

let current: SubmitDraft | null = null;
const listeners = new Set<() => void>();

function persist(draft: SubmitDraft | null): void {
  try {
    if (draft) window.localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(draft));
    else window.localStorage.removeItem(DRAFT_STORAGE_KEY);
  } catch {
    // Storage blocked or full: the draft then lasts for this visit only.
  }
}

function load(): SubmitDraft {
  try {
    return parseDraft(window.localStorage.getItem(DRAFT_STORAGE_KEY));
  } catch {
    return EMPTY_DRAFT;
  }
}

function publish(next: SubmitDraft): void {
  current = next;
  listeners.forEach((listener) => listener());
}

// Shaped for useSyncExternalStore: the server snapshot is empty, so hydration never mismatches.
export const draftStore = {
  subscribe(listener: () => void): () => void {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
  get(): SubmitDraft {
    current ??= load();
    return current;
  },
  getServer(): SubmitDraft {
    return EMPTY_DRAFT;
  },
  update(patch: Partial<SubmitDraft>): void {
    const next = { ...draftStore.get(), ...patch };
    persist(next);
    publish(next);
  },
  clear(): void {
    persist(null);
    publish(EMPTY_DRAFT);
  },
};
