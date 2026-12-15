import { readFileSync } from "node:fs";
import { join } from "node:path";
import { relativeLuminance } from "@/lib/icon-tone";
import { cn } from "@/lib/utils";

/** Obsidian tiles for colourful and light marks, a white tile for near-black ones, so every logo has contrast and depth. */
const OBSIDIAN = "bg-[linear-gradient(145deg,#2a2a31,#0b0b0f)] shadow-[inset_0_1px_0_rgba(255,255,255,0.14),0_18px_36px_-16px_rgba(0,0,0,0.75)]";
const TILE = {
  onLight: "bg-white shadow-[inset_0_1px_0_rgba(255,255,255,1),0_18px_36px_-18px_rgba(10,10,10,0.45)]",
  onDark: OBSIDIAN,
  neutral: OBSIDIAN,
} as const;

const DARK_ART_BELOW = 0.15;
const LIGHT_ART_ABOVE = 0.6;
const COLOR_RE = /#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})\b|(?:fill|stroke)="(white|black)"/g;

function luminanceOf(match: RegExpMatchArray): number | null {
  if (match[2]) return match[2] === "white" ? 1 : 0;
  const hex = match[1];
  return relativeLuminance(hex.length === 3 ? [...hex].map((c) => c + c).join("") : hex);
}

/** Picks a tile the artwork stays readable on, from the colours actually painted in the shipped file. */
/** `preferLight` keeps mid-tone marks on a white tile (for cream cards); only light artwork gets a dark tile. */
export function tileFor(src: string, preferLight = false): string {
  let svg = "";
  try {
    svg = readFileSync(join(process.cwd(), "public", src), "utf8");
  } catch {
    return TILE.neutral;
  }
  const lums = [...svg.matchAll(COLOR_RE)].map(luminanceOf).filter((l): l is number => l !== null);
  if (lums.length === 0) return TILE.onLight;
  const mean = lums.reduce((a, b) => a + b, 0) / lums.length;
  if (mean < DARK_ART_BELOW) return TILE.onLight;
  if (mean > LIGHT_ART_ABOVE) return TILE.onDark;
  return preferLight ? TILE.onLight : TILE.neutral;
}

interface LogoTileProps {
  src: string;
  alt: string;
  className?: string;
  eager?: boolean;
  /** Use a white tile for mid-tone marks, for cards that already sit on a light surface. */
  preferLight?: boolean;
}

export function LogoTile({ src, alt, className, eager = false, preferLight = false }: LogoTileProps) {
  return (
    <div className={cn("flex items-center justify-center rounded-2xl p-5", tileFor(src, preferLight), className)}>
      <img src={src} alt={alt} className="h-full w-full object-contain drop-shadow-[0_5px_12px_rgba(0,0,0,0.45)]" loading={eager ? "eager" : "lazy"} />
    </div>
  );
}
