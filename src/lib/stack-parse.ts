import { STACK_DEP_FIELDS, STACK_MAX_INPUT_CHARS, STACK_MAX_NAMES } from "@/lib/stack-constants";

export type StackParseError = "empty" | "invalid-json" | "no-dependencies";

export interface StackParseResult {
  names: string[];
  source: "package-json" | "list";
  truncated: boolean;
  error?: StackParseError;
}

/** "react@18.2.0" and "@vercel/analytics@1" both lose the version, a leading @ is a scope and stays. */
function stripVersion(name: string): string {
  const at = name.lastIndexOf("@");
  return at > 0 ? name.slice(0, at) : name;
}

function cleanName(raw: string): string {
  return stripVersion(
    raw
      .trim()
      .replace(/^[-*+]\s+/, "")
      .replace(/^["'`]+|["'`,:]+$/g, "")
      .trim(),
  );
}

function unique(names: string[]): { names: string[]; truncated: boolean } {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const name of names) {
    const key = name.toLowerCase();
    if (!name || seen.has(key)) continue;
    seen.add(key);
    out.push(name);
  }
  return { names: out.slice(0, STACK_MAX_NAMES), truncated: out.length > STACK_MAX_NAMES };
}

function fromPackageJson(value: unknown): string[] | null {
  if (Array.isArray(value)) return value.filter((v): v is string => typeof v === "string");
  if (typeof value !== "object" || value === null) return null;
  const record = value as Record<string, unknown>;
  const names: string[] = [];
  let found = false;
  for (const field of STACK_DEP_FIELDS) {
    const deps = record[field];
    if (typeof deps === "object" && deps !== null && !Array.isArray(deps)) {
      found = true;
      names.push(...Object.keys(deps));
    }
  }
  return found ? names : null;
}

/** Accepts a package.json or a plain list (newline, comma or space separated). Runs in the browser only. */
export function parseStackInput(input: string): StackParseResult {
  const text = input.slice(0, STACK_MAX_INPUT_CHARS).trim();
  if (!text) return { names: [], source: "list", truncated: false, error: "empty" };

  if (text.startsWith("{") || text.startsWith("[")) {
    let parsed: unknown;
    try {
      parsed = JSON.parse(text);
    } catch {
      return { names: [], source: "package-json", truncated: false, error: "invalid-json" };
    }
    const raw = fromPackageJson(parsed);
    if (!raw) return { names: [], source: "package-json", truncated: false, error: "no-dependencies" };
    const { names, truncated } = unique(raw.map(cleanName));
    return { names, source: "package-json", truncated };
  }

  // Bullets are stripped per line first, or a "- " would split off as its own token.
  const tokens = text.split(/\n/).flatMap((line) => line.replace(/^\s*[-*+]\s+/, "").split(/[\s,;]+/));
  const { names, truncated } = unique(tokens.map(cleanName));
  return { names, source: "list", truncated };
}
