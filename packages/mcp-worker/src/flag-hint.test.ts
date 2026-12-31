import { describe, it, expect } from "vitest";
import { flagCode, flagHintLines } from "./flag-hint";

describe("flagCode and flagHintLines", () => {
  it("returns the code and hint for valid flag slugs", () => {
    expect(flagCode("flag-de")).toBe("de");
    expect(flagCode("flag-gb-sct")).toBe("gb-sct");
    const text = flagHintLines(["github", "flag-de"]).join("\n");
    expect(text).toContain("pnpm add @thesvg/flags");
    expect(text).toContain('import { FlagDe } from "@thesvg/flags/react/de"');
    expect(flagHintLines(["github"])).toEqual([]);
  });

  it("rejects malformed flag slugs without throwing", () => {
    for (const slug of ["flag-", "flag-us-", "flag--us", "flag-us--ca"]) {
      expect(flagCode(slug)).toBeUndefined();
      expect(flagHintLines([slug])).toEqual([]);
    }
    const text = flagHintLines(["flag-us--ca", "flag-de"]).join("\n");
    expect(text).toContain('import { FlagDe } from "@thesvg/flags/react/de"');
  });
});
