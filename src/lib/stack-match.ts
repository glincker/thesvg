import type { IconEntry } from "@/lib/icons";
import {
  FAMILY_ROOTS,
  NAME_OVERRIDES,
  NAME_SUFFIXES,
  PASSTHROUGH_SCOPES,
  PLUGIN_PREFIXES,
  SCOPE_OVERRIDES,
} from "@/lib/stack-aliases";
import { STACK_COLLECTION_RANK, STACK_EXCLUDED_COLLECTIONS } from "@/lib/stack-constants";

export interface StackIndex {
  bySlug: Map<string, IconEntry>;
  byAlias: Map<string, IconEntry>;
  byNormalized: Map<string, IconEntry>;
}

export interface StackMatch {
  icon: IconEntry;
  /** Every pasted name that resolved to this icon (react, react-dom and @types/react share one). */
  names: string[];
}

export interface StackResult {
  matches: StackMatch[];
  unmatched: string[];
  /** Pasted names that found an icon, counting names that share one. */
  matchedNames: number;
}

const OTHER_RANK = 2;

function rank(icon: IconEntry): number {
  return STACK_COLLECTION_RANK[icon.collection] ?? OTHER_RANK;
}

/** "Node.js", "node-js" and "nodejs" all collapse to the same key. */
export function normalizeKey(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]/g, "");
}

function setFirst(map: Map<string, IconEntry>, key: string, icon: IconEntry): void {
  if (key && !map.has(key)) map.set(key, icon);
}

/** Builds lookup tables once per manifest. Icons are visited best collection first so ties go to the brand. */
export function buildStackIndex(icons: readonly IconEntry[]): StackIndex {
  const ordered = icons
    .filter((icon) => !STACK_EXCLUDED_COLLECTIONS.has(icon.collection))
    .sort((a, b) => rank(a) - rank(b));
  const index: StackIndex = { bySlug: new Map(), byAlias: new Map(), byNormalized: new Map() };
  for (const icon of ordered) setFirst(index.bySlug, icon.slug, icon);
  for (const icon of ordered) {
    for (const alias of icon.aliases) setFirst(index.byAlias, alias.toLowerCase(), icon);
  }
  for (const icon of ordered) {
    setFirst(index.byNormalized, normalizeKey(icon.slug), icon);
    setFirst(index.byNormalized, normalizeKey(icon.title), icon);
    for (const alias of icon.aliases) setFirst(index.byNormalized, normalizeKey(alias), icon);
  }
  return index;
}

function lookup(index: StackIndex, key: string): IconEntry | undefined {
  return (
    index.bySlug.get(key) ??
    index.byAlias.get(key) ??
    index.byNormalized.get(normalizeKey(key))
  );
}

function suffixVariants(name: string): string[] {
  const out: string[] = [];
  for (const suffix of NAME_SUFFIXES) {
    if (name.endsWith(suffix) && name.length > suffix.length) out.push(name.slice(0, -suffix.length));
  }
  return out;
}

function getOverride(overrides: Readonly<Record<string, string>>, key: string): string | undefined {
  return Object.hasOwn(overrides, key) ? overrides[key] : undefined;
}

/** Ordered lookup keys for one dependency name, most specific first. */
function candidateKeys(raw: string): string[] {
  const name = raw.toLowerCase();
  const keys: string[] = [];
  const override = getOverride(NAME_OVERRIDES, name);
  if (override) keys.push(override);

  if (name.startsWith("@") && name.includes("/")) {
    const [scope, pkg] = [name.slice(1, name.indexOf("/")), name.slice(name.indexOf("/") + 1)];
    if (PASSTHROUGH_SCOPES.has(scope)) {
      keys.push(getOverride(NAME_OVERRIDES, pkg) ?? pkg, ...suffixVariants(pkg));
    } else {
      keys.push(getOverride(SCOPE_OVERRIDES, scope) ?? scope, `${scope}-${pkg}`);
    }
    return keys;
  }

  keys.push(name);
  for (const [prefix, slug] of Object.entries(PLUGIN_PREFIXES)) {
    if (name.startsWith(prefix)) keys.push(slug);
  }
  keys.push(...suffixVariants(name));
  for (const root of FAMILY_ROOTS) {
    if (name.startsWith(`${root}-`)) keys.push(root);
  }
  // "fuse.js" style names often live under "<name>dotjs" in the registry.
  if (name.endsWith(".js")) keys.push(`${name.slice(0, -3)}dotjs`);
  return keys;
}

export function matchName(index: StackIndex, name: string): IconEntry | undefined {
  for (const key of candidateKeys(name)) {
    const hit = lookup(index, key);
    if (hit) return hit;
  }
  return undefined;
}

export function matchStack(index: StackIndex, names: readonly string[]): StackResult {
  const bySlug = new Map<string, StackMatch>();
  const unmatched: string[] = [];
  let matchedNames = 0;
  for (const name of names) {
    const icon = matchName(index, name);
    if (!icon) {
      unmatched.push(name);
      continue;
    }
    matchedNames += 1;
    const existing = bySlug.get(icon.slug);
    if (existing) existing.names.push(name);
    else bySlug.set(icon.slug, { icon, names: [name] });
  }
  return { matches: [...bySlug.values()], unmatched, matchedNames };
}
