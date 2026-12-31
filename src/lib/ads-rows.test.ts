import { describe, expect, it } from "vitest";
import { AD_CELL, adRows } from "./ads-rows";

const items = Array.from({ length: 12 }, (_, i) => i);

describe("adRows", () => {
  it("puts the ad second-to-last in the first row and keeps every item", () => {
    const rows = adRows(items, 6);
    expect(rows[0][4]).toBe(AD_CELL);
    expect(rows.flat().filter((cell) => cell !== AD_CELL)).toEqual(items);
  });

  it("gives the ad its own row on narrow grids", () => {
    expect(adRows(items, 3)[2]).toEqual([AD_CELL]);
  });

  it("can be turned off", () => {
    expect(adRows(items, 6, false).flat()).toEqual(items);
  });

  it("adds nothing to an empty grid", () => {
    expect(adRows([], 6)).toEqual([]);
  });
});
