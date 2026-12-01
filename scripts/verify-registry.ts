/**
 * Verifies a registry file against its detached Ed25519 signature.
 *
 * Usage: tsx scripts/verify-registry.ts <registry url|path> [sig url|path] [pubkey path|url]
 * Defaults: sig = <registry>.sig, pubkey = public/.well-known/thesvg-registry.pub
 */

import { readFileSync } from "fs";
import { join } from "path";
import { parsePublicKey, verifyBytes } from "../src/lib/registry-provenance";

const DEFAULT_PUB = join(__dirname, "../public/.well-known/thesvg-registry.pub");

async function load(source: string): Promise<Buffer> {
  if (/^https?:\/\//.test(source)) {
    const res = await fetch(source);
    if (!res.ok) throw new Error(`fetch failed for ${source}: ${res.status}`);
    return Buffer.from(await res.arrayBuffer());
  }
  return readFileSync(source);
}

async function main() {
  const [registry, sigSource, pubSource] = process.argv.slice(2);
  if (!registry) {
    process.stderr.write("usage: tsx scripts/verify-registry.ts <registry url|path> [sig] [pubkey]\n");
    process.exit(2);
  }
  const [bytes, sig, pub] = await Promise.all([
    load(registry),
    load(sigSource ?? `${registry}.sig`),
    load(pubSource ?? DEFAULT_PUB),
  ]);
  const ok = verifyBytes(bytes, sig.toString("utf-8"), parsePublicKey(pub.toString("utf-8")));
  process.stdout.write(ok ? "PASS\n" : "FAIL\n");
  process.exit(ok ? 0 : 1);
}

main().catch((err: unknown) => {
  process.stderr.write(`FAIL: ${err instanceof Error ? err.message : String(err)}\n`);
  process.exit(1);
});
