// Fails the build before the static export grows past what GitHub Pages can deploy in time.
import { spawn } from "node:child_process";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { pipeline } from "node:stream/promises";
import { Writable } from "node:stream";
import { createGzip, gzipSync } from "node:zlib";

const OUT = "out";

function limit(name) {
  const value = Number(process.env[name]);
  if (!Number.isFinite(value) || value <= 0) throw new Error(`${name} must be set to a positive number`);
  return value;
}

const limits = {
  compressed: limit("EXPORT_MAX_COMPRESSED_MB"),
  unpacked: limit("EXPORT_MAX_UNPACKED_MB"),
  firstLoad: limit("FIRST_LOAD_JS_MAX_GZIP_KB"),
};

function unpackedBytes(dir) {
  return readdirSync(dir, { withFileTypes: true }).reduce((sum, entry) => {
    const path = join(dir, entry.name);
    return sum + (entry.isDirectory() ? unpackedBytes(path) : statSync(path).size);
  }, 0);
}

// Same shape as the Pages upload: one compressed tar of the whole export.
async function compressedBytes() {
  const tar = spawn("tar", ["-C", OUT, "-cf", "-", "."], { stdio: ["ignore", "pipe", "inherit"], env: { ...process.env, COPYFILE_DISABLE: "1" } });
  const exited = new Promise((resolve, reject) => tar.on("error", reject).on("close", resolve));
  let total = 0;
  const counter = new Writable({
    write(chunk, _encoding, done) {
      total += chunk.length;
      done();
    },
  });
  await pipeline(tar.stdout, createGzip(), counter);
  const code = await exited;
  if (code !== 0) throw new Error(`tar exited with ${code}`);
  return total;
}

// Scripts marked noModule are polyfills that modern browsers skip.
function firstLoadBytes(page) {
  const html = readFileSync(join(OUT, page), "utf8");
  const sources = new Set(
    [...html.matchAll(/<script\b[^>]*>/g)]
      .filter(([tag]) => !/\bnomodule\b/i.test(tag))
      .map(([tag]) => /\bsrc="(\/_next\/[^"?]+\.js)/.exec(tag)?.[1])
      .filter(Boolean),
  );
  if (sources.size === 0) throw new Error(`no scripts found in ${page}`);
  return [...sources].reduce((sum, src) => sum + gzipSync(readFileSync(join(OUT, decodeURIComponent(src)))).length, 0);
}

const MB = 1_000_000;
const results = [
  ["Compressed export (MB)", (await compressedBytes()) / MB, limits.compressed],
  ["Unpacked export (MB)", unpackedBytes(OUT) / MB, limits.unpacked],
  ["Home first load JS, gzip (KB)", firstLoadBytes("index.html") / 1000, limits.firstLoad],
  ["UI icons first load JS, gzip (KB)", firstLoadBytes("ui.html") / 1000, limits.firstLoad],
];

for (const [label, actual, max] of results) {
  process.stdout.write(`${actual > max ? "FAIL" : "ok  "} ${label}: ${Math.round(actual)} (limit ${max})\n`);
}
if (results.some(([, actual, max]) => actual > max)) process.exitCode = 1;
