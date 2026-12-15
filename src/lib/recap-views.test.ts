import { describe, expect, it } from "vitest";
import { RECAP_VIEWS_HEADSTART, mergeViews, parseGoatCount } from "./recap-views";

describe("mergeViews", () => {
  it("never drops below the headstart", () => {
    expect(mergeViews([null, 19])).toBe(RECAP_VIEWS_HEADSTART);
  });
  it("takes the highest source", () => {
    expect(mergeViews([1200, 900, null])).toBe(1200);
  });
  it("ignores bad numbers", () => {
    expect(mergeViews([Number.NaN, -5])).toBe(RECAP_VIEWS_HEADSTART);
  });
});

describe("parseGoatCount", () => {
  it("reads space grouped counts", () => {
    expect(parseGoatCount("1 101 948")).toBe(1101948);
  });
  it("rejects non strings and junk", () => {
    expect(parseGoatCount(5)).toBeNull();
    expect(parseGoatCount("abc")).toBeNull();
  });
});
