"use client";

import { useEffect, useRef } from "react";
import { drawMarkVector } from "@/lib/dots";
import { CARD_H, CARD_W, fillBrandName, loadImage } from "./share-card";

export interface BlogCardSide {
  src: string;
  /** True when the logo needs a light tile because it is dark artwork. */
  onLight: boolean;
}
export interface BlogCardPair {
  title: string;
  before: BlogCardSide;
  after: BlogCardSide;
}

const FONT = 'ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif';
const ORANGE = "#f97316";
const CREAM = "#fbf8f4";
const TILE = 104;
const ROW_GAP = 168;
const COL_X = [610, 880];
const FIRST_ROW_Y = 78;

function tile(ctx: CanvasRenderingContext2D, img: HTMLImageElement | null, x: number, y: number, onLight: boolean): void {
  const g = ctx.createLinearGradient(x, y, x + TILE, y + TILE);
  g.addColorStop(0, onLight ? "#ffffff" : "#2a2a31");
  g.addColorStop(1, onLight ? "#f1ede6" : "#0b0b0f");
  ctx.save();
  ctx.shadowColor = "rgba(0, 0, 0, 0.55)";
  ctx.shadowBlur = 24;
  ctx.shadowOffsetY = 12;
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.roundRect(x, y, TILE, TILE, 28);
  ctx.fill();
  ctx.restore();
  if (!img) return;
  const pad = 20;
  const iw = img.naturalWidth || img.width || TILE;
  const ih = img.naturalHeight || img.height || TILE;
  const k = Math.min((TILE - pad * 2) / iw, (TILE - pad * 2) / ih);
  ctx.save();
  ctx.shadowColor = "rgba(0, 0, 0, 0.4)";
  ctx.shadowBlur = 8;
  ctx.shadowOffsetY = 4;
  ctx.drawImage(img, x + (TILE - iw * k) / 2, y + (TILE - ih * k) / 2, iw * k, ih * k);
  ctx.restore();
}

function draw(ctx: CanvasRenderingContext2D, pairs: BlogCardPair[], images: Map<string, HTMLImageElement | null>): void {
  const W = CARD_W;
  const H = CARD_H;
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, "#0a0a0a");
  bg.addColorStop(1, "#1d1007");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);
  const glow = ctx.createRadialGradient(W * 0.8, H * 0.4, 0, W * 0.8, H * 0.4, 520);
  glow.addColorStop(0, "rgba(249, 115, 22, 0.3)");
  glow.addColorStop(1, "rgba(249, 115, 22, 0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);

  drawMarkVector(ctx, 78, 70, 44, 1, CREAM);
  ctx.fillStyle = CREAM;
  ctx.font = `700 30px ${FONT}`;
  ctx.textBaseline = "middle";
  fillBrandName(ctx, 114, 71);

  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = CREAM;
  ctx.font = `800 62px ${FONT}`;
  ["The brand logos", "that changed", "in 2026."].forEach((line, i) => ctx.fillText(line, 54, 238 + i * 78));
  ctx.fillStyle = ORANGE;
  ctx.font = `700 30px ${FONT}`;
  ctx.fillText("theSVG year in review", 58, 530);
  ctx.fillStyle = "rgba(251, 248, 244, 0.6)";
  ctx.font = `500 22px ${FONT}`;
  ctx.fillText("thesvg.org/blog", 58, 568);

  pairs.slice(0, 6).forEach((pair, i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const x = COL_X[col] - 40;
    const y = FIRST_ROW_Y + row * ROW_GAP;
    tile(ctx, images.get(pair.before.src) ?? null, x, y, pair.before.onLight);
    ctx.save();
    ctx.globalAlpha = 0.9;
    ctx.fillStyle = ORANGE;
    ctx.beginPath();
    ctx.moveTo(x + TILE + 10, y + TILE / 2 - 9);
    ctx.lineTo(x + TILE + 30, y + TILE / 2);
    ctx.lineTo(x + TILE + 10, y + TILE / 2 + 9);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    tile(ctx, images.get(pair.after.src) ?? null, x + TILE + 40, y, pair.after.onLight);
    ctx.fillStyle = CREAM;
    ctx.font = `600 20px ${FONT}`;
    ctx.textAlign = "left";
    ctx.fillText(pair.title, x, y + TILE + 30);
  });
}

/** The blog post's social image: the year's before and after logos on the theSVG stage. */
export function BlogCard({ pairs }: Readonly<{ pairs: BlogCardPair[] }>) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ctx = canvas.current?.getContext("2d");
    if (!ctx) return;
    let alive = true;
    const sources = [...new Set(pairs.flatMap((p) => [p.before.src, p.after.src]))];
    Promise.all(sources.map(loadImage)).then((loaded) => {
      if (alive) draw(ctx, pairs, new Map(sources.map((s, i) => [s, loaded[i]])));
    });
    return () => {
      alive = false;
    };
  }, [pairs]);
  return <canvas ref={canvas} width={CARD_W} height={CARD_H} className="fixed inset-0 h-dvh w-dvw bg-black object-contain" />;
}
