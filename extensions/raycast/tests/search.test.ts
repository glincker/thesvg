import assert from "node:assert/strict";
import { test } from "node:test";

import { searchIcons } from "../src/api.js";

function brand(slug: string, title: string, aliases: string[] = []) {
  return { slug, title, aliases, categories: ["Software"], variants: { default: `/icons/${slug}/default.svg` }, hex: "181717" };
}

test("quick copy takes the exact brand ahead of partial matches", async (t) => {
  const rows = [
    brand("azure-azure-openai", "Azure OpenAI"),
    brand("create-react-app", "Create React App"),
    brand("openai", "OpenAI"),
    brand("react", "React"),
    brand("v0-vercel", "v0 by Vercel"),
    brand("vercel", "Vercel"),
  ];
  t.mock.method(globalThis, "fetch", async () => new Response(JSON.stringify(rows)));

  for (const slug of ["openai", "react", "vercel"]) {
    const result = await searchIcons(slug, "Software", 1);
    assert.equal(result.icons[0]?.slug, slug);
  }
  const browse = await searchIcons(undefined, undefined, 1);
  assert.equal(browse.icons[0]?.slug, "azure-azure-openai");
});
