import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { stripVTControlCharacters } from "node:util";

const entry = fileURLToPath(new URL("../src/index.ts", import.meta.url));
const manifest = new URL("../package.json", import.meta.url);
const { version } = JSON.parse(readFileSync(manifest, "utf8")) as { version: string };

function runCli(...args: string[]): string {
  return execFileSync(process.execPath, [...process.execArgv, entry, ...args], {
    cwd: tmpdir(),
    encoding: "utf8",
  });
}

test("version flags report the package version", () => {
  for (const flag of ["--version", "-V"]) {
    assert.equal(runCli(flag).trim(), version);
  }
});

test("the help heading reports the package version", () => {
  const [heading] = stripVTControlCharacters(runCli("--help")).trimStart().split("\n");
  assert.ok(heading.startsWith(`thesvg v${version} `), `Unexpected help heading: ${heading}`);
});
