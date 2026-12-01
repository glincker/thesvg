/**
 * Registry provenance: rotating canary aliases (detect copies) and Ed25519
 * detached signatures (prove authenticity). Node built-in crypto only.
 * Everything is deterministic; without the env secrets the output is unchanged.
 */

import {
  createHmac,
  createPrivateKey,
  createPublicKey,
  sign,
  verify,
  generateKeyPairSync,
  type KeyObject,
} from "crypto";

export const CANARY_SECRET_ENV = "THESVG_CANARY_SECRET";
export const SIGNING_KEY_ENV = "THESVG_REGISTRY_SIGNING_KEY";
export const CANARY_COUNT_ENV = "THESVG_CANARY_COUNT";

export const DEFAULT_CANARY_COUNT = 5;
export const CANARY_PREFIX = "ref-";
export const CANARY_HEX_LENGTH = 10;
// Only icons that already carry several aliases get a canary, so it blends in.
export const CANARY_MIN_ALIASES = 3;
export const CANARY_EXCLUDED_SLUGS: readonly string[] = ["thesvg"];

export interface CanaryCandidate {
  slug: string;
  aliases: string[];
  collection?: string;
  categories?: string[];
}

export function canaryCount(env: NodeJS.ProcessEnv = process.env): number {
  const n = Number.parseInt(env[CANARY_COUNT_ENV] ?? "", 10);
  return Number.isInteger(n) && n > 0 ? n : DEFAULT_CANARY_COUNT;
}

function hmacHex(secret: string, message: string): string {
  return createHmac("sha256", secret).update(message).digest("hex");
}

export function deriveCanaryTokens(secret: string, version: string, count: number): string[] {
  const tokens: string[] = [];
  for (let i = 0; i < count; i++) {
    tokens.push(CANARY_PREFIX + hmacHex(secret, `${version}:${i}`).slice(0, CANARY_HEX_LENGTH));
  }
  return tokens;
}

function isEligible(icon: CanaryCandidate): boolean {
  if (CANARY_EXCLUDED_SLUGS.includes(icon.slug)) return false;
  if (icon.collection === "flags") return false;
  if (icon.categories?.some((c) => c.toLowerCase().includes("flag"))) return false;
  return icon.aliases.length >= CANARY_MIN_ALIASES;
}

/** Returns a new array; entries chosen to carry a canary get one extra alias. */
export function applyCanaries<T extends CanaryCandidate>(
  icons: readonly T[],
  secret: string | undefined,
  version: string,
  count: number = DEFAULT_CANARY_COUNT,
): T[] {
  if (!secret) return icons as T[];
  const eligible = icons
    .map((icon, index) => ({ icon, index }))
    .filter(({ icon }) => isEligible(icon))
    .sort((a, b) => (a.icon.slug < b.icon.slug ? -1 : a.icon.slug > b.icon.slug ? 1 : 0));
  if (eligible.length === 0) return icons as T[];

  const tokens = deriveCanaryTokens(secret, version, count);
  const taken = new Set<number>();
  const out = icons.slice();
  tokens.forEach((token, i) => {
    let pos = Number.parseInt(hmacHex(secret, `${version}:pick:${i}`).slice(0, 8), 16) % eligible.length;
    for (let probe = 0; probe < eligible.length && taken.has(pos); probe++) {
      pos = (pos + 1) % eligible.length;
    }
    if (taken.has(pos)) return;
    taken.add(pos);
    const { icon, index } = eligible[pos];
    out[index] = { ...icon, aliases: [...icon.aliases, token] };
  });
  return out;
}

/** Accepts a PEM string or base64-encoded PKCS8 DER. */
export function parsePrivateKey(raw: string): KeyObject {
  const trimmed = raw.trim();
  if (trimmed.includes("-----BEGIN")) return createPrivateKey(trimmed);
  return createPrivateKey({ key: Buffer.from(trimmed, "base64"), format: "der", type: "pkcs8" });
}

export function parsePublicKey(pem: string): KeyObject {
  return createPublicKey(pem);
}

export function signBytes(bytes: Uint8Array, key: KeyObject): string {
  return sign(null, bytes, key).toString("base64");
}

export function verifyBytes(bytes: Uint8Array, signatureB64: string, key: KeyObject): boolean {
  try {
    return verify(null, bytes, key, Buffer.from(signatureB64.trim(), "base64"));
  } catch {
    return false;
  }
}

export function generateRegistryKeypair(): { publicPem: string; privatePem: string } {
  const { publicKey, privateKey } = generateKeyPairSync("ed25519");
  return {
    publicPem: publicKey.export({ type: "spki", format: "pem" }).toString(),
    privatePem: privateKey.export({ type: "pkcs8", format: "pem" }).toString(),
  };
}
