import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const html = readFileSync("out/docs.html", "utf8");
const markup = html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "");
const main = markup.match(/<main\b[^>]*>([\s\S]*?)<\/main>/i)?.[1];

assert.match(main ?? "", /<h1\b/i, "The docs heading must be in the static <main> markup.");
