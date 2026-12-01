import { describe, expect, it } from "vitest";
import { getProvenance, provenanceStatus } from "../provenance";

describe("provenanceStatus", () => {
  it("is official when the brand links its own guidelines", () => {
    expect(provenanceStatus({ collection: "brands", guidelines: "https://x.com/brand" })).toBe("official");
  });

  it("is official for vendor collections without guidelines", () => {
    expect(provenanceStatus({ collection: "aws" })).toBe("official");
  });

  it("is community without guidelines, and always for the community collection", () => {
    expect(provenanceStatus({ collection: "brands" })).toBe("community");
    expect(provenanceStatus({ collection: "community", guidelines: "https://x.com" })).toBe("community");
  });

  it("gives flags no label", () => {
    expect(provenanceStatus({ collection: "flags" })).toBeNull();
  });
});

describe("getProvenance", () => {
  it("omits missing and non-http fields", () => {
    const p = getProvenance({
      collection: "brands",
      url: "javascript:alert(1)",
      license: " ",
      variants: { default: "/a.svg", mono: undefined },
    });
    expect(p.sourceUrl).toBeUndefined();
    expect(p.guidelinesUrl).toBeUndefined();
    expect(p.license).toBeUndefined();
    expect(p.dateAdded).toBeUndefined();
    expect(p.variants).toEqual(["default"]);
  });

  it("passes through present data", () => {
    const p = getProvenance({
      collection: "brands",
      url: "https://github.com/",
      guidelines: "https://brand.github.com/",
      license: "CC0-1.0",
      dateAdded: "2026-03-07",
      variants: { default: "/a.svg", mono: "/b.svg" },
    });
    expect(p.status).toBe("official");
    expect(p.variants).toEqual(["default", "mono"]);
    expect(p.dateAdded).toBe("2026-03-07");
  });
});
