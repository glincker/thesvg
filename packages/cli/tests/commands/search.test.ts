import assert from "node:assert/strict";
import { test, type TestContext } from "node:test";
import { stripVTControlCharacters } from "node:util";

import { runSearch } from "../../src/commands/search.js";
import { __resetCachedRegistryForTest } from "../../src/utils/api.js";

function icon(slug: string, title: string, aliases: string[] = [], categories: string[] = []) {
  return { slug, title, aliases, categories, hex: "181717", license: "MIT", variants: ["default"] };
}

async function search(t: TestContext, icons: ReturnType<typeof icon>[], ...args: string[]): Promise<string> {
  __resetCachedRegistryForTest();
  t.mock.method(globalThis, "fetch", async () => new Response(JSON.stringify({ total: icons.length, icons })));
  const lines: string[] = [];
  t.mock.method(console, "log", (line = "") => { lines.push(line); });
  await runSearch(args);
  return stripVTControlCharacters(lines.join("\n"));
}

test("brand search matches words across name and category", async (t) => {
  const output = await search(t, [
    icon("podman", "Podman", ["Container Engine"], ["Automation"]),
    icon("docker", "Docker", ["Container Engine"]),
    icon("test-runner", "Test Runner", ["Container Engine"], ["Automatic Motion"]),
  ], "container", "automation");

  assert.match(output, /\bpodman\s+Podman\b/);
  assert.doesNotMatch(output, /\bdocker\s+Docker\b/);
  assert.doesNotMatch(output, /\btest-runner\s+Test Runner\b/);
});

test("brand search reaches its fuzzy matcher for non-contiguous text", async (t) => {
  const output = await search(t, [icon("github", "GitHub")], "ghb");
  assert.match(output, /\bgithub\s+GitHub\b/);
});

test("brand search ranks a matching category above a fuzzy match", async (t) => {
  const output = await search(t, [
    icon("lark-industries", "Lark Industries"),
    icon("openai", "OpenAI", [], ["AI"]),
    icon("claude", "Claude", [], ["AI"]),
  ], "ai", "--limit", "2");

  assert.match(output, /\bclaude\s+Claude\b/);
  assert.doesNotMatch(output, /\blark-industries\s+Lark Industries\b/);
});

test("brand search ranks exact matches after the first 200 registry rows", async (t) => {
  const icons = Array.from({ length: 200 }, (_, index) => icon(`plugin-${index}`, `GitHub Plugin ${index}`));
  icons.push(icon("github", "GitHub"));
  const output = await search(t, icons, "github", "--limit", "1");

  assert.match(output, /Found 201 results/);
  assert.match(output, /\bgithub\s+GitHub\s+default/);
  assert.doesNotMatch(output, /plugin-\d+/);
});
