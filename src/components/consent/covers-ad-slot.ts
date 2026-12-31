// Distances from the screen edges, matching the card's classes.
const SIDE = 20;
const TOP = 80;
const BOTTOM = { wide: 20, phone: 96 };
const WIDE = 768;

export type CardSpot = "end" | "start" | "top";

const adRects = () =>
  [...document.querySelectorAll("[data-ad-slot]")].map((slot) => slot.getBoundingClientRect()).filter((ad) => ad.width > 0);

const overlaps = (ad: DOMRect, left: number, top: number, width: number, height: number) =>
  ad.left < left + width && ad.right > left && ad.top < top + height && ad.bottom > top;

/** True when the element sits over an ad where it is now. */
export function coversAd(element: HTMLElement): boolean {
  const { left, top, width, height } = element.getBoundingClientRect();
  return adRects().some((ad) => overlaps(ad, left, top, width, height));
}

/** The first spot, in order of preference, where the card covers no ad. */
export function pickCardSpot(card: HTMLElement): CardSpot {
  const width = card.offsetWidth;
  const height = card.offsetHeight;
  const screenWidth = document.documentElement.clientWidth;
  const wide = screenWidth >= WIDE;
  const rtl = getComputedStyle(card).direction === "rtl";
  const endLeft = wide ? (rtl ? SIDE : screenWidth - SIDE - width) : (screenWidth - width) / 2;
  const startLeft = wide ? (rtl ? screenWidth - SIDE - width : SIDE) : endLeft;
  const bottomTop = window.innerHeight - (wide ? BOTTOM.wide : BOTTOM.phone) - height;
  const ads = adRects();
  const clear = (left: number, top: number) => !ads.some((ad) => overlaps(ad, left, top, width, height));

  if (clear(endLeft, bottomTop)) return "end";
  if (wide && clear(startLeft, bottomTop)) return "start";
  return clear(endLeft, TOP) ? "top" : "end";
}
