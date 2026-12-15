/**
 * The whole library as dots: one dot per icon, coloured by its brand colour,
 * moving between layouts: a scattered cloud, the theSVG mark, a time spiral,
 * a hue ring and collection clusters.
 */

export interface DotInput {
  hexes: string;
  months: string;
  colls: string;
  collectionNames: string[];
  collectionCounts: number[];
}

export type Layout = "cloud" | "mark" | "spiral" | "ring" | "clusters";

export interface DotFrame {
  time: number;
  from: Layout;
  to: Layout;
  morph: number;
  centerX: number;
  centerY: number;
  radius: number;
  alpha: number;
  limit: number;
}

const TAU = Math.PI * 2;
const BUCKET_BITS = 5;
const DOT_SIZE = 1.9;
const GRAY_SAT = 0.14;
const SPIRAL_TURNS = 0.0105;
/** Near-black brand colours would vanish on a dark stage, so they are drawn as a soft grey. */
const DARK_LIFT_BELOW = 70;
const DARK_LIFT_COLOR = "rgb(132, 140, 160)";
/** The theSVG mark: two rounded squares, a filled one in front of an outlined one. */
const MARK_HALF = 0.44;
const MARK_OFFSET = 0.125;
const MARK_FILL_SHARE = 0.55;
const MARK_RING_DEPTH = 0.16;

const hash = (n: number): number => {
  const x = Math.sin(n * 91.7 + 17.3) * 43758.5453;
  return x - Math.floor(x);
};
const superellipse = (theta: number): [number, number] => [Math.sign(Math.cos(theta)) * Math.abs(Math.cos(theta)) ** 0.5, Math.sign(Math.sin(theta)) * Math.abs(Math.sin(theta)) ** 0.5];

export function createDotField(input: DotInput) {
  const count = input.hexes.length / 6;
  const a1 = new Float32Array(count);
  const a2 = new Float32Array(count);
  const hue = new Float32Array(count);
  const sat = new Float32Array(count);
  const coll = new Uint8Array(count);
  const buckets = new Map<number, { color: string; ids: number[] }>();

  for (let i = 0; i < count; i++) {
    a1[i] = hash(i);
    a2[i] = hash(i + 7919);
    coll[i] = Number(input.colls[i]);
    const r = parseInt(input.hexes.slice(i * 6, i * 6 + 2), 16);
    const g = parseInt(input.hexes.slice(i * 6 + 2, i * 6 + 4), 16);
    const b = parseInt(input.hexes.slice(i * 6 + 4, i * 6 + 6), 16);
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const d = max - min;
    sat[i] = max === 0 ? 0 : d / max;
    let h = 0;
    if (d > 0) {
      if (max === r) h = ((g - b) / d) % 6;
      else if (max === g) h = (b - r) / d + 2;
      else h = (r - g) / d + 4;
    }
    hue[i] = ((h * 60) % 360 + 360) % 360;
    const shift = 8 - BUCKET_BITS;
    const key = ((r >> shift) << (BUCKET_BITS * 2)) | ((g >> shift) << BUCKET_BITS) | (b >> shift);
    const dark = max < DARK_LIFT_BELOW;
    if (!buckets.has(key)) buckets.set(key, { color: dark ? DARK_LIFT_COLOR : `rgb(${r}, ${g}, ${b})`, ids: [] });
    buckets.get(key)?.ids.push(i);
  }
  const maxCollection = Math.max(...input.collectionCounts, 1);
  const out = { x: 0, y: 0 };

  function layout(kind: Layout, i: number, time: number): void {
    if (kind === "cloud") {
      const r = 0.45 + 1.7 * a1[i];
      const theta = a2[i] * TAU + time * 0.05 * (a1[i] - 0.5);
      out.x = Math.cos(theta) * r * 1.5;
      out.y = Math.sin(theta) * r * 0.9;
    } else if (kind === "mark") {
      const theta = a2[i] * TAU;
      const [sx, sy] = superellipse(theta);
      if (a1[i] < MARK_FILL_SHARE) {
        const rho = Math.sqrt(a1[i] / MARK_FILL_SHARE);
        out.x = MARK_OFFSET + MARK_HALF * rho * sx;
        out.y = MARK_OFFSET + MARK_HALF * rho * sy;
      } else {
        const depth = (a1[i] - MARK_FILL_SHARE) / (1 - MARK_FILL_SHARE);
        const rho = 1 - MARK_RING_DEPTH * depth;
        out.x = -MARK_OFFSET + MARK_HALF * rho * sx;
        out.y = -MARK_OFFSET + MARK_HALF * rho * sy;
      }
    } else if (kind === "spiral") {
      const theta = i * SPIRAL_TURNS + time * 0.03;
      const r = 0.05 + 0.95 * Math.sqrt(i / count);
      out.x = Math.cos(theta) * r;
      out.y = Math.sin(theta) * r;
    } else if (kind === "ring") {
      if (sat[i] < GRAY_SAT) {
        const r = 0.4 * Math.sqrt(a1[i]);
        out.x = Math.cos(a2[i] * TAU) * r;
        out.y = Math.sin(a2[i] * TAU) * r;
      } else {
        const theta = (hue[i] / 360) * TAU - Math.PI / 2 + time * 0.02;
        const r = 0.62 + 0.24 * (a1[i] - 0.5);
        out.x = Math.cos(theta) * r;
        out.y = Math.sin(theta) * r;
      }
    } else {
      const c = coll[i];
      const total = input.collectionNames.length;
      const phi = (c / total) * TAU - Math.PI / 2;
      const spread = 0.05 + 0.13 * Math.sqrt(input.collectionCounts[c] / maxCollection);
      const rho = spread * Math.sqrt(a1[i]);
      const alpha = a2[i] * TAU * 7.3;
      out.x = Math.cos(phi) * 0.6 + Math.cos(alpha) * rho;
      out.y = Math.sin(phi) * 0.6 + Math.sin(alpha) * rho;
    }
  }

  function place(f: DotFrame, i: number): void {
    layout(f.from, i, f.time);
    if (f.morph > 0 && f.from !== f.to) {
      const x = out.x;
      const y = out.y;
      layout(f.to, i, f.time);
      out.x = x + (out.x - x) * f.morph;
      out.y = y + (out.y - y) * f.morph;
    }
  }

  function draw(ctx: CanvasRenderingContext2D, f: DotFrame): void {
    const n = Math.min(count, f.limit);
    ctx.globalAlpha = f.alpha;
    for (const { color, ids } of buckets.values()) {
      ctx.fillStyle = color;
      for (const i of ids) {
        if (i >= n) continue;
        place(f, i);
        ctx.fillRect(f.centerX + out.x * f.radius - DOT_SIZE / 2, f.centerY + out.y * f.radius - DOT_SIZE / 2, DOT_SIZE, DOT_SIZE);
      }
    }
    ctx.globalAlpha = 1;
  }

  /** Screen position of one dot in the given frame, so a specific icon can be highlighted. */
  function locate(f: DotFrame, i: number): { x: number; y: number } {
    place(f, i);
    return { x: f.centerX + out.x * f.radius, y: f.centerY + out.y * f.radius };
  }

  /** Collection label positions for the cluster layout, in unit coordinates. */
  function clusterLabels(): { name: string; count: number; x: number; y: number }[] {
    const total = input.collectionNames.length;
    return input.collectionNames.map((name, c) => {
      const phi = (c / total) * TAU - Math.PI / 2;
      const spread = 0.05 + 0.13 * Math.sqrt(input.collectionCounts[c] / maxCollection);
      return { name, count: input.collectionCounts[c], x: Math.cos(phi) * 0.6, y: Math.sin(phi) * 0.6 + spread + 0.05 };
    });
  }

  return { count, draw, locate, clusterLabels };
}
