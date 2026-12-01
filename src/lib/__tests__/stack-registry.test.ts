import { readFileSync } from "node:fs";
import { describe, it, expect } from "vitest";
import { getAllIcons } from "../icons";
import { parseStackInput } from "../stack-parse";
import { buildStackIndex, matchStack } from "../stack-match";

// Guards the matcher against the real registry, not just fixtures.
describe("stack matching against the live registry", () => {
  const index = buildStackIndex(getAllIcons());

  it("resolves well known tooling to the expected slugs", () => {
    const result = matchStack(index, ["next", "react-dom", "@vercel/analytics", "typescript", "@types/node", "eslint-config-next"]);
    const slugs = result.matches.map((m) => m.icon.slug);
    expect(slugs).toEqual(expect.arrayContaining(["nextjs", "react", "vercel", "typescript", "nodedotjs", "eslint"]));
    expect(result.unmatched).toEqual([]);
  });

  it("matches most of this repo's own package.json", () => {
    const pkg = readFileSync(new URL("../../../package.json", import.meta.url), "utf8");
    const parsed = parseStackInput(pkg);
    const result = matchStack(index, parsed.names);
    expect(result.matchedNames / parsed.names.length).toBeGreaterThan(0.4);
  });
});
