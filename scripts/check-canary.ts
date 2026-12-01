/**
 * Detects which release canaries appear in a suspect registry copy.
 *
 * Usage: THESVG_CANARY_SECRET=... tsx scripts/check-canary.ts <url|path>
 *          [--versions 4.0.9,4.0.8] [--count N] [--show-tokens]
 * Default versions: current version file plus every vX.Y.Z git tag.
 */

import { execFileSync } from "child_process";
import { readFileSync } from "fs";
import { join } from "path";
import { CANARY_SECRET_ENV, canaryCount, deriveCanaryTokens } from "../src/lib/registry-provenance";

const ROOT = join(__dirname, "..");

function releaseVersions(): string[] {
  const current = (JSON.parse(readFileSync(join(ROOT, "src/data/thesvg-version.json"), "utf-8")) as { version: string })
    .version;
  let tags: string[] = [];
  try {
    tags = execFileSync("git", ["tag", "--list", "v*"], { cwd: ROOT, encoding: "utf-8" })
      .split("\n")
      .filter((t) => /^v\d+\.\d+\.\d+$/.test(t))
      .map((t) => t.slice(1));
  } catch {
    // Not a git checkout: fall back to the current version only.
  }
  return [...new Set([current, ...tags])];
}

async function load(source: string): Promise<string> {
  if (/^https?:\/\//.test(source)) {
    const res = await fetch(source);
    if (!res.ok) throw new Error(`fetch failed: ${res.status}`);
    return res.text();
  }
  return readFileSync(source, "utf-8");
}

function flag(args: string[], name: string): string | undefined {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : undefined;
}

async function main() {
  const args = process.argv.slice(2);
  const source = args.find((a, i) => !a.startsWith("--") && !(i > 0 && ["--versions", "--count"].includes(args[i - 1])));
  const secret = process.env[CANARY_SECRET_ENV];
  if (!source || !secret) {
    process.stderr.write(`usage: ${CANARY_SECRET_ENV}=... tsx scripts/check-canary.ts <url|path> [--versions a,b] [--count N] [--show-tokens]\n`);
    process.exit(2);
  }
  const showTokens = args.includes("--show-tokens");
  const versions = flag(args, "--versions")?.split(",").map((v) => v.trim()).filter(Boolean) ?? releaseVersions();
  const count = Number.parseInt(flag(args, "--count") ?? "", 10) || canaryCount();

  const body = await load(source);
  const hits: string[] = [];
  for (const version of versions) {
    const tokens = deriveCanaryTokens(secret, version, count);
    const found = tokens.filter((t) => body.includes(`"${t}"`));
    process.stdout.write(`${version}: ${found.length}/${tokens.length} canaries present\n`);
    if (showTokens) process.stdout.write(`  tokens: ${tokens.join(" ")}\n`);
    if (found.length > 0) hits.push(version);
  }
  process.stdout.write(
    hits.length > 0
      ? `Copy contains canaries from: ${hits.join(", ")} (the latest of these dates the copy)\n`
      : "No canaries found for the tested versions.\n",
  );
}

main().catch((err: unknown) => {
  process.stderr.write(`${err instanceof Error ? err.message : String(err)}\n`);
  process.exit(1);
});
