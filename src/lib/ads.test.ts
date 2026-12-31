import { describe, expect, it } from "vitest";
import { carbonScriptUrl } from "./ads";

describe("carbonScriptUrl", () => {
  it("builds the Carbon URL from the zone ids", () => {
    expect(carbonScriptUrl(true, "ABC123", "thesvgorg")).toBe(
      "https://cdn.carbonads.com/carbon.js?serve=ABC123&placement=thesvgorg&format=cover"
    );
    expect(carbonScriptUrl(false, "ABC123", "thesvgorg")).not.toContain("format");
  });

  it("loads nothing when an id is missing or malformed", () => {
    expect(carbonScriptUrl(true, "", "")).toBeNull();
    expect(carbonScriptUrl(true, "ABC123", "")).toBeNull();
    expect(carbonScriptUrl(true, "ABC&serve=OTHER", "thesvgorg")).toBeNull();
  });
});
