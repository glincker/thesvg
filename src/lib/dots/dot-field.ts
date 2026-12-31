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

export type Layout = "cloud" | "mist" | "mark" | "spiral" | "ring" | "clusters" | "sphere" | "helix" | "torus" | "cube" | "star" | "wave" | "vortex" | "knot";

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
  /** 0 holds still, 1 keeps every dot drifting around its home, breathing and shying from the pointer. */
  wobble: number;
  /** Pointer in the same unit space as the layouts, or null when there is none. */
  pointer: { x: number; y: number } | null;
  /** Draw near-black brand colours as a soft grey so they stay visible on a dark stage. */
  lift: boolean;
  /** Skip the wind, wave and meander terms to save work on slow machines. The river still flows. */
  calm?: boolean;
}

const TAU = Math.PI * 2;
const BUCKET_BITS = 5;
const DOT_MIN = 1.7;
const DOT_VARIANCE = 1.7;
const HALO_SHARE = 0.9;
const HALO_SPRITE = 64;
const HALO_PX = 17;
const BREATH_SECONDS = 6;
const DRIFT_AMPLITUDE = 0.004;
const DRIFT_VARIANCE = 0.012;
const POINTER_RADIUS = 0.2;
const POINTER_PUSH = 0.1;
const GRAY_SAT = 0.14;
const MIST_REACH = 1.2;
const SPIRAL_TURNS = 0.0105;
/** On a dark stage every brand colour is lifted to a luminous version of itself, and greys become warm cream. */
const LIFT_MIN_LIGHTNESS = 0.6;
const LIFT_GRAY_SATURATION = 0.16;
function liftColor(r: number, g: number, b: number): string {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  const d = max - min;
  const sat = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
  if (sat < LIFT_GRAY_SATURATION) return "rgba(251, 248, 244, 0.78)";
  let h = 0;
  if (max === rn) h = (((gn - bn) / d) % 6) * 60;
  else if (max === gn) h = ((bn - rn) / d + 2) * 60;
  else h = ((rn - gn) / d + 4) * 60;
  return `hsl(${((h % 360) + 360) % 360} ${Math.round(Math.min(1, sat * 1.1) * 100)}% ${Math.round(Math.max(l, LIFT_MIN_LIGHTNESS) * 100)}%)`;
}
/**
 * The current theSVG mark on its 24 unit grid: two rounded squares merged into one outline, with a sharp
 * orange square where they overlap. Same path as public/icons/thesvg/default.svg.
 */
export const MARK_PATH = "M3 5 A2 2 0 0 1 5 3 L15 3 A2 2 0 0 1 17 5 L17 7 L19 7 A2 2 0 0 1 21 9 L21 19 A2 2 0 0 1 19 21 L9 21 A2 2 0 0 1 7 19 L7 17 L5 17 A2 2 0 0 1 3 15 Z";
const MARK_CENTER = 12;
const MARK_STROKE = 1.75;
const MARK_CORE_FROM = 7;
const MARK_CORE_SIZE = 10;
const MARK_UNIT = 0.5 / 9;
const MARK_FILL_SHARE = 0.42;
const MARK_OUTLINE_POINTS = 720;
/** Laps of the outline per second: the strip around the logo circulates slowly, about one lap every 45 seconds. */
const MARK_FLOW_SPEED = 0.022;
/** The outline strip is split into colour families, each owning an arc sized by how many icons share that colour. */
const HUE_GROUPS = 9;
const GROUP_GAP = 0.004;
/** Nearly rigid flow so each colour group stays together for the whole lap. */
const MARK_SHEAR = 0.06;
const MARK_PACE_SPREAD = 0.015;
/** Share of outline dots that stay put, so the logo keeps its shape while the rest flow around it. */
const ANCHOR_SHARE = 0.38;
const CORE_EMBER_SHARE = 0.82;
const EMBERS: ReadonlyArray<readonly [number, number, number]> = [
  [249, 115, 22],
  [251, 146, 60],
  [253, 186, 116],
  [255, 237, 213],
  [234, 88, 12],
];
const BEAM_SPEED = 0.35;
const BEAM_SHARPNESS = 5;
/** Slow, never-repeating variation: sines at incommensurate rates, so no two laps are exactly alike. */
const GOLDEN = 1.6180339887;
const WIND_AMPLITUDE = 0.006;
const WAVE_AMPLITUDE = 0.01;
const WAVE_COUNT = 3;
const WAVE_SPEED = 0.35;
const MEANDER_AMPLITUDE = 0.12;

type Pt = [number, number];
const arc = (cx: number, cy: number, from: number, to: number, steps = 8): Pt[] =>
  Array.from({ length: steps + 1 }, (_, i) => {
    const a = ((from + ((to - from) * i) / steps) * Math.PI) / 180;
    return [cx + 2 * Math.cos(a), cy + 2 * Math.sin(a)] as Pt;
  });
/** The outline of the mark as a closed polyline, so dots can be spread evenly along it. */
const OUTLINE: Pt[] = [
  ...arc(5, 5, 180, 270), [15, 3] as Pt, ...arc(15, 5, 270, 360), [17, 7] as Pt, [19, 7] as Pt,
  ...arc(19, 9, 270, 360), [21, 19] as Pt, ...arc(19, 19, 0, 90), [9, 21] as Pt, ...arc(9, 19, 90, 180),
  [7, 17] as Pt, [5, 17] as Pt, ...arc(5, 15, 90, 180),
];
const OUTLINE_LENGTHS = OUTLINE.map((p, i) => Math.hypot(OUTLINE[(i + 1) % OUTLINE.length][0] - p[0], OUTLINE[(i + 1) % OUTLINE.length][1] - p[1]));
const OUTLINE_TOTAL = OUTLINE_LENGTHS.reduce((n, l) => n + l, 0);
const OUTLINE_EVEN: Pt[] = Array.from({ length: MARK_OUTLINE_POINTS }, (_, k) => {
  let d = (k / MARK_OUTLINE_POINTS) * OUTLINE_TOTAL;
  let i = 0;
  while (d > OUTLINE_LENGTHS[i]) {
    d -= OUTLINE_LENGTHS[i];
    i++;
  }
  const a = OUTLINE[i];
  const b = OUTLINE[(i + 1) % OUTLINE.length];
  const t = OUTLINE_LENGTHS[i] === 0 ? 0 : d / OUTLINE_LENGTHS[i];
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t] as Pt;
});

/** A point on the mark outline in layout units, for u from 0 to 1 once around. */
export function markOutlineAt(u: number): Pt {
  const [x, y] = OUTLINE_EVEN[Math.floor((((u % 1) + 1) % 1) * MARK_OUTLINE_POINTS) % MARK_OUTLINE_POINTS];
  return [(x - MARK_CENTER) * MARK_UNIT, (y - MARK_CENTER) * MARK_UNIT];
}

/** A point of the mark in layout units, from two independent random numbers: the core square or the outline band. */
/** Pulls a 0..1 sample toward 0.5 so density peaks in the middle and thins to a soft edge. */
function soften(t: number): number {
  const c = (t - 0.5) * 2;
  return 0.5 + 0.5 * Math.sign(c) * Math.abs(c) ** 1.3;
}

export function markPoint(r1: number, r2: number, r3: number = (r2 * 977) % 1): Pt {
  if (r1 < MARK_FILL_SHARE) {
    // Dense in the middle and feathered at the edges, so the core glows like an orb instead of a flat square.
    const u = soften(r1 / MARK_FILL_SHARE);
    const v = soften(r2);
    return [(MARK_CORE_FROM + MARK_CORE_SIZE * u - MARK_CENTER) * MARK_UNIT, (MARK_CORE_FROM + MARK_CORE_SIZE * v - MARK_CENTER) * MARK_UNIT];
  }
  const [x, y] = OUTLINE_EVEN[Math.min(MARK_OUTLINE_POINTS - 1, Math.floor(r2 * MARK_OUTLINE_POINTS))];
  const jitter = (soften((r1 - MARK_FILL_SHARE) / (1 - MARK_FILL_SHARE)) - 0.5) * 0.9;
  const nx = (soften(r3) - 0.5) * 0.9;
  return [(x - MARK_CENTER + jitter * MARK_STROKE) * MARK_UNIT, (y - MARK_CENTER + nx * MARK_STROKE) * MARK_UNIT];
}

/** Draws the real vector mark (outline and orange core) centred on cx, cy. `radius` matches the dot layouts. */
export function drawMarkVector(ctx: CanvasRenderingContext2D, cx: number, cy: number, radius: number, alpha: number, stroke: string): void {
  const scale = radius * MARK_UNIT;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  ctx.translate(-MARK_CENTER, -MARK_CENTER);
  ctx.globalAlpha = alpha;
  ctx.fillStyle = "#f97316";
  ctx.fillRect(MARK_CORE_FROM, MARK_CORE_FROM, MARK_CORE_SIZE, MARK_CORE_SIZE);
  ctx.lineWidth = MARK_STROKE;
  ctx.lineJoin = "round";
  ctx.strokeStyle = stroke;
  ctx.stroke(new Path2D(MARK_PATH));
  ctx.restore();
}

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
  const buckets = new Map<number, { color: string; lifted: string; ids: number[] }>();
  const haloIds: number[] = [];

  for (let i = 0; i < count; i++) {
    a1[i] = hash(i);
    a2[i] = hash(i + 7919);
    coll[i] = Number(input.colls[i]);
    let r = parseInt(input.hexes.slice(i * 6, i * 6 + 2), 16);
    let g = parseInt(input.hexes.slice(i * 6 + 2, i * 6 + 4), 16);
    let b = parseInt(input.hexes.slice(i * 6 + 4, i * 6 + 6), 16);
    // Most core dots burn in ember tones, so the heart of the mark glows orange while a few brand colours spark through.
    if (a1[i] < MARK_FILL_SHARE && hash(i + 31) < CORE_EMBER_SHARE) {
      [r, g, b] = EMBERS[Math.floor(hash(i + 57) * EMBERS.length)];
    }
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
    if (!buckets.has(key)) buckets.set(key, { color: `rgb(${r}, ${g}, ${b})`, lifted: liftColor(r, g, b), ids: [] });
    buckets.get(key)?.ids.push(i);
    if (a2[i] > HALO_SHARE) haloIds.push(i);
  }
  // Place every outline dot by colour family: same colours sit together, groups are separated by a small gap.
  const bandPos = new Float32Array(count);
  const groups: number[][] = Array.from({ length: HUE_GROUPS + 1 }, () => []);
  for (let i = 0; i < count; i++) {
    if (a1[i] < MARK_FILL_SHARE) continue;
    const g = sat[i] < GRAY_SAT ? HUE_GROUPS : Math.min(HUE_GROUPS - 1, Math.floor(hue[i] / (360 / HUE_GROUPS)));
    groups[g].push(i);
  }
  const bandTotal = groups.reduce((n, g) => n + g.length, 0) || 1;
  const usedGroups = groups.filter((g) => g.length > 0).length;
  const usable = 1 - GROUP_GAP * usedGroups;
  let cursor = 0;
  for (const g of groups) {
    if (g.length === 0) continue;
    g.sort((x, y) => a2[x] - a2[y]);
    const len = (usable * g.length) / bandTotal;
    g.forEach((idx, k) => {
      bandPos[idx] = cursor + (len * (k + 0.5)) / g.length;
    });
    cursor += len + GROUP_GAP;
  }
  const maxCollection = Math.max(...input.collectionCounts, 1);
  const out = { x: 0, y: 0 };
  /** Each visit starts the river at a different point, so the loop is never the same twice. */
  const flowSeed = Math.random() * 900;
  let calm = false;

  function layout(kind: Layout, i: number, time: number): void {
    if (kind === "cloud") {
      const r = 0.45 + 1.7 * a1[i];
      const theta = a2[i] * TAU + time * 0.05 * (a1[i] - 0.5);
      out.x = Math.cos(theta) * r * 1.5;
      out.y = Math.sin(theta) * r * 0.9;
    } else if (kind === "mist") {
      // A small round haze, dense in the middle and thin at the rim, so it has no outline and fits a tight canvas.
      const r = MIST_REACH * a1[i] ** 1.3;
      const theta = a2[i] * TAU + time * 0.08 + r;
      out.x = Math.cos(theta) * r;
      out.y = Math.sin(theta) * r;
    } else if (kind === "mark") {
      const onBand = a1[i] >= MARK_FILL_SHARE;
      // Like a river: the middle of the strip runs fastest, the edges lag, and each dot drifts a little differently.
      const lateral = Math.abs((a1[i] - MARK_FILL_SHARE) / (1 - MARK_FILL_SHARE) - 0.5) * 2;
      const pace = (1 - MARK_SHEAR * lateral) * (1 - MARK_PACE_SPREAD + 2 * MARK_PACE_SPREAD * ((a1[i] * 7) % 1));
      const base = onBand ? bandPos[i] : a2[i];
      let along = base;
      let across = a2[i];
      if (onBand && (a1[i] * 13) % 1 >= ANCHOR_SHARE) {
        const t = time + flowSeed;
        const phase = a2[i] * TAU;
        along += t * MARK_FLOW_SPEED * pace;
        if (!calm) {
        // A slow wind and a travelling compression wave: dots bunch and spread like water over stones.
        along += WIND_AMPLITUDE * Math.sin(TAU * 2 * along + t * 0.17) + WIND_AMPLITUDE * 0.7 * Math.sin(TAU * 3 * along + t * 0.17 * GOLDEN);
        along += WAVE_AMPLITUDE * Math.sin(TAU * WAVE_COUNT * along - t * WAVE_SPEED);
        // The strip meanders: its width breathes a little over time.
        across += MEANDER_AMPLITUDE * Math.sin(t * 0.23 + phase * 1.7) + MEANDER_AMPLITUDE * 0.65 * Math.sin(t * 0.23 * GOLDEN + phase);
        }
        along = ((along % 1) + 1) % 1;
        across = ((across % 1) + 1) % 1;
      }
      const [x, y] = markPoint(a1[i], along, across);
      out.x = x;
      out.y = y;
    } else if (kind === "spiral") {
      const theta = i * SPIRAL_TURNS + time * 0.03;
      const r = 0.05 + 0.95 * Math.sqrt(i / count);
      out.x = Math.cos(theta) * r;
      out.y = Math.sin(theta) * r;
    } else if (kind === "sphere") {
      // A turning globe: points spread evenly over a shell, tilted and spun, with a slow breath.
      const lat = Math.acos(1 - 2 * a1[i]);
      const lon = a2[i] * TAU + time * 0.22;
      const r = 0.82 + 0.03 * Math.sin(time * 0.9 + a2[i] * 9);
      const x3 = Math.sin(lat) * Math.cos(lon);
      const y3 = Math.cos(lat);
      const z3 = Math.sin(lat) * Math.sin(lon);
      const tilt = 0.45;
      out.x = x3 * r;
      out.y = (y3 * Math.cos(tilt) - z3 * Math.sin(tilt)) * r;
    } else if (kind === "helix") {
      // Two interleaved strands climbing a column, like a strand of DNA that slowly turns.
      const along = (a1[i] - 0.5) * 2;
      const strand = hash(i + 4001) < 0.5 ? 0 : Math.PI;
      const ang = along * 7 + strand + time * 0.5;
      out.x = Math.cos(ang) * 0.34 + (a2[i] - 0.5) * 0.05;
      out.y = along * 0.95;
    } else if (kind === "torus") {
      // A glowing ring with thickness, seen at an angle, spinning like a portal.
      const u = a1[i] * TAU + time * 0.3;
      const v = a2[i] * TAU;
      const R = 0.62;
      const r = 0.24;
      const x3 = (R + r * Math.cos(v)) * Math.cos(u);
      const z3 = (R + r * Math.cos(v)) * Math.sin(u);
      const y3 = r * Math.sin(v);
      const tilt = 0.9;
      out.x = x3;
      out.y = y3 * Math.cos(tilt) - z3 * Math.sin(tilt) * 0.55;
    } else if (kind === "cube") {
      // A package: dots over the six faces of a cube that turns on two axes.
      const face = Math.floor(hash(i + 5003) * 6);
      const u = (a1[i] - 0.5) * 2;
      const v = (a2[i] - 0.5) * 2;
      const axis = face % 3;
      const sign = face < 3 ? 1 : -1;
      const p3: [number, number, number] = axis === 0 ? [sign, u, v] : axis === 1 ? [u, sign, v] : [u, v, sign];
      const ay = time * 0.4;
      const ax = 0.55;
      const xr = p3[0] * Math.cos(ay) + p3[2] * Math.sin(ay);
      const zr = -p3[0] * Math.sin(ay) + p3[2] * Math.cos(ay);
      out.x = xr * 0.52;
      out.y = (p3[1] * Math.cos(ax) - zr * Math.sin(ax)) * 0.52;
    } else if (kind === "star") {
      // A five point star that pulses, filled toward the middle.
      const ang = a2[i] * TAU;
      const seg = (ang / TAU) * 10;
      const k = Math.floor(seg);
      const t = seg - k;
      const r0 = k % 2 === 0 ? 0.92 : 0.4;
      const r1 = k % 2 === 0 ? 0.4 : 0.92;
      const a0 = (k / 10) * TAU;
      const a1v = ((k + 1) / 10) * TAU;
      const px = Math.cos(a0) * r0 * (1 - t) + Math.cos(a1v) * r1 * t;
      const py = Math.sin(a0) * r0 * (1 - t) + Math.sin(a1v) * r1 * t;
      const fill = Math.sqrt(a1[i]);
      const spin = time * 0.25;
      const pulse = 1 + 0.04 * Math.sin(time * 1.6);
      const sx = px * fill * pulse;
      const sy = py * fill * pulse;
      out.x = sx * Math.cos(spin) - sy * Math.sin(spin);
      out.y = sx * Math.sin(spin) + sy * Math.cos(spin) - 0.04;
    } else if (kind === "wave") {
      // A ribbon of light rolling across the screen.
      const x = (a1[i] - 0.5) * 2.1;
      out.x = x;
      out.y = Math.sin(x * 3.4 + time * 1.1) * 0.3 + Math.sin(x * 7 - time * 0.8) * 0.08 + (a2[i] - 0.5) * 0.3 * (0.5 + Math.cos(x * 2.2));
    } else if (kind === "vortex") {
      // A funnel of dots spinning down to a point.
      const t = a1[i];
      const r = 0.12 + 0.78 * t;
      const ang = t * 11 + time * 1.2 + a2[i] * 0.5;
      out.x = Math.cos(ang) * r;
      out.y = (t - 0.5) * -1.7 + Math.sin(ang) * r * 0.2;
    } else if (kind === "knot") {
      // A trefoil knot, tube thick and slowly rotating.
      const t = a1[i] * TAU;
      const x3 = Math.sin(t) + 2 * Math.sin(2 * t);
      const y3 = Math.cos(t) - 2 * Math.cos(2 * t);
      const z3 = -Math.sin(3 * t);
      const jx = (a2[i] - 0.5) * 0.35;
      const ay = time * 0.35;
      const xr = (x3 + jx) * Math.cos(ay) + z3 * Math.sin(ay);
      out.x = xr * 0.28;
      out.y = (y3 + (hash(i + 6007) - 0.5) * 0.35) * 0.28;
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
    calm = f.calm === true;
    layout(f.from, i, f.time);
    if (f.morph > 0 && f.from !== f.to) {
      const x = out.x;
      const y = out.y;
      layout(f.to, i, f.time);
      out.x = x + (out.x - x) * f.morph;
      out.y = y + (out.y - y) * f.morph;
    }
    if (f.wobble <= 0) return;
    const breath = 1 + 0.014 * f.wobble * Math.sin((f.time / BREATH_SECONDS) * TAU);
    const speed = 0.35 + a1[i] * 0.9;
    const phase = a2[i] * TAU;
    const amp = f.wobble * (DRIFT_AMPLITUDE + DRIFT_VARIANCE * a1[i]);
    out.x = out.x * breath + Math.cos(f.time * speed + phase) * amp;
    out.y = out.y * breath + Math.sin(f.time * speed * 1.13 + phase * 1.3) * amp;
    if (f.pointer) {
      const dx = out.x - f.pointer.x;
      const dy = out.y - f.pointer.y;
      const d2 = dx * dx + dy * dy;
      if (d2 < POINTER_RADIUS * POINTER_RADIUS) {
        const d = Math.sqrt(d2) + 1e-4;
        const push = (1 - d / POINTER_RADIUS) ** 2 * POINTER_PUSH * f.wobble;
        out.x += (dx / d) * push;
        out.y += (dy / d) * push;
      }
    }
  }

  let sprite: HTMLCanvasElement | null = null;
  function glowSprite(): HTMLCanvasElement {
    if (sprite) return sprite;
    const c = document.createElement("canvas");
    c.width = c.height = HALO_SPRITE;
    const g = c.getContext("2d");
    if (g) {
      const grad = g.createRadialGradient(HALO_SPRITE / 2, HALO_SPRITE / 2, 0, HALO_SPRITE / 2, HALO_SPRITE / 2, HALO_SPRITE / 2);
      grad.addColorStop(0, "rgba(255, 244, 230, 0.9)");
      grad.addColorStop(0.3, "rgba(255, 190, 120, 0.28)");
      grad.addColorStop(1, "rgba(255, 150, 60, 0)");
      g.fillStyle = grad;
      g.fillRect(0, 0, HALO_SPRITE, HALO_SPRITE);
    }
    sprite = c;
    return c;
  }
  /** A soft additive glow on the brightest dots, so the field shimmers instead of reading as flat specks. */
  function drawHalos(ctx: CanvasRenderingContext2D, f: DotFrame, n: number): void {
    const img = glowSprite();
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (const i of haloIds) {
      if (i >= n) continue;
      place(f, i);
      const shimmer = Math.sin(f.time * 0.9 + a2[i] * TAU * 5);
      // A soft light beam sweeps slowly round the logo, waking the glow as it passes.
      const beam = (0.5 + 0.5 * Math.cos(Math.atan2(out.y, out.x) - f.time * BEAM_SPEED)) ** BEAM_SHARPNESS;
      ctx.globalAlpha = f.alpha * 0.4 * Math.min(1, 0.25 + 0.4 * shimmer * shimmer + 0.9 * beam);
      const size = HALO_PX * (0.7 + a1[i] * 0.8);
      ctx.drawImage(img, f.centerX + out.x * f.radius - size / 2, f.centerY + out.y * f.radius - size / 2, size, size);
    }
    ctx.restore();
  }

  function draw(ctx: CanvasRenderingContext2D, f: DotFrame): void {
    const n = Math.min(count, f.limit);
    ctx.globalAlpha = f.alpha;
    for (const { color, lifted, ids } of buckets.values()) {
      ctx.fillStyle = f.lift ? lifted : color;
      for (const i of ids) {
        if (i >= n) continue;
        place(f, i);
        const size = DOT_MIN + a1[i] * DOT_VARIANCE;
        const x = f.centerX + out.x * f.radius;
        const y = f.centerY + out.y * f.radius;
        ctx.fillRect(x - size / 2, y - size / 2, size, size);
      }
    }
    if (f.lift) drawHalos(ctx, f, n);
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
