// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { coversAd, pickCardSpot } from "./covers-ad-slot";

const box = (left: number, top: number, width: number, height: number) =>
  ({ left, top, width, height, right: left + width, bottom: top + height }) as DOMRect;

function setup(screen: number, ...ads: DOMRect[]): HTMLElement {
  const card = document.createElement("section");
  document.body.append(card);
  for (const ad of ads) {
    const slot = document.createElement("div");
    slot.setAttribute("data-ad-slot", "");
    document.body.append(slot);
    vi.spyOn(slot, "getBoundingClientRect").mockReturnValue(ad);
  }
  vi.spyOn(document.documentElement, "clientWidth", "get").mockReturnValue(screen);
  vi.spyOn(window, "innerHeight", "get").mockReturnValue(768);
  vi.spyOn(card, "offsetWidth", "get").mockReturnValue(358);
  vi.spyOn(card, "offsetHeight", "get").mockReturnValue(248);
  return card;
}

afterEach(() => {
  document.body.innerHTML = "";
  vi.restoreAllMocks();
});

describe("pickCardSpot", () => {
  it("keeps the end corner when the ad is elsewhere", () => {
    expect(pickCardSpot(setup(1366, box(270, 530, 190, 220)))).toBe("end");
  });

  it("changes corner when the ad is under the end one", () => {
    expect(pickCardSpot(setup(1366, box(1100, 530, 190, 220)))).toBe("start");
  });

  it("goes to the top on a phone, which has no second corner", () => {
    expect(pickCardSpot(setup(390, box(100, 500, 180, 220)))).toBe("top");
  });

  it("knows when the pill sits over an ad", () => {
    const pill = setup(390, box(100, 500, 180, 220));
    const rect = vi.spyOn(pill, "getBoundingClientRect").mockReturnValue(box(200, 700, 170, 40));
    expect(coversAd(pill)).toBe(true);
    rect.mockReturnValue(box(200, 730, 170, 40));
    expect(coversAd(pill)).toBe(false);
  });
});
