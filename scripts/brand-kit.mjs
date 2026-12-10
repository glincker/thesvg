// Builds the brand kit download so no opaque archive lives in git.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";

const FILES = [
  "icon.svg", "icon-dark.svg", "logo-transparent.svg", "logo.svg", "marketplace-icon.svg",
  "logo-wordmark.svg", "logo-wordmark-dark.svg", "logo-lockup.svg", "logo-lockup-dark.svg",
  "icon-192.png", "icon-512.png",
];

const TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
const crc32 = (buf) => (buf.reduce((c, b) => TABLE[(c ^ b) & 0xff] ^ (c >>> 8), 0xffffffff) ^ 0xffffffff) >>> 0;

// Zip fields are little endian; entries are stored uncompressed.
const record = (fields) => Buffer.concat(fields.map(([size, value]) => {
  const b = Buffer.alloc(size);
  b.writeUIntLE(value, 0, size);
  return b;
}));

const local = [];
const central = [];
let offset = 0;
for (const name of FILES) {
  const data = readFileSync(new URL(`../public/${name}`, import.meta.url));
  const id = Buffer.from(name);
  // Fixed 1980-01-01 date keeps the archive byte for byte reproducible.
  const meta = [[2, 20], [2, 0], [2, 0], [2, 0], [2, 33], [4, crc32(data)], [4, data.length], [4, data.length], [2, id.length], [2, 0]];
  const head = record([[4, 0x04034b50], ...meta]);
  local.push(head, id, data);
  central.push(record([[4, 0x02014b50], [2, 20], ...meta, [2, 0], [2, 0], [2, 0], [4, 0], [4, offset]]), id);
  offset += head.length + id.length + data.length;
}
const size = central.reduce((n, b) => n + b.length, 0);
const end = record([[4, 0x06054b50], [2, 0], [2, 0], [2, FILES.length], [2, FILES.length], [4, size], [4, offset], [2, 0]]);

// The folder holds only this generated file, so a clean checkout lacks it.
mkdirSync(new URL("../public/brand/", import.meta.url), { recursive: true });
writeFileSync(new URL("../public/brand/thesvg-brand-kit.zip", import.meta.url), Buffer.concat([...local, ...central, end]));
