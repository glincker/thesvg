// @vitest-environment jsdom
import { describe, expect, it, vi } from "vitest";
import { verticalNeighbor } from "../grid-nav";

function cell(left: number, top: number): HTMLElement {
  const node = document.createElement("button");
  vi.spyOn(node, "getBoundingClientRect").mockReturnValue({ left, top } as DOMRect);
  return node;
}

// Three columns, with the middle cell of the first row taken by an ad.
const grid = [cell(0, 0), cell(200, 0), cell(0, 100), cell(100, 100), cell(200, 100)];

describe("verticalNeighbor", () => {
  it("moves straight down and up", () => {
    expect(verticalNeighbor(grid, grid[0], 1)).toBe(grid[2]);
    expect(verticalNeighbor(grid, grid[4], -1)).toBe(grid[1]);
  });

  it("takes the closest flag when the ad sits above", () => {
    expect([grid[0], grid[1]]).toContain(verticalNeighbor(grid, grid[3], -1));
  });

  it("stays put past the last row", () => {
    expect(verticalNeighbor(grid, grid[2], 1)).toBeNull();
  });
});
