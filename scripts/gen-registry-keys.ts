/**
 * Generates an Ed25519 registry signing keypair. Writes ONLY the public key
 * to public/.well-known/thesvg-registry.pub and prints the private key once.
 *
 * Usage: tsx scripts/gen-registry-keys.ts [--force]
 */

import { existsSync, mkdirSync, writeFileSync } from "fs";
import { dirname, join } from "path";
import { generateRegistryKeypair, SIGNING_KEY_ENV } from "../src/lib/registry-provenance";

const PUB_PATH = join(__dirname, "../public/.well-known/thesvg-registry.pub");

if (existsSync(PUB_PATH) && !process.argv.includes("--force")) {
  process.stderr.write(`${PUB_PATH} exists. Rotating the key breaks old signatures; pass --force to overwrite.\n`);
  process.exit(1);
}

const { publicPem, privatePem } = generateRegistryKeypair();
mkdirSync(dirname(PUB_PATH), { recursive: true });
writeFileSync(PUB_PATH, publicPem);

process.stdout.write(
  [
    `Public key written to ${PUB_PATH} (commit it).`,
    "",
    `WARNING: the private key below is shown ONCE. Store it as the CI secret ${SIGNING_KEY_ENV}`,
    "and nowhere else. Never commit it.",
    "",
    privatePem,
  ].join("\n"),
);
