import { describe, expect, it } from "vitest";
import { formatStarCount, formatStarCountExact, parseStarCount } from "../github-stars";

describe("formatStarCount", () => {
  it("leaves small numbers alone", () => {
    expect(formatStarCount(0)).toBe("0");
    expect(formatStarCount(987)).toBe("987");
  });

  it("abbreviates thousands with one decimal below 10k", () => {
    expect(formatStarCount(1000)).toBe("1k");
    expect(formatStarCount(1234)).toBe("1.2k");
    expect(formatStarCount(9999)).toBe("10k");
    expect(formatStarCount(3081)).toBe("3.1k");
    expect(formatStarCount(3049)).toBe("3k");
  });

  it("drops the decimal from 10k up", () => {
    expect(formatStarCount(12_345)).toBe("12k");
    expect(formatStarCount(999_499)).toBe("999k");
    expect(formatStarCount(999_999)).toBe("1m");
  });

  it("handles millions and bad input", () => {
    expect(formatStarCount(1_250_000)).toBe("1.3m");
    expect(formatStarCount(-1)).toBe("");
    expect(formatStarCount(Number.NaN)).toBe("");
  });
});

describe("parseStarCount", () => {
  it("reads stargazers_count", () => {
    expect(parseStarCount({ stargazers_count: 4210 })).toBe(4210);
  });

  it("rejects anything else", () => {
    expect(parseStarCount(null)).toBeNull();
    expect(parseStarCount({})).toBeNull();
    expect(parseStarCount({ stargazers_count: "12" })).toBeNull();
    expect(parseStarCount({ stargazers_count: -3 })).toBeNull();
  });
});

describe("formatStarCountExact", () => {
  it("adds thousands separators", () => {
    expect(formatStarCountExact(3081)).toBe("3,081");
    expect(formatStarCountExact(987)).toBe("987");
    expect(formatStarCountExact(-1)).toBe("");
  });
});
