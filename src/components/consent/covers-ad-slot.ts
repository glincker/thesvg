const GAP = 20;

/** Would the card cover an ad in its usual corner, at the end edge? */
export function coversAdSlot(card: HTMLElement): boolean {
  const { top, bottom } = card.getBoundingClientRect();
  const width = card.offsetWidth;
  const rtl = getComputedStyle(card).direction === "rtl";
  const left = rtl ? GAP : document.documentElement.clientWidth - GAP - width;
  return [...document.querySelectorAll("[data-ad-slot]")].some((slot) => {
    const ad = slot.getBoundingClientRect();
    return ad.width > 0 && ad.left < left + width && ad.right > left && ad.top < bottom && ad.bottom > top;
  });
}
