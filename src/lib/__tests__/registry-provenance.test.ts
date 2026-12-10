import { describe, expect, it } from "vitest";
import { execFileSync } from "child_process";
import { mkdtempSync, writeFileSync } from "fs";
import { tmpdir } from "os";
import { join } from "path";
import {
  applyCanaries,
  deriveCanaryTokens,
  generateRegistryKeypair,
  parsePrivateKey,
  parsePublicKey,
  signBytes,
  verifyBytes,
} from "../registry-provenance";

const SECRET = "test-only-secret";
const icons = Array.from({ length: 40 }, (_, i) => ({
  slug: i === 0 ? "thesvg" : `icon-${i}`,
  aliases: ["a", "b", "c"],
  collection: i === 1 ? "flags" : "brands",
  categories: ["x"],
}));

describe("canaries", () => {
  it("derives deterministic tokens that change per version", () => {
    const a = deriveCanaryTokens(SECRET, "1.0.0", 5);
    expect(a).toEqual(deriveCanaryTokens(SECRET, "1.0.0", 5));
    expect(a).toHaveLength(5);
    expect(a.every((t) => /^ref-[0-9a-f]{10}$/.test(t))).toBe(true);
    expect(deriveCanaryTokens(SECRET, "1.0.1", 5)).not.toEqual(a);
  });

  it("leaves the registry untouched without a secret", () => {
    const out = applyCanaries(icons, undefined, "1.0.0", 5);
    expect(JSON.stringify(out)).toBe(JSON.stringify(icons));
  });

  it("adds one alias to count distinct eligible icons, skipping thesvg and flags", () => {
    const out = applyCanaries(icons, SECRET, "1.0.0", 5);
    const changed = out.filter((icon, i) => icon.aliases.length !== icons[i].aliases.length);
    expect(changed).toHaveLength(5);
    expect(changed.some((i) => i.slug === "thesvg" || i.collection === "flags")).toBe(false);
    expect(JSON.stringify(out)).toBe(JSON.stringify(applyCanaries(icons, SECRET, "1.0.0", 5)));
  });
});

describe("signing", () => {
  const { publicPem, privatePem } = generateRegistryKeypair();
  const bytes = Buffer.from(JSON.stringify({ total: 1, icons: [] }));

  it("signs and verifies, with PEM or base64 DER private keys", () => {
    const sig = signBytes(bytes, parsePrivateKey(privatePem));
    expect(verifyBytes(bytes, sig, parsePublicKey(publicPem))).toBe(true);
    const der = parsePrivateKey(privatePem).export({ type: "pkcs8", format: "der" }).toString("base64");
    expect(signBytes(bytes, parsePrivateKey(der))).toBe(sig);
  });

  it("fails after one byte changes", () => {
    const sig = signBytes(bytes, parsePrivateKey(privatePem));
    const tampered = Buffer.from(bytes);
    tampered[3] ^= 1;
    expect(verifyBytes(tampered, sig, parsePublicKey(publicPem))).toBe(false);
  });
});

describe("check-canary detector", () => {
  it("finds a planted token and dates the copy", () => {
    const dir = mkdtempSync(join(tmpdir(), "canary-"));
    const file = join(dir, "registry.json");
    writeFileSync(file, JSON.stringify({ icons: [{ aliases: ["x", deriveCanaryTokens(SECRET, "9.9.9", 5)[2]] }] }));
    const out = execFileSync(
      join(__dirname, "../../../node_modules/.bin/tsx"),
      [join(__dirname, "../../../scripts/check-canary.ts"), file, "--versions", "9.9.8,9.9.9"],
      { env: { ...process.env, THESVG_CANARY_SECRET: SECRET }, encoding: "utf-8" },
    );
    expect(out).toContain("9.9.9: 1/5");
    expect(out).toContain("9.9.8: 0/5");
    expect(out).not.toContain(SECRET);
    expect(out).not.toContain("ref-");
  });
});
