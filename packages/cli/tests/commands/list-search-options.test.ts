import assert from "node:assert/strict";
import { test } from "node:test";

import { parseListArgs } from "../../src/commands/list.js";
import { parseSearchArgs } from "../../src/commands/search.js";

test("list preserves flags following a missing limit or category", () => {
  assert.deepEqual(parseListArgs(["--limit", "--category", "--ui"]), {
    category: undefined,
    limit: 50,
    ui: true,
  });
  assert.deepEqual(parseListArgs(["-c", "-l", "3"]), {
    category: undefined,
    limit: 3,
  });
});

test("search preserves the UI flag after a missing limit", () => {
  assert.deepEqual(parseSearchArgs(["arrow", "-l", "--ui"]), {
    query: "arrow",
    limit: 20,
    ui: true,
  });
});

test("list and search ignore limits that are neither complete nor safe integers", () => {
  for (const value of ["4icons", "2.5", "1e3", "9007199254740992"]) {
    assert.equal(parseListArgs(["--limit", value]).limit, 50);
    assert.equal(parseSearchArgs(["arrow", `--limit=${value}`]).limit, 20);
  }
  assert.equal(parseSearchArgs(["arrow", "--limit=+3"]).limit, 3);
  assert.equal(parseListArgs(["--limit=3", "--limit"]).limit, 3);
});
