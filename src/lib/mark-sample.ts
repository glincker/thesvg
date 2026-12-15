import { getAllIcons } from "@/lib/icons";

const FALLBACK = "8a8a8a";
const SAMPLE_STEP = 7;

function hex6(raw: string | undefined): string {
  const h = (raw ?? "").replace("#", "").toLowerCase();
  if (/^[0-9a-f]{6}$/.test(h)) return h;
  if (/^[0-9a-f]{3}$/.test(h)) return [...h].map((c) => c + c).join("");
  return FALLBACK;
}

/** A thin sample of brand colours, six hex characters each, to paint the theSVG mark out of dots. */
export function getMarkHexes(): string {
  return getAllIcons()
    .filter((_, i) => i % SAMPLE_STEP === 0)
    .map((icon) => hex6(icon.hex))
    .join("");
}
