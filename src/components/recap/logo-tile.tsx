import { readFileSync } from "node:fs";
import { join } from "node:path";
import { relativeLuminance } from "@/lib/icon-tone";
import { cn } from "@/lib/utils";

const TILE = {
  onLight: "bg-white",
  onDark: "bg-zinc-900",
  neutral: "bg-zinc-100 dark:bg-zinc-800",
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
export function tileFor(src: string): string {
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
  return TILE.neutral;
}

interface LogoTileProps {
  src: string;
  alt: string;
  className?: string;
  eager?: boolean;
}

export function LogoTile({ src, alt, className, eager = false }: LogoTileProps) {
  return (
    <div className={cn("flex items-center justify-center rounded-2xl p-5", tileFor(src), className)}>
      <img src={src} alt={alt} className="max-h-full max-w-full object-contain" loading={eager ? "eager" : "lazy"} />
    </div>
  );
}
