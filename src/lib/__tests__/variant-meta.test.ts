import { describe, expect, it } from "vitest";
import { existsSync, readFileSync } from "fs";
import { join } from "path";
import { applyVariantArtworkTypes, buildVariantMeta, parseSvgMeta, type VariantMeta } from "../variant-meta";
import icons from "../../data/icons.json";
import { variantArtworkTypes } from "../../data/variant-artwork-types";

const svg = (attrs: string) => `<svg xmlns="http://www.w3.org/2000/svg" ${attrs}><path d="M0 0"/></svg>`;

describe("parseSvgMeta", () => {
  it("reads the root svg after a DOCTYPE with an internal subset", () => {
    const doc = '<!DOCTYPE svg [<!ELEMENT svg ANY>]><svg viewBox="0 0 24 24"></svg>';
    expect(parseSvgMeta(doc)).toMatchObject({ width: 24, height: 24 });
  });

  it("parses a plain viewBox", () => {
    expect(parseSvgMeta(svg('viewBox="0 0 24 24"'))).toEqual({
      width: 24,
      height: 24,
      viewBox: "0 0 24 24",
      aspectRatio: 1,
    });
  });

  it("accepts commas and mixed separators, keeps decimals", () => {
    const m = parseSvgMeta(svg('viewBox="0,0,249.1, 100.5"'));
    expect(m).toMatchObject({ width: 249.1, height: 100.5, viewBox: "0 0 249.1 100.5" });
  });

  it("uses width and height, not the origin", () => {
    expect(parseSvgMeta(svg('viewBox="-10 -5 20 10"'))).toMatchObject({ width: 20, height: 10, aspectRatio: 2 });
  });

  it("falls back to numeric width/height when viewBox is missing", () => {
    expect(parseSvgMeta(svg('width="512" height="139px"'))).toMatchObject({
      width: 512,
      height: 139,
      viewBox: "0 0 512 139",
    });
  });

  it("accepts scientific notation in viewBox and explicit dimensions", () => {
    expect(parseSvgMeta(svg('viewBox="0 -1e1 5.12e2 1.39e2"'))).toMatchObject({
      width: 512,
      height: 139,
      viewBox: "0 -1e1 5.12e2 1.39e2",
    });
    expect(parseSvgMeta(svg('width="5.12e2" height="1.39e2px"'))).toMatchObject({
      width: 512,
      height: 139,
      viewBox: "0 0 512 139",
    });
  });

  it("rejects zero, negative, short and non-numeric viewBoxes", () => {
    expect(parseSvgMeta(svg('viewBox="0 0 0 10"'))).toBeNull();
    expect(parseSvgMeta(svg('viewBox="0 0 -4 10"'))).toBeNull();
    expect(parseSvgMeta(svg('viewBox="0 0 24"'))).toBeNull();
    expect(parseSvgMeta(svg('viewBox="0 0 a b"'))).toBeNull();
  });

  it("ignores percentage widths and prefers viewBox", () => {
    expect(parseSvgMeta(svg('width="100%" height="100%"'))).toBeNull();
    expect(parseSvgMeta(svg('width="100%" height="100%" viewBox="0 0 10 20"'))).toMatchObject({
      width: 10,
      height: 20,
    });
  });

  it("skips prolog and comments before the root", () => {
    const doc = `<?xml version="1.0"?><!-- <svg viewBox="0 0 1 1"> --><svg viewBox='0 0 8 4'></svg>`;
    expect(parseSvgMeta(doc)).toMatchObject({ width: 8, height: 4, aspectRatio: 2 });
  });

  it("does not mistake data-viewBox for viewBox", () => {
    expect(parseSvgMeta(svg('data-viewBox="0 0 5 5"'))).toBeNull();
  });

  it("reads a viewBox after a quoted greater-than sign", () => {
    expect(parseSvgMeta(svg('aria-label="width > height" viewBox="0 0 12 6"')))
      .toMatchObject({ width: 12, height: 6 });
  });

  it.each(["data-example", "données"])("ignores viewBox text inside %s", (name) => {
    expect(parseSvgMeta(svg(`${name}='example viewBox="0 0 1 1"' viewBox="0 0 12 6"`)))
      .toMatchObject({ width: 12, height: 6 });
  });

  it.each(["0,,0,24,24", "0 0 0x18 24"])("rejects invalid SVG viewBox %s", (viewBox) => {
    expect(parseSvgMeta(svg(`viewBox="${viewBox}"`))).toBeNull();
  });

  it("returns null for non-svg input", () => {
    expect(parseSvgMeta("<html></html>")).toBeNull();
    expect(parseSvgMeta(`<html>${svg('viewBox="0 0 24 24"')}</html>`)).toBeNull();
  });

  it("rounds aspectRatio to 3 decimals", () => {
    expect(parseSvgMeta(svg('viewBox="0 0 512 139"'))?.aspectRatio).toBe(3.683);
    expect(parseSvgMeta(svg('viewBox="0 0 256 222"'))?.aspectRatio).toBe(1.153);
    expect(parseSvgMeta(svg('viewBox="0 0 262 52"'))?.aspectRatio).toBe(5.038);
  });
});

describe("buildVariantMeta", () => {
  const files: Record<string, string> = {
    "/a/default.svg": svg('viewBox="0 0 10 10"'),
    "/a/wordmark.svg": svg('viewBox="0 0 30 10"'),
    "/a/bad.svg": svg('width="50%"'),
  };
  const read = (p: string) => files[p] ?? null;

  it("is deterministic and follows variant key order", () => {
    const variants = { wordmark: "/a/wordmark.svg", default: "/a/default.svg" };
    const a = buildVariantMeta(variants, read);
    expect(JSON.stringify(a)).toBe(JSON.stringify(buildVariantMeta(variants, read)));
    expect(Object.keys(a.meta)).toEqual(["wordmark", "default"]);
  });

  it("reports skipped paths and ignores empty variants", () => {
    const r = buildVariantMeta(
      { default: "/a/default.svg", bad: "/a/bad.svg", gone: "/a/none.svg", off: undefined },
      read,
    );
    expect(Object.keys(r.meta)).toEqual(["default"]);
    expect(r.skipped).toEqual(["/a/bad.svg", "/a/none.svg"]);
  });

  it("publishes mapped paths when variant keys differ from filenames", () => {
    const { meta } = buildVariantMeta({ default: "/a/wordmark.svg" }, read);
    expect(meta.default).toMatchObject({ path: "/a/wordmark.svg", width: 30, height: 10 });
  });
});

describe("applyVariantArtworkTypes", () => {
  it("leaves unreviewed variants without an artwork type", () => {
    const square = { width: 24, height: 24, viewBox: "0 0 24 24", aspectRatio: 1 };
    const meta = { example: { default: { ...square }, wordmark: { ...square } } };

    applyVariantArtworkTypes(meta, { example: { default: "symbol" } });

    expect(meta.example.wordmark).toEqual(square);
  });

  it.each([
    ["missing", "default"],
    ["example", "missing"],
  ])("rejects a curated entry for %s/%s without dimensions", (slug, variant) => {
    const meta = {
      example: { default: { width: 24, height: 24, viewBox: "0 0 24 24", aspectRatio: 1 } },
    };
    expect(() => applyVariantArtworkTypes(meta, { [slug]: { [variant]: "symbol" } }))
      .toThrow(`${slug}/${variant}`);
  });
});

describe("real registry", () => {
  it("every variant file yields meta", () => {
    const root = join(__dirname, "../../../public");
    let total = 0;
    const skipped: string[] = [];
    const meta: Record<string, Record<string, VariantMeta>> = {};
    for (const icon of icons as { slug: string; variants: Record<string, string | undefined> }[]) {
      const r = buildVariantMeta(icon.variants, (p) => {
        const f = join(root, p);
        return existsSync(f) ? readFileSync(f, "utf-8") : null;
      });
      for (const [key, variant] of Object.entries(r.meta)) {
        expect(variant.path).toBe(icon.variants[key]);
      }
      meta[icon.slug] = r.meta;
      total += Object.keys(r.meta).length;
      skipped.push(...r.skipped);
    }
    process.stdout.write(`variant-meta: ${total} variants, ${skipped.length} skipped ${skipped.slice(0, 5).join(",")}\n`);
    expect(skipped).toEqual([]);
    expect(total).toBeGreaterThan(14000);

    applyVariantArtworkTypes(meta, variantArtworkTypes);
    expect(meta.coinbase.default.artworkType).toBe("symbol");
    expect(meta.coinbase.wordmark).toEqual({
      path: "/icons/coinbase/wordmark.svg",
      width: 24,
      height: 24,
      viewBox: "0 0 24 24",
      aspectRatio: 1,
      artworkType: "wordmark",
    });
    expect(meta.stripe.default.artworkType).toBe("wordmark");
    expect(meta.thesvg.wordmark.artworkType).toBe("combination");
  }, 60000);
});
