// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { coversAdSlot } from "./covers-ad-slot";

const box = (left: number, top: number, width: number, height: number) =>
  ({ left, top, width, height, right: left + width, bottom: top + height }) as DOMRect;

function setup(ad: DOMRect): HTMLElement {
  const card = document.createElement("section");
  const slot = document.createElement("div");
  slot.setAttribute("data-ad-slot", "");
  document.body.append(card, slot);
  vi.spyOn(document.documentElement, "clientWidth", "get").mockReturnValue(1366);
  vi.spyOn(card, "offsetWidth", "get").mockReturnValue(384);
  vi.spyOn(card, "getBoundingClientRect").mockReturnValue(box(0, 500, 384, 248));
  vi.spyOn(slot, "getBoundingClientRect").mockReturnValue(ad);
  return card;
}

afterEach(() => {
  document.body.innerHTML = "";
  vi.restoreAllMocks();
});

describe("coversAdSlot", () => {
  it("spots an ad under the end corner", () => {
    expect(coversAdSlot(setup(box(1000, 530, 190, 220)))).toBe(true);
  });

  it("leaves the card alone when the ad is elsewhere", () => {
    expect(coversAdSlot(setup(box(270, 530, 190, 220)))).toBe(false);
  });
});
