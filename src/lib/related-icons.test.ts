import { describe, expect, it } from "vitest";
import type { IconEntry } from "@/lib/icons";
import { createRelatedIndex, RELATED_ICONS_LIMIT } from "@/lib/related-icons";

function icon(slug: string, categories: string[], extra: Partial<IconEntry> = {}): IconEntry {
  return {
    slug,
    title: slug,
    aliases: [],
    hex: "000",
    categories,
    variants: { default: `/icons/${slug}/default.svg` },
    license: "CC0-1.0",
    collection: "brands",
    ...extra,
  };
}

const library = [
  icon("acer", ["Hardware"]),
  icon("apple", ["Hardware"]),
  icon("apple-music", ["Music"], { family: "apple" }),
  icon("safari", ["Browser"], { family: "apple" }),
  icon("nvidia", ["Hardware"]),
  icon("new-balance", ["Fashion"]),
  icon("new-relic", ["Monitoring"]),
  icon("gmail", ["Email"]),
  icon("gmail-2026", ["Email"], { supersedes: "gmail" }),
  icon("outlook", ["Email"]),
  icon("nocat", []),
  icon("aws-lambda", ["Compute"], { collection: "aws" }),
  icon("aws-ec2", ["Compute"], { collection: "aws" }),
  icon("gcp-run", ["Compute"], { collection: "gcp" }),
];
const related = createRelatedIndex(library, ["nvidia"]);
const slugs = (slug: string, exclude?: string[]) =>
  related(library.find((i) => i.slug === slug)!, exclude).map((i) => i.slug);

describe("related icons", () => {
  it("puts a brand's own products first, then well known peers", () => {
    expect(slugs("apple").slice(0, 4)).toEqual(["apple-music", "safari", "nvidia", "acer"]);
  });

  it("skips excluded slugs and never lists the icon itself", () => {
    const out = slugs("apple", ["safari"]);
    expect(out).not.toContain("safari");
    expect(out).not.toContain("apple");
  });

  it("ignores a shared word with nothing else in common", () => {
    expect(slugs("new-balance")[0]).not.toBe("new-relic");
  });

  it("drops superseded versions", () => {
    expect(slugs("outlook")).toContain("gmail-2026");
    expect(slugs("outlook")).not.toContain("gmail");
  });

  it("keeps cloud collections to themselves", () => {
    expect(slugs("aws-lambda")).toEqual(["aws-ec2"]);
  });

  it("falls back to popular icons and respects the limit", () => {
    const out = slugs("nocat");
    expect(out[0]).toBe("nvidia");
    expect(out.length).toBeLessThanOrEqual(RELATED_ICONS_LIMIT);
  });
});
