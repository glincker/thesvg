/**
 * The whole library as dots: one dot per icon, coloured by its brand colour,
 * moving between four layouts (orbit, time spiral, hue ring, collection clusters).
 */

export interface DotInput {
  hexes: string;
  months: string;
  colls: string;
  collectionNames: string[];
  collectionCounts: number[];
}

export interface DotFrame {
  time: number;
  /** Layout indices to blend: 0 orbit, 1 time spiral, 2 hue ring, 3 collections. */
  from: number;
  to: number;
  morph: number;
  centerX: number;
  centerY: number;
  radius: number;
  /** 0..1 pull toward the centre, used by the black hole hero. */
  pull: number;
  alpha: number;
  limit: number;
  /** Which half of the orbit to draw so a hole can sit between them. */
  half: "all" | "back" | "front";
}

const TAU = Math.PI * 2;
const BUCKET_BITS = 5;
const DOT_SIZE = 1.9;
const DISK_TILT = -0.32;
const DISK_FLATTEN = 0.34;
const GRAY_SAT = 0.14;
const SPIRAL_TURNS = 0.0105;
/** Near-black brand colours would vanish on a dark stage, so they are drawn as a soft grey. */
const DARK_LIFT_BELOW = 70;
const DARK_LIFT_COLOR = "rgb(132, 140, 160)";

const hash = (n: number): number => {
  const x = Math.sin(n * 91.7 + 17.3) * 43758.5453;
  return x - Math.floor(x);
};

export function createDotField(input: DotInput) {
  const count = input.hexes.length / 6;
  const a1 = new Float32Array(count);
  const a2 = new Float32Array(count);
  const hue = new Float32Array(count);
  const sat = new Float32Array(count);
  const coll = new Uint8Array(count);
  const bucketOf = new Uint16Array(count);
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
    bucketOf[i] = key;
    const dark = max < DARK_LIFT_BELOW;
    if (!buckets.has(key)) buckets.set(key, { color: dark ? DARK_LIFT_COLOR : `rgb(${r}, ${g}, ${b})`, ids: [] });
    buckets.get(key)?.ids.push(i);
  }
  const maxCollection = Math.max(...input.collectionCounts, 1);
  const out = { x: 0, y: 0 };

  function layout(kind: number, i: number, time: number, pull: number): void {
    if (kind === 0) {
      const r = (0.16 + 0.84 * a1[i] ** 0.75) * (1 - 0.88 * pull);
      const theta = a2[i] * TAU + (time * 0.32) / (r ** 1.5 + 0.18);
      const x = Math.cos(theta) * r;
      const y = Math.sin(theta) * r * DISK_FLATTEN;
      out.x = x * Math.cos(DISK_TILT) - y * Math.sin(DISK_TILT);
      out.y = x * Math.sin(DISK_TILT) + y * Math.cos(DISK_TILT);
    } else if (kind === 1) {
      const theta = i * SPIRAL_TURNS + time * 0.03;
      const r = 0.05 + 0.95 * Math.sqrt(i / count);
      out.x = Math.cos(theta) * r;
      out.y = Math.sin(theta) * r;
    } else if (kind === 2) {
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

  function draw(ctx: CanvasRenderingContext2D, f: DotFrame): void {
    const n = Math.min(count, f.limit);
    ctx.globalAlpha = f.alpha;
    for (const { color, ids } of buckets.values()) {
      ctx.fillStyle = color;
      for (const i of ids) {
        if (i >= n) continue;
        layout(f.from, i, f.time, f.pull);
        let x = out.x;
        let y = out.y;
        if (f.morph > 0 && f.from !== f.to) {
          layout(f.to, i, f.time, f.pull);
          x += (out.x - x) * f.morph;
          y += (out.y - y) * f.morph;
        }
        if (f.half === "back" && y > 0) continue;
        if (f.half === "front" && y <= 0) continue;
        ctx.fillRect(f.centerX + x * f.radius - DOT_SIZE / 2, f.centerY + y * f.radius - DOT_SIZE / 2, DOT_SIZE, DOT_SIZE);
      }
    }
    ctx.globalAlpha = 1;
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

  return { count, draw, clusterLabels, bucketOf };
}
