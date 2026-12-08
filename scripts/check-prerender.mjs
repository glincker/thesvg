import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const html = readFileSync("out/docs.html", "utf8");
const markup = html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "");
// React may stream the heading in an HTML segment after the main element.
assert.ok(/<h1\b[^>]*>Docs &amp; Guides<\/h1>/.test(markup), "The docs heading must be in the static HTML.");
