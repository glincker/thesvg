"use client";

import { trackRecapShare } from "@/lib/track-recap";
import { useEffect, useMemo, useRef, useState } from "react";
import { UiGlyph } from "@/components/ui-glyph";
import { encodeGif, type GifFrame } from "@/lib/gif";
import { createOrb, drawMarkVector, markPoint } from "@/lib/dots";
import { usePicks } from "./picks";

export interface ShareFacts {
  total: number;
  variants: number;
  uiTotal: number;
  refreshed: number;
  activeDays: number;
  collections: number;
  stars: number | null;
  launchLabel: string;
  hueSample: string[];
  tools: { slug: string; title: string; src: string }[];
  defaultTools: string[];
  url: string;
}

/** Draws "theSVG" in cream with SVG in brand orange, matching the logo lockup. */
export function fillBrandName(ctx: CanvasRenderingContext2D, x: number, y: number): void {
  const keep = ctx.fillStyle;
  ctx.fillStyle = CREAM;
  ctx.fillText("the", x, y);
  const w = ctx.measureText("the").width;
  ctx.fillStyle = "#f97316";
  ctx.fillText("SVG", x + w, y);
  ctx.fillStyle = keep;
}

export const CARD_W = 1200;
export const CARD_H = 630;
const W = CARD_W;
const H = CARD_H;
const ANIM_MS = 4200;
const GIF_FPS = 14;
const GIF_WIDTH = 600;
const GIF_FINAL_HOLD_CS = 180;
const GIF_BACK_STEP = 2;
const YIELD_EVERY = 6;
const VIDEO_HOLD_MS = 1400;
const MAX_LOGOS = 8;
const COPY_RESET_MS = 1600;
const REVOKE_MS = 4000;
const VIDEO_FPS = 30;
const VIDEO_BPS = 6_000_000;
const VIDEO_STOP_SLACK_MS = 600;
const GIF_RENDER_SHARE = 70;
const GIF_ENCODE_PCT = 90;
const GIF_MIN_BACK_DELAY_CS = 2;
const GIF_BACK_SPEED = 0.6;
const NAME_MAX = 40;
const GIF_URL = "/og-recap-2026.gif";
const UNSAFE_NAME_CHARS = /[\p{Cc}\p{Cf}\u2028\u2029]/gu;
const FONT = 'ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif';
const ORANGE = "#f97316";
const CREAM = "#fbf8f4";
const orb = createOrb();

const hash = (n: number): number => {
  const x = Math.sin(n * 91.7 + 17.3) * 43758.5453;
  return x - Math.floor(x);
};
const ease = (t: number): number => 1 - (1 - Math.min(1, Math.max(0, t))) ** 3;
const clamp01 = (t: number): number => Math.min(1, Math.max(0, t));

export function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

export interface Assets {
  glinr: HTMLImageElement | null;
  logos: Map<string, HTMLImageElement | null>;
}

/** Loads the glinr mark and every tool logo the card can show. */
export async function loadCardAssets(tools: ShareFacts["tools"]): Promise<Assets> {
  const [glinr, ...logos] = await Promise.all([loadImage("/icons/glinr/default.svg"), ...tools.map((t) => loadImage(t.src))]);
  return { glinr, logos: new Map(tools.map((t, i) => [t.slug, logos[i]])) };
}

/** Draws an image inside a box without stretching it, so wide wordmarks like Stripe keep their shape. */
function drawContain(ctx: CanvasRenderingContext2D, img: HTMLImageElement, x: number, y: number, w: number, h: number): void {
  const iw = img.naturalWidth || img.width || w;
  const ih = img.naturalHeight || img.height || h;
  const k = Math.min(w / iw, h / ih);
  ctx.drawImage(img, x + (w - iw * k) / 2, y + (h - ih * k) / 2, iw * k, ih * k);
}

export function drawCard(ctx: CanvasRenderingContext2D, f: ShareFacts, a: Assets, label: string, slugs: string[], t: number): void {
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, "#0a0a0a");
  bg.addColorStop(1, "#1d1007");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);
  const glow = ctx.createRadialGradient(W * 0.82, H * 0.3, 0, W * 0.82, H * 0.3, 520);
  glow.addColorStop(0, "rgba(249, 115, 22, 0.35)");
  glow.addColorStop(1, "rgba(249, 115, 22, 0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);

  // The theSVG mark, assembled from brand-coloured dots over its faint vector outline.
  const markT = ease(t / 0.55);
  const cx = W * 0.845;
  const cy = H * 0.33;
  const radius = 205;
  orb.draw(ctx, cx, cy, radius * 0.98, 4 + t * 3, markT, false, false);
  drawMarkVector(ctx, cx, cy, radius, 0.3 * markT, "rgba(251, 248, 244, 0.8)");
  f.hueSample.forEach((hex, i) => {
    const [tx, ty] = markPoint(hash(i), hash(i + 7919));
    const fx = (hash(i + 31) - 0.5) * 3.2;
    const fy = (hash(i + 77) - 0.5) * 2.2;
    ctx.fillStyle = `#${hex}`;
    ctx.fillRect(cx + (fx + (tx - fx) * markT) * radius, cy + (fy + (ty - fy) * markT) * radius, 4, 4);
  });

  // Brand row.
  drawMarkVector(ctx, 78, 70, 44, 1, CREAM);
  ctx.fillStyle = CREAM;
  ctx.font = `700 30px ${FONT}`;
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";
  fillBrandName(ctx, 114, 71);
  ctx.fillStyle = "rgba(251,248,244,0.55)";
  ctx.font = `500 22px ${FONT}`;
  ctx.fillText("2026 in review", 56, 150);

  // Headline number.
  ctx.fillStyle = CREAM;
  ctx.font = `800 184px ${FONT}`;
  ctx.textBaseline = "alphabetic";
  ctx.fillText(Math.round(f.total * ease((t - 0.05) / 0.5)).toLocaleString("en-US"), 48, 322);
  ctx.fillStyle = ORANGE;
  ctx.font = `700 42px ${FONT}`;
  ctx.fillText("brand icons in year one", 58, 378);

  // Stat row.
  const stats: [string, string][] = [
    [f.variants.toLocaleString("en-US"), "variants"],
    [f.uiTotal.toLocaleString("en-US"), "UI icons"],
    [String(f.refreshed), "logos refreshed"],
    [String(f.activeDays), "days shipped"],
  ];
  if (f.stars) stats.push([f.stars >= 1000 ? `${(f.stars / 1000).toFixed(1)}k` : String(f.stars), "GitHub stars"]);
  stats.forEach(([value, name], i) => {
    const x = 58 + i * 150;
    const o = ease((t - 0.35 - i * 0.06) / 0.25);
    ctx.globalAlpha = o;
    ctx.fillStyle = CREAM;
    ctx.font = `700 40px ${FONT}`;
    ctx.fillText(value, x, 452 + (1 - o) * 14);
    ctx.fillStyle = "rgba(251,248,244,0.55)";
    ctx.font = `500 17px ${FONT}`;
    ctx.fillText(name, x, 482 + (1 - o) * 14);
    ctx.globalAlpha = 1;
  });

  // The visitor's stack.
  ctx.fillStyle = "rgba(251,248,244,0.55)";
  ctx.font = `500 20px ${FONT}`;
  ctx.fillText(label, 58, 530);
  // Logos that failed to load are skipped so the row never shows an empty tile.
  slugs.filter((slug) => a.logos.get(slug)).slice(0, MAX_LOGOS).forEach((slug, i) => {
    const o = ease((t - 0.55 - i * 0.04) / 0.2);
    const img = a.logos.get(slug);
    const x = 58 + i * 58;
    ctx.globalAlpha = o;
    ctx.fillStyle = "#fbf8f4";
    ctx.beginPath();
    ctx.roundRect(x, 544 - (1 - o) * 16, 48, 48, 13);
    ctx.fill();
    if (img) drawContain(ctx, img, x + 7, 551 - (1 - o) * 16, 34, 34);
    ctx.globalAlpha = 1;
  });

  // A play badge so the card reads as something to watch.
  const badgeX = W - 56 - 360;
  const badgeY = H - 150;
  const badgeAlpha = ease((t - 0.7) / 0.25);
  ctx.globalAlpha = badgeAlpha;
  ctx.fillStyle = ORANGE;
  ctx.beginPath();
  ctx.roundRect(badgeX, badgeY, 360, 52, 26);
  ctx.fill();
  ctx.fillStyle = "#0a0a0a";
  ctx.beginPath();
  ctx.moveTo(badgeX + 26, badgeY + 16);
  ctx.lineTo(badgeX + 26, badgeY + 36);
  ctx.lineTo(badgeX + 42, badgeY + 26);
  ctx.closePath();
  ctx.fill();
  ctx.font = `700 21px ${FONT}`;
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText("Watch the 90 second recap", badgeX + 54, badgeY + 27);
  ctx.textBaseline = "alphabetic";
  ctx.globalAlpha = 1;

  // Footer.
  ctx.textAlign = "right";
  ctx.fillStyle = "rgba(251,248,244,0.7)";
  ctx.font = `600 22px ${FONT}`;
  ctx.fillText("thesvg.org/recap/2026", W - 56, H - 40);
  ctx.font = `500 16px ${FONT}`;
  ctx.fillStyle = "rgba(251,248,244,0.45)";
  ctx.fillText("by glinr studios", W - 56 - 34, H - 68);
  if (a.glinr) ctx.drawImage(a.glinr, W - 56 - 26, H - 86, 26, 26);
  ctx.textAlign = "left";
}

export function ShareCard({ facts }: Readonly<{ facts: ShareFacts }>) {
  const picks = usePicks();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const assets = useRef<Assets>({ glinr: null, logos: new Map() });
  const [ready, setReady] = useState(false);
  const [status, setStatus] = useState("");
  const [copied, setCopied] = useState(false);
  const [videoBusy, setVideoBusy] = useState(false);
  const [gifBusy, setGifBusy] = useState(false);
  const videoRaf = useRef(0);
  const videoTimer = useRef(0);
  const copyTimer = useRef(0);
  const stopVideo = useRef<(() => void) | null>(null);
  const aliveRef = useRef(true);

  useEffect(() => {
    aliveRef.current = true;
    return () => {
      aliveRef.current = false;
      cancelAnimationFrame(videoRaf.current);
      window.clearTimeout(videoTimer.current);
      window.clearTimeout(copyTimer.current);
      stopVideo.current?.();
    };
  }, []);

  // Names are visitor input: drop control and bidi characters before they reach the card or share text.
  const name = useMemo(() => picks.name.replace(UNSAFE_NAME_CHARS, "").trim().slice(0, NAME_MAX), [picks.name]);

  const slugs = useMemo(() => {
    const chosen = picks.tools.filter((s) => facts.tools.some((t) => t.slug === s));
    return chosen.length > 0 ? chosen : facts.defaultTools;
  }, [picks.tools, facts.tools, facts.defaultTools]);
  const label = name ? `${name}'s stack` : picks.tools.length > 0 ? "Your stack" : "Built on";

  const text = useMemo(() => {
    const who = name ? `${name}'s 2026 on theSVG` : "theSVG in 2026";
    return `${who}: ${facts.total.toLocaleString("en-US")} brand icons, ${facts.variants.toLocaleString("en-US")} variants and ${facts.uiTotal.toLocaleString("en-US")} UI icons in year one. ${facts.refreshed} logos refreshed as brands redrew their marks. #thesvg`;
  }, [name, facts]);

  useEffect(() => {
    let alive = true;
    const urls = facts.tools.map((t) => t.src);
    Promise.all([loadImage("/icons/glinr/default.svg"), ...urls.map(loadImage)]).then(([glinr, ...logos]) => {
      if (!alive) return;
      assets.current = { glinr, logos: new Map(facts.tools.map((t, i) => [t.slug, logos[i]])) };
      setReady(true);
    });
    return () => {
      alive = false;
    };
  }, [facts.tools]);

  // Play the card once when it scrolls into view, then hold the finished frame.
  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx || !ready) return;
    let frame = 0;
    let started = 0;
    const paint = (t: number): void => drawCard(ctx, facts, assets.current, label, slugs, t);
    paint(1);
    const io = new IntersectionObserver(([entry]) => {
      if (!entry?.isIntersecting) return;
      io.disconnect();
      started = performance.now();
      const loop = (now: number): void => {
        const t = clamp01((now - started) / ANIM_MS);
        paint(t);
        if (t < 1) frame = requestAnimationFrame(loop);
      };
      frame = requestAnimationFrame(loop);
    }, { threshold: 0.5 });
    io.observe(canvas);
    return () => {
      io.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [ready, facts, label, slugs]);

  const makeCanvas = (): HTMLCanvasElement => {
    const canvas = document.createElement("canvas");
    canvas.width = W;
    canvas.height = H;
    return canvas;
  };

  const save = (blob: Blob, fileName: string): void => {
    const href = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = href;
    a.download = fileName;
    a.click();
    setTimeout(() => URL.revokeObjectURL(href), REVOKE_MS);
  };

  const downloadImage = (): void => {
    trackRecapShare("download_image");
    const canvas = makeCanvas();
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    drawCard(ctx, facts, assets.current, label, slugs, 1);
    canvas.toBlob((blob) => blob && save(blob, "thesvg-2026-recap.png"), "image/png");
  };

  const downloadVideo = (): void => {
    trackRecapShare("download_video");
    if (videoBusy) return;
    const canvas = makeCanvas();
    const ctx = canvas.getContext("2d");
    if (!ctx || typeof MediaRecorder === "undefined") {
      setStatus("Video recording is not supported in this browser. Use the image instead.");
      return;
    }
    const mime = ["video/mp4;codecs=avc1", "video/webm;codecs=vp9", "video/webm;codecs=vp8", "video/webm"].find((m) => MediaRecorder.isTypeSupported(m)) ?? "";
    const stream = canvas.captureStream(VIDEO_FPS);
    const recorder = new MediaRecorder(stream, mime ? { mimeType: mime, videoBitsPerSecond: VIDEO_BPS } : undefined);
    const chunks: Blob[] = [];
    let finished = false;
    const finish = (): void => {
      if (finished) return;
      finished = true;
      cancelAnimationFrame(videoRaf.current);
      window.clearTimeout(videoTimer.current);
      if (recorder.state !== "inactive") recorder.stop();
    };
    recorder.ondataavailable = (e) => e.data.size > 0 && chunks.push(e.data);
    recorder.onstop = () => {
      stream.getTracks().forEach((track) => track.stop());
      stopVideo.current = null;
      if (!aliveRef.current) return;
      const type = recorder.mimeType || "video/webm";
      save(new Blob(chunks, { type }), `thesvg-2026-recap.${type.includes("mp4") ? "mp4" : "webm"}`);
      setStatus("Video saved.");
      setVideoBusy(false);
    };
    setVideoBusy(true);
    setStatus("Recording a short video...");
    stopVideo.current = finish;
    recorder.start();
    // A background tab pauses requestAnimationFrame, so a timer guarantees the recording still ends.
    videoTimer.current = window.setTimeout(finish, ANIM_MS + VIDEO_HOLD_MS + VIDEO_STOP_SLACK_MS);
    const start = performance.now();
    const loop = (now: number): void => {
      const elapsed = now - start;
      drawCard(ctx, facts, assets.current, label, slugs, clamp01(elapsed / ANIM_MS));
      if (elapsed < ANIM_MS + VIDEO_HOLD_MS) videoRaf.current = requestAnimationFrame(loop);
      else finish();
    };
    videoRaf.current = requestAnimationFrame(loop);
  };

  const downloadGif = async (): Promise<void> => {
    trackRecapShare("download_gif");
    if (gifBusy) return;
    const full = makeCanvas();
    const fullCtx = full.getContext("2d");
    const small = document.createElement("canvas");
    small.width = GIF_WIDTH;
    small.height = Math.round((GIF_WIDTH * H) / W);
    const smallCtx = small.getContext("2d", { willReadFrequently: true });
    if (!fullCtx || !smallCtx) {
      setStatus("Could not make the GIF in this browser. Use the image instead.");
      return;
    }
    setGifBusy(true);
    try {
      const count = Math.round((ANIM_MS / 1000) * GIF_FPS);
      const frames: GifFrame[] = [];
      const normal = Math.round(100 / GIF_FPS);
      setStatus("Making your GIF, 0%");
      for (let i = 0; i <= count; i++) {
        drawCard(fullCtx, facts, assets.current, label, slugs, clamp01(i / count));
        smallCtx.drawImage(full, 0, 0, small.width, small.height);
        frames.push({ pixels: smallCtx.getImageData(0, 0, small.width, small.height).data, delay: i === count ? GIF_FINAL_HOLD_CS : normal });
        if (i % YIELD_EVERY === 0) {
          if (aliveRef.current) setStatus(`Making your GIF, ${Math.round((i / count) * GIF_RENDER_SHARE)}%`);
          await new Promise((resolve) => setTimeout(resolve));
        }
      }
      // Play back at double speed so the loop restarts smoothly instead of jumping from the end to the start.
      for (let i = count - GIF_BACK_STEP; i > 0; i -= GIF_BACK_STEP) {
        frames.push({ pixels: frames[i].pixels, delay: Math.max(GIF_MIN_BACK_DELAY_CS, Math.round(normal * GIF_BACK_SPEED)) });
      }
      setStatus(`Making your GIF, ${GIF_ENCODE_PCT}%`);
      await new Promise((resolve) => setTimeout(resolve));
      const bytes = encodeGif(frames, small.width, small.height);
      save(new Blob([bytes.buffer as ArrayBuffer], { type: "image/gif" }), "thesvg-2026-recap.gif");
      if (aliveRef.current) setStatus(`GIF saved (${Math.round(bytes.length / 1024)} KB).`);
    } catch {
      if (aliveRef.current) setStatus("Could not make the GIF. Try the image or video instead.");
    } finally {
      if (aliveRef.current) setGifBusy(false);
    }
  };

  /** Hands the ready-made looping GIF to the phone's share sheet, or downloads it where files cannot be shared. */
  const shareGif = async (): Promise<void> => {
    trackRecapShare("share_gif");
    try {
      const res = await fetch(GIF_URL);
      if (!res.ok) throw new Error(`GIF request failed: ${res.status}`);
      const blob = await res.blob();
      const file = new File([blob], "thesvg-2026-recap.gif", { type: "image/gif" });
      if (navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file], text, url: facts.url });
      else save(blob, "thesvg-2026-recap.gif");
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") return;
      setStatus("Could not share the GIF. Try Download GIF instead.");
    }
  };

  const share = async (): Promise<void> => {
    trackRecapShare("post", "native");
    const canvas = makeCanvas();
    const ctx = canvas.getContext("2d");
    if (!ctx || !navigator.share) return;
    drawCard(ctx, facts, assets.current, label, slugs, 1);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
    const file = blob ? new File([blob], "thesvg-2026-recap.png", { type: "image/png" }) : null;
    try {
      if (file && navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file], text, url: facts.url });
      else await navigator.share({ text, url: facts.url });
    } catch {
      /* the visitor closed the share sheet */
    }
  };

  const copy = async (): Promise<void> => {
    trackRecapShare("copy_text");
    try {
      await navigator.clipboard.writeText(`${text} ${facts.url}`);
    } catch {
      setStatus("Could not copy. Select the text and copy it by hand.");
      return;
    }
    setCopied(true);
    window.clearTimeout(copyTimer.current);
    copyTimer.current = window.setTimeout(() => setCopied(false), COPY_RESET_MS);
  };

  const enc = encodeURIComponent;
  const links = [
    ["Post on X", "x", `https://twitter.com/intent/tweet?text=${enc(text)}&url=${enc(facts.url)}`],
    ["LinkedIn", "linkedin", `https://www.linkedin.com/sharing/share-offsite/?url=${enc(facts.url)}`],
    ["Bluesky", "bluesky", `https://bsky.app/intent/compose?text=${enc(`${text} ${facts.url}`)}`],
    ["Facebook", "facebook", `https://www.facebook.com/sharer/sharer.php?u=${enc(facts.url)}`],
    ["Reddit", "reddit", `https://www.reddit.com/submit?url=${enc(facts.url)}&title=${enc(text)}`],
    ["Threads", "threads/mono", `https://www.threads.net/intent/post?text=${enc(`${text} ${facts.url}`)}`],
    ["WhatsApp", "whatsapp", `https://wa.me/?text=${enc(`${text} ${facts.url}`)}`],
    ["Telegram", "telegram", `https://t.me/share/url?url=${enc(facts.url)}&text=${enc(text)}`],
  ] as const;
  const btn = "inline-flex items-center gap-2 rounded-full border border-black/15 bg-white/80 px-4 py-2.5 text-sm font-medium text-neutral-900 transition hover:-translate-y-0.5 hover:border-orange-500 hover:shadow-lg";

  return (
    <div>
      <canvas ref={canvasRef} width={W} height={H} className="aspect-[1200/630] w-full rounded-[2rem] shadow-2xl ring-1 ring-black/10" role="img" aria-label={`Share card: ${text}`} />
      <div className="mt-6 flex flex-wrap items-center gap-3">
        <button type="button" onClick={downloadImage} className="inline-flex items-center gap-2 rounded-full bg-neutral-950 px-5 py-2.5 text-sm font-medium text-white transition hover:-translate-y-0.5 hover:bg-orange-600"><UiGlyph name="image" className="size-4" plain />Download image</button>
        <button type="button" onClick={downloadVideo} disabled={videoBusy} className="disabled:pointer-events-none disabled:opacity-60 inline-flex items-center gap-2 rounded-full bg-orange-500 px-5 py-2.5 text-sm font-semibold text-neutral-950 shadow-[0_10px_30px_-10px_rgba(249,115,22,0.8)] transition hover:-translate-y-0.5 hover:bg-orange-400"><UiGlyph name="camera" className="size-4" plain />Download video</button>
        <button type="button" onClick={downloadGif} disabled={gifBusy} className="disabled:pointer-events-none disabled:opacity-60 inline-flex items-center gap-2 rounded-full bg-neutral-950 px-5 py-2.5 text-sm font-medium text-white transition hover:-translate-y-0.5 hover:bg-orange-600"><UiGlyph name="repeat" className="size-4" plain />Download GIF</button>
        {links.map(([name, slug, href]) => (
          <a key={name} href={href} target="_blank" rel="noopener noreferrer" onClick={() => trackRecapShare("post", name)} className={btn}>
            <img src={slug.includes("/") ? `/icons/${slug}.svg` : `/icons/${slug}/default.svg`} alt="" className="size-4 object-contain" />
            {name}
          </a>
        ))}
        <button type="button" onClick={copy} className={btn}><UiGlyph name="copy" className="size-4" plain />{copied ? "Copied" : "Copy text and link"}</button>
        <button type="button" onClick={shareGif} className={btn}><UiGlyph name="repeat" className="size-4" plain />Share the GIF</button>
        <button type="button" onClick={share} className={btn}><UiGlyph name="share" className="size-4" plain />Share the card...</button>
      </div>
      <p className="mt-3 min-h-5 text-sm text-muted-foreground">{status || "Attach the image, GIF or video to your post. The card is drawn in your browser and never uploaded."}</p>
    </div>
  );
}
