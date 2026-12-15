import { markOutlineAt } from "./dot-field";

/**
 * A cinematic energy orb around the theSVG mark: a slowly turning shell of light, three orbital rings,
 * currents racing along the logo outline, a breathing core and a few sparkles. Drawn additively, so it needs a dark stage.
 */

const TAU = Math.PI * 2;
const SHELL_POINTS = 2400;
const RING_POINTS = 360;
const RING_TILTS = [0.35, 1.15, 2.05];
const STREAMS = 150;
const STREAM_TAIL = 7;
const SPARKLES = 16;
const TINTS = ["251, 248, 244", "249, 115, 22", "253, 186, 116", "125, 211, 252", "167, 139, 250", "110, 231, 183", "251, 113, 133", "250, 204, 21"];
const PERSPECTIVE = 0.28;
const TILT = 0.38;

const hash = (n: number): number => {
  const x = Math.sin(n * 71.3 + 5.1) * 43758.5453;
  return x - Math.floor(x);
};

export function createOrb() {
  const shell = Array.from({ length: SHELL_POINTS }, (_, i) => {
    const u = hash(i) * 2 - 1;
    const a = hash(i + 4000) * TAU;
    const r = Math.sqrt(1 - u * u);
    return { x: Math.cos(a) * r, y: u, z: Math.sin(a) * r, tint: i % TINTS.length, size: 0.8 + hash(i + 9000) * 1.4 };
  });
  const groups = TINTS.map((_, t) => shell.filter((p) => p.tint === t));

  function draw(ctx: CanvasRenderingContext2D, cx: number, cy: number, R: number, time: number, alpha: number, light = false, sparkles = true): void {
    if (alpha <= 0.01) return;
    ctx.save();
    ctx.globalCompositeOperation = "lighter";

    // Breathing core behind the mark.
    const pulse = 0.85 + 0.15 * Math.sin(time * 1.6);
    const core = ctx.createRadialGradient(cx, cy, 0, cx, cy, R * 1.25);
    core.addColorStop(0, `rgba(249, 115, 22, ${0.5 * alpha * pulse})`);
    core.addColorStop(0.45, `rgba(249, 115, 22, ${0.14 * alpha})`);
    core.addColorStop(1, "rgba(249, 115, 22, 0)");
    ctx.fillStyle = core;
    ctx.fillRect(cx - R * 1.4, cy - R * 1.4, R * 2.8, R * 2.8);

    // The shell: points on a sphere, turned and tilted, brighter toward the viewer.
    const yaw = time * 0.22;
    const cosY = Math.cos(yaw);
    const sinY = Math.sin(yaw);
    const cosT = Math.cos(TILT);
    const sinT = Math.sin(TILT);
    groups.forEach((group, t) => {
      ctx.fillStyle = `rgb(${TINTS[t]})`;
      const stride = light ? 2 : 1;
      for (let gi = 0; gi < group.length; gi += stride) {
        const p = group[gi];
        const swirl = Math.sin(p.y * 3 + time * 0.4) * 0.18;
        const x0 = p.x * Math.cos(swirl) + p.z * Math.sin(swirl);
        const z0 = -p.x * Math.sin(swirl) + p.z * Math.cos(swirl);
        const x1 = x0 * cosY + z0 * sinY;
        const z1 = -x0 * sinY + z0 * cosY;
        const y2 = p.y * cosT - z1 * sinT;
        const z2 = p.y * sinT + z1 * cosT;
        const persp = 1 / (1 - z2 * PERSPECTIVE);
        const b = 0.2 + 0.8 * ((z2 + 1) / 2);
        ctx.globalAlpha = Math.min(1, b * b * alpha * 0.95);
        const size = p.size * (0.6 + b);
        ctx.fillRect(cx + x1 * R * persp * 0.98 - size / 2, cy + y2 * R * persp * 0.98 - size / 2, size, size);
      }
    });

    // Orbital rings with short comet tails.
    RING_TILTS.forEach((tilt, ri) => {
      const spin = time * (0.5 + ri * 0.22) * (ri % 2 ? -1 : 1);
      ctx.strokeStyle = ri === 0 ? "rgba(249, 115, 22, 1)" : ri === 1 ? "rgba(253, 230, 200, 1)" : "rgba(125, 211, 252, 1)";
      ctx.lineWidth = 1.3;
      for (let k = 0; k < RING_POINTS; k += light ? 6 : 3) {
        const a = (k / RING_POINTS) * TAU + spin;
        const head = (Math.sin(a * 2 + time) + 1) / 2;
        const pos = (ang: number) => {
          const rx = Math.cos(ang);
          const ry = Math.sin(ang) * Math.cos(tilt);
          const rz = Math.sin(ang) * Math.sin(tilt);
          const persp = 1 / (1 - rz * PERSPECTIVE);
          return { x: cx + rx * R * 1.12 * persp, y: cy + ry * R * 0.9 * persp, z: rz };
        };
        const p1 = pos(a);
        const p0 = pos(a - 0.05);
        ctx.globalAlpha = Math.min(1, (0.15 + 0.7 * head) * (0.4 + 0.6 * ((p1.z + 1) / 2)) * alpha);
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        ctx.lineTo(p1.x, p1.y);
        ctx.stroke();
      }
    });

    // Currents racing around the logo outline.
    for (let i = 0; i < (light ? STREAMS / 2 : STREAMS); i++) {
      const speed = 0.045 + hash(i + 70) * 0.05;
      const base = hash(i) + time * speed;
      for (let k = 0; k < STREAM_TAIL; k++) {
        const [ux, uy] = markOutlineAt(base - k * 0.0035);
        ctx.globalAlpha = Math.min(1, (1 - k / STREAM_TAIL) * 0.9 * alpha);
        ctx.fillStyle = k === 0 ? "rgb(255, 244, 230)" : `rgb(${i % 3 === 0 ? "249, 115, 22" : "253, 186, 116"})`;
        const size = k === 0 ? 3 : 2;
        ctx.fillRect(cx + (ux * R) / 0.98 - size / 2, cy + (uy * R) / 0.98 - size / 2, size, size);
      }
    }

    // A few sparkles.
    ctx.strokeStyle = "rgb(255, 244, 230)";
    ctx.lineWidth = 1;
    for (let i = 0; i < (sparkles ? SPARKLES : 0); i++) {
      const tw = Math.max(0, Math.sin(time * (0.8 + hash(i) * 1.4) + hash(i + 30) * TAU));
      if (tw < 0.2) continue;
      const a = hash(i + 11) * TAU;
      const r = R * (0.5 + hash(i + 51) * 0.85);
      const x = cx + Math.cos(a) * r;
      const y = cy + Math.sin(a) * r * 0.9;
      const len = 4 + 10 * tw;
      ctx.globalAlpha = tw * 0.85 * alpha;
      ctx.beginPath();
      ctx.moveTo(x - len, y);
      ctx.lineTo(x + len, y);
      ctx.moveTo(x, y - len);
      ctx.lineTo(x, y + len);
      ctx.stroke();
    }
    ctx.restore();
  }

  return { draw };
}
