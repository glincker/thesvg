import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import icons from "@/data/icons.json";
import { variantUrl, SITE_ORIGIN } from "@/lib/variant-url";

interface Row {
  slug: string;
  variants: Record<string, string | undefined>;
}
const rows = icons as unknown as Row[];
const PUBLIC = join(process.cwd(), "public");

describe("variantUrl", () => {
  it("points every variant of every icon at a file that exists", () => {
    let checked = 0;
    const missing: string[] = [];
    for (const icon of rows) {
      for (const key of Object.keys(icon.variants)) {
        const url = variantUrl(icon, key);
        checked++;
        if (!existsSync(join(PUBLIC, new URL(url).pathname))) missing.push(`${icon.slug}/${key}`);
      }
    }
    expect(missing.slice(0, 10)).toEqual([]);
    expect(checked).toBeGreaterThan(14000);
  });

  it("resolves the reported cases", () => {
    const by = (s: string) => rows.find((r) => r.slug === s)!;
    expect(variantUrl(by("glinr"), "wordmarkDark")).toBe(`${SITE_ORIGIN}/icons/glinr/wordmark-dark.svg`);
    expect(variantUrl(by("antgroup"), "default")).toMatch(/\/icons\/antgroup\/color\.svg$/);
    expect(variantUrl(by("nidr-token"), "mono")).toMatch(/\/icons\/nidr-token\/white\.svg$/);
  });

  it("does not use the naive slug/key pattern in the icon page JSON-LD", () => {
    const src = readFileSync(join(process.cwd(), "src/app/icon/[slug]/page.tsx"), "utf-8");
    expect(src).not.toMatch(/\$\{CDN_BASE\}\/\$\{slug\}\/\$\{v\}\.svg/);
    expect(src).toContain("variantCdnUrl(icon, v)");
  });
});
