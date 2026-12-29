// Runs against the built server (npm run build first). Verifies that oversized
// search_icons queries are rejected immediately without blocking the event loop.
import { test } from "node:test";
import assert from "node:assert/strict";
import { performance } from "node:perf_hooks";
import { fileURLToPath } from "node:url";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { resetUiCacheForTests, searchUiIcons } from "../dist/ui.js";

const serverPath = fileURLToPath(new URL("../dist/index.js", import.meta.url));
const stubUrl = new URL("./stub-fetch.mjs", import.meta.url).href;

async function withServer(run) {
  const transport = new StdioClientTransport({
    command: process.execPath,
    args: ["--import", stubUrl, serverPath],
    env: { ...process.env, THESVG_TEST_UI: "ok" },
  });
  const client = new Client({ name: "test", version: "0.0.0" });
  await client.connect(transport);
  try {
    return await run(client);
  } finally {
    await client.close();
  }
}

async function expectQueryRejected(client, args) {
  let threw = null;
  let result = null;
  try {
    result = await client.callTool(
      { name: "search_icons", arguments: args },
      undefined,
      { timeout: 2000 }
    );
  } catch (err) {
    threw = err;
  }

  if (threw) {
    assert.match(
      String(threw.message ?? threw),
      /at most 200 characters/i,
      `Expected max-length validation error, got: ${threw}`
    );
    return;
  }

  assert.equal(
    result?.isError,
    true,
    "Expected oversized query to be rejected with an error"
  );
  const text = (result?.content ?? []).map((c) => c.text ?? "").join("\n");
  assert.match(text, /at most 200 characters/i);
}

test("search_icons rejects oversized brand and UI queries immediately without blocking ping", async () => {
  await withServer(async (client) => {
    await expectQueryRejected(client, { query: "a".repeat(201) });
    await expectQueryRejected(client, { query: "a".repeat(201), kind: "ui" });

    const pingStart = performance.now();
    const searchPromise = expectQueryRejected(client, {
      query: "a".repeat(10_000),
    });
    const pingPromise = client.ping({ timeout: 2000 });
    await Promise.all([searchPromise, pingPromise]);
    const elapsedMs = performance.now() - pingStart;
    assert.ok(
      elapsedMs < 1500,
      `Expected oversized query rejection and concurrent ping to stay responsive, took ${elapsedMs.toFixed(1)} ms`
    );
  });
});

test("search_icons accepts a query at the 200-character boundary", async () => {
  await withServer(async (client) => {
    const res = await client.callTool({
      name: "search_icons",
      arguments: { query: "a".repeat(200) },
    });
    assert.ok(!res.isError);
  });
});

test("searchUiIcons rejects oversized queries before fetching the UI index", async () => {
  resetUiCacheForTests();
  let fetchCalled = false;
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => {
    fetchCalled = true;
    throw new Error("fetch should not be called for oversized queries");
  };
  try {
    await assert.rejects(
      () => searchUiIcons("a".repeat(201)),
      (err) => err instanceof RangeError && /at most 200 characters/i.test(err.message)
    );
    assert.equal(fetchCalled, false);
  } finally {
    globalThis.fetch = originalFetch;
    resetUiCacheForTests();
  }
});
