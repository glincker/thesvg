"use client";

import { useTheme } from "next-themes";
import { CarbonAd } from "@/components/ads/carbon-ad";
import { defaultColorHex, defaultColorName, defaultColorOf } from "@/lib/ui-icons/default-color";
import { brandForUiMark } from "@/lib/brand-ui-links";
import { renderIcon } from "@/lib/ui-icons/engine";
import { DownloadMenu } from "@/components/icons/detail/download-menu";
import { OpenInEditorMenu } from "@/components/icons/detail/open-in-editor-menu";
import { UiGlyph } from "@/components/ui-glyph";
import Link from "next/link";
import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { GLYPHS, VARIANTS, styleFor, type Glyph as GlyphData } from "@/lib/ui-icons/glyphs";
import { cn } from "@/lib/ui-icons/utils";
import { CodeBlock } from "./code-block";
import { Glyph, svgText } from "./glyph";
import { InContext } from "./in-context";
import { StyleBar } from "./lab";
import { UiQualityCard } from "./quality-card";
import { useLabels } from "./labels";
import { useUi } from "./ui-state";

const SIZES = [16, 20, 24, 32, 48] as const;
const VB = 24;
const ZOOMS = [24, 48, 96, 160, "fit"] as const;


function useCopy(): [string | null, (key: string, text: string) => void] {
  const [done, setDone] = useState<string | null>(null);
  return [done, (key, text) => {
    navigator.clipboard.writeText(text).then(() => { setDone(key); window.setTimeout(() => setDone(null), 1400); }).catch(() => setDone(null));
  }];
}

function Section(props: { title: string; aside?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section>
      <div className="mb-2 flex items-center justify-between">
        <h2 className="text-[0.75rem] font-semibold uppercase tracking-wider text-muted-foreground">{props.title}</h2>
        {props.aside && <span className="text-[0.75rem] text-muted-foreground">{props.aside}</span>}
      </div>
      {props.children}
    </section>
  );
}

/** The preview card. It leans towards the pointer, and the glyph floats above the card. */
function Preview(props: { glyph: GlyphData }) {
  const ui = useUi();
  const { t, look } = useLabels();
  const id = useId().replace(/:/g, "");
  const card = useRef<HTMLDivElement>(null);
  const [grid, setGrid] = useState(false);
  const [anchors, setAnchors] = useState(false);
  const [light, setLight] = useState(false);
  const natural = defaultColorOf(props.glyph.slug);
  const naturalName = defaultColorName(props.glyph.slug);
  const useNatural = ui.colorMode === "natural" && !ui.accent && natural !== "";
  // Icons are drawn for 16 to 48px, so the preview opens at a realistic size and only the construction
  // view (grid, anchors) blows it up to fill the card.
  const [zoom, setZoom] = useState<(typeof ZOOMS)[number]>(96);
  const fit = grid || anchors || zoom === "fit";
  const px = fit ? 320 : zoom;
  const res = useMemo(
    () => renderIcon(props.glyph.nodes, { variant: ui.variant, style: { ...styleFor(ui.variant, ui.lab), accent: ui.accent }, size: px, idPrefix: id }),
    [props.glyph.nodes, ui.variant, ui.lab, ui.accent, px, id],
  );
  const lines = Array.from({ length: VB + 1 }, (_, i) => i);
  const tilt = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = card.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    el.style.setProperty("--rx", `${(-y * 12).toFixed(2)}deg`);
    el.style.setProperty("--ry", `${(x * 14).toFixed(2)}deg`);
  };
  const rest = () => { card.current?.style.setProperty("--rx", "0deg"); card.current?.style.setProperty("--ry", "0deg"); };
  return (
    <div className="flex flex-col gap-2">
      <div className="[perspective:1000px]">
        <div
          ref={card}
          onPointerMove={tilt}
          onPointerLeave={rest}
          className={cn(
            "relative aspect-square w-full overflow-hidden rounded-3xl border [transition:transform_150ms_ease-out,color_600ms_ease] [transform-style:preserve-3d] [transform:rotateX(var(--rx,0deg))_rotateY(var(--ry,0deg))] motion-reduce:transform-none",
            light ? "bg-zinc-100" : "bg-gradient-to-b from-foreground/[0.07] to-transparent",
            useNatural ? natural : light ? "text-zinc-900" : "text-foreground",
          )}
        >
          {grid && (
            <svg viewBox={`0 0 ${VB} ${VB}`} className="absolute inset-0 size-full opacity-30">
              <g stroke="currentColor" strokeWidth={0.04}>
                {lines.map((i) => (
                  <g key={i} opacity={i % 4 === 0 ? 1 : 0.45}>
                    <line x1={i} y1={0} x2={i} y2={VB} />
                    <line x1={0} y1={i} x2={VB} y2={i} />
                  </g>
                ))}
              </g>
              <rect x={2} y={2} width={20} height={20} fill="none" className="stroke-orange-500" strokeWidth={0.07} />
              <circle cx={12} cy={12} r={10} fill="none" className="stroke-orange-500" strokeWidth={0.05} />
            </svg>
          )}
          <span className={cn("ink absolute inset-0 grid place-items-center [transform:translateZ(46px)] transition-[transform] duration-200", fit && "[&_svg]:size-[78%]")} dangerouslySetInnerHTML={{ __html: res.svg }} />
          {anchors && (
            <svg viewBox={`0 0 ${VB} ${VB}`} className="pointer-events-none absolute inset-0 size-full [transform:translateZ(60px)]">
              {res.handles.map(([a, b], i) => <line key={i} x1={a.x} y1={a.y} x2={b.x} y2={b.y} className="stroke-fuchsia-400" strokeWidth={0.05} />)}
              {res.anchors.map((p, i) => <rect key={i} x={p.x - 0.2} y={p.y - 0.2} width={0.4} height={0.4} className="fill-sky-400 stroke-background" strokeWidth={0.05} />)}
            </svg>
          )}
          <button
            type="button"
            aria-label={ui.favorites.includes(props.glyph.slug) ? t("uikit.card.removeFavorite") : t("uikit.card.addFavorite")}
            onClick={() => ui.toggleFavorite(props.glyph.slug)}
            className="glass absolute start-3 top-3 grid size-8 place-items-center rounded-full text-muted-foreground transition-colors hover:text-foreground [transform:translateZ(30px)]"
          >
            <UiGlyph name="heart" look={ui.favorites.includes(props.glyph.slug) ? "fill" : "outline"} className={cn("size-3.5", ui.favorites.includes(props.glyph.slug) && "text-orange-500")} />
          </button>
          {ui.accent || !naturalName ? (
            <span className="glass absolute end-3 top-3 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[0.75rem] text-muted-foreground [transform:translateZ(30px)]">
              <span className={cn("size-2 rounded-full", ui.accent ? "" : "bg-foreground")} ref={(el) => { el?.style.setProperty("background-color", ui.accent || ""); }} />
              {ui.accent || "currentColor"}
            </span>
          ) : (
            <span role="radiogroup" aria-label={t("uikit.detail.iconColour")} className="glass absolute end-3 top-3 inline-flex items-center gap-0.5 rounded-full p-0.5 text-[0.75rem] [transform:translateZ(30px)]">
              {([["mono", "currentColor", ""], ["natural", naturalName, natural]] as const).map(([mode, label, cls]) => (
                <button
                  key={mode}
                  type="button"
                  role="radio"
                  aria-checked={ui.colorMode === mode}
                  onClick={() => ui.setColorMode(mode)}
                  className={cn("inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 transition-colors", ui.colorMode === mode ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground")}
                >
                  <span className={cn("size-2 rounded-full bg-current", ui.colorMode !== mode && cls)} />
                  {label}
                </button>
              ))}
            </span>
          )}
          <span className="glass absolute bottom-3 start-3 rounded-full px-2.5 py-1 text-[0.75rem] capitalize text-foreground [transform:translateZ(30px)]">{look(ui.variant)} · {fit ? t("uikit.detail.fitLower") : `${px}px`}</span>
          <button
            type="button"
            aria-label={zoom === "fit" ? t("uikit.detail.realSize") : t("uikit.detail.zoomFit")}
            onClick={() => { setZoom(zoom === "fit" ? 96 : "fit"); setGrid(false); setAnchors(false); }}
            className="glass absolute bottom-3 end-3 grid size-8 place-items-center rounded-full text-orange-500 transition-colors hover:text-orange-400 [transform:translateZ(30px)]"
          >
            <UiGlyph name="search" className="size-4" />
          </button>
        </div>
      </div>
      <div className="flex items-center gap-1 rounded-xl border bg-background/40 p-0.5" role="group" aria-label={t("uikit.detail.previewSize")}>
        {ZOOMS.map((z) => (
          <button key={z} type="button" onClick={() => { setZoom(z); setGrid(false); setAnchors(false); }} className={cn("h-7 flex-1 rounded-lg text-xs capitalize text-muted-foreground transition-colors hover:text-foreground", !grid && !anchors && zoom === z && "bg-foreground text-background hover:text-background")}>
            {z === "fit" ? t("uikit.detail.fit") : z}
          </button>
        ))}
      </div>
      <div className="flex gap-1.5">
        {([[grid, setGrid, "grid", "layout-grid"], [anchors, setAnchors, "anchors", "waypoint"]] as const).map(([on, set, key, icon]) => (
          <button key={key} type="button" onClick={() => set(!on)} className={cn("inline-flex h-8 flex-1 items-center justify-center gap-1.5 rounded-xl border text-xs text-muted-foreground transition-colors hover:text-foreground", on && "border-orange-500/40 text-orange-400")}>
            <UiGlyph name={icon} className="size-4" /> {t(`uikit.detail.${key}`)}
          </button>
        ))}
        <button type="button" aria-label={t("uikit.detail.lightCanvas")} onClick={() => setLight(!light)} className="grid h-8 w-9 place-items-center rounded-xl border text-muted-foreground transition-colors hover:text-foreground">
          {light ? <UiGlyph name="moon" className="size-4" /> : <UiGlyph name="sun" className="size-4" />}
        </button>
      </div>
    </div>
  );
}

function LookPicker(props: { glyph: GlyphData }) {
  const ui = useUi();
  const { look } = useLabels();
  const wrap = useRef<HTMLDivElement>(null);
  const tiles = useRef<Record<string, HTMLButtonElement | null>>({});
  const [box, setBox] = useState<{ x: number; y: number; w: number; h: number } | null>(null);

  // One ring that slides to the chosen tile, so a pick reads as motion and not a jump.
  useLayoutEffect(() => {
    const place = () => {
      const el = tiles.current[ui.variant];
      const host = wrap.current;
      if (el && host) setBox({ x: el.offsetLeft, y: el.offsetTop, w: el.offsetWidth, h: el.offsetHeight });
    };
    place();
    const ro = new ResizeObserver(place);
    if (wrap.current) ro.observe(wrap.current);
    return () => ro.disconnect();
  }, [ui.variant]);

  return (
    <div ref={wrap} className="relative grid grid-cols-4 gap-2 sm:grid-cols-7">
      {box && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute left-0 top-0 z-10 rounded-2xl ring-2 ring-orange-500/70 shadow-[0_0_28px_-8px_rgba(249,115,22,0.55)] transition-[transform,width,height] duration-300 ease-out motion-reduce:transition-none"
          style={{ width: box.w, height: box.h, transform: `translate(${box.x}px, ${box.y}px)` }}
        />
      )}
      {VARIANTS.map((v) => (
        <button
          key={v}
          ref={(el) => { tiles.current[v] = el; }}
          type="button"
          onClick={() => ui.setVariant(v)}
          className="glass group/tile relative flex flex-col items-center gap-1.5 overflow-hidden rounded-2xl p-1.5 pb-2 transition-shadow duration-200"
        >
          <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-16 opacity-0 transition-opacity duration-300 [background:radial-gradient(ellipse_70%_100%_at_50%_0%,rgba(249,115,22,0.22),transparent_72%)] group-hover/tile:opacity-100" />
          <span className="relative grid aspect-square w-full place-items-center rounded-xl bg-gradient-to-b from-foreground/[0.07] to-transparent">
            <Glyph nodes={props.glyph.nodes} variant={v} size={30} accent={ui.accent} className={cn("text-foreground transition-transform duration-300 group-hover/tile:scale-110", ui.variant === v && "scale-110")} />
          </span>
          <span className={cn("relative text-[0.75rem] capitalize", ui.variant === v ? "font-medium text-foreground" : "text-muted-foreground")}>{look(v)}</span>
        </button>
      ))}
    </div>
  );
}

/** Like the completeness card on a brand page: which looks this glyph draws fully, and where it falls back. */
function Coverage({ glyph }: { glyph: GlyphData }) {
  const { t } = useLabels();
  const [open, setOpen] = useState(false);
  const lineOnly = useMemo(() => renderIcon(glyph.nodes, { variant: "fill" }).meta.fallback, [glyph.nodes]);
  const full = lineOnly ? 4 : VARIANTS.length;
  return (
    <div className="glass rounded-2xl">
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className="flex w-full items-center gap-2 px-4 py-3 text-start text-xs">
        <span className="font-medium">{t("uikit.detail.looks")}</span>
        <span className="ms-auto text-muted-foreground">{full}/{VARIANTS.length}</span>
        <UiGlyph name="chevron-down" className={cn("size-3.5 text-muted-foreground transition-transform", open && "rotate-180")} />
      </button>
      {open && (
        <p className="border-t px-4 py-3 text-[0.75rem] leading-relaxed text-muted-foreground">
          {lineOnly
            ? t("uikit.detail.lineOnly")
            : t("uikit.detail.allLooks")}
        </p>
      )}
    </div>
  );
}

function CommandRow(props: { tag: string; text: string }) {
  const { t } = useLabels();
  const [done, copy] = useCopy();
  return (
    <div className="glass flex min-w-0 items-center gap-3 rounded-xl px-3 py-2">
      <span className="shrink-0 rounded-md bg-orange-500/10 px-1.5 py-0.5 text-[0.75rem] font-semibold text-orange-400">{props.tag}</span>
      <code className="min-w-0 flex-1 truncate font-mono text-[0.75rem] text-muted-foreground">{props.text}</code>
      <button type="button" aria-label={t("uikit.card.copyWhat", { what: props.tag })} onClick={() => copy(props.tag, props.text)} className="text-muted-foreground transition-colors hover:text-foreground">
        {done === props.tag ? <UiGlyph name="check" className="size-4 text-emerald-400" /> : <UiGlyph name="copy" className="size-4" />}
      </button>
    </div>
  );
}

function RelatedIcons({ items }: { items: GlyphData[] }) {
  const ui = useUi();
  return items.map((g) => (
    <Link key={g.slug} href={`/ui/${g.slug}`} title={g.slug} className="flex min-w-0 flex-col items-center gap-1.5 rounded-2xl border bg-card/60 p-2.5 transition-colors hover:border-foreground/25">
      <Glyph nodes={g.nodes} variant={ui.variant} size={30} accent={ui.accent} className="text-foreground" />
      <span className="w-full truncate text-center text-[0.75rem] text-muted-foreground">{g.slug}</span>
    </Link>
  ));
}

export function Detail({ glyph }: { glyph: GlyphData }) {
  const ui = useUi();
  const { t, look, locale } = useLabels();
  const [done, copy] = useCopy();
  const { setSample, setNaturalInk } = ui;
  const { resolvedTheme } = useTheme();
  const naturalHex = defaultColorHex(glyph.slug, resolvedTheme === "dark");
  // In natural mode every drawing on the page takes the icon's own colour, and fades to it.
  useEffect(() => {
    setNaturalInk(naturalHex ?? "");
    return () => setNaturalInk("");
  }, [naturalHex, setNaturalInk]);
  useEffect(() => {
    setSample(glyph.slug);
    return () => setSample(null);
  }, [glyph.slug, setSample]);
  const svg = svgText(glyph.nodes, ui.variant, 24, ui.accent, ui.lab, glyph.slug);
  const tint = ui.accent || (ui.colorMode === "natural" ? defaultColorHex(glyph.slug) : null) || "#111111";
  const related = GLYPHS.filter((g) => g.category === glyph.category && g.slug !== glyph.slug).slice(0, 10);
  const title = glyph.slug.replace(/-/g, " ");

  return (
    <div className="relative mx-auto flex w-full max-w-[1240px] flex-col gap-6">
      <nav className="flex items-center gap-1.5 text-xs text-muted-foreground" aria-label={t("uikit.breadcrumb")}>
        <Link href="/ui" className="hover:text-foreground">{t("nav.uiIcons")}</Link>
        <UiGlyph name="chevron-right" className="size-3.5" />
        <button type="button" onClick={() => ui.runOnList(() => { ui.setCategory(glyph.category); ui.setSet("all"); ui.setQuery(""); })} className="hover:text-foreground">{glyph.category}</button>
        <UiGlyph name="chevron-right" className="size-3.5" />
        <span className="text-foreground">{glyph.slug}</span>
      </nav>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,260px)_minmax(0,1fr)] 2xl:grid-cols-[minmax(0,260px)_minmax(0,1fr)_15rem]">
        {/* One ad: under the quality card below 2xl, at the top of its own right column from 2xl. `contents` and order-* move it without a second copy. */}
        <aside className="grid gap-3 sm:grid-cols-[minmax(0,220px)_minmax(0,1fr)] sm:content-start lg:sticky lg:top-[4.4rem] lg:flex lg:max-h-[calc(100dvh-5rem)] lg:flex-col lg:self-start lg:overflow-y-auto lg:*:shrink-0 lg:[scrollbar-width:thin] 2xl:contents">
          <div className="contents 2xl:sticky 2xl:top-[4.4rem] 2xl:col-start-1 2xl:row-start-1 2xl:flex 2xl:min-w-0 2xl:flex-col 2xl:gap-3 2xl:self-start">
          <div className="mx-auto w-full max-w-[260px] sm:row-span-3 sm:mx-0 sm:max-w-none">
            <Preview glyph={glyph} />
          </div>
          <div className="order-1 flex min-w-0 flex-col gap-3 empty:hidden">
            <Coverage glyph={glyph} />
            <UiQualityCard glyph={glyph} />
          </div>
          <div className="order-3 flex min-w-0 flex-col gap-3">
            <dl className="glass grid grid-cols-2 gap-y-2.5 rounded-2xl p-4 text-xs">
              <dt className="text-[0.75rem] font-semibold uppercase tracking-wider text-muted-foreground">{t("uikit.detail.grid")}</dt><dd className="text-end">{t("uikit.detail.gridValue")}</dd>
              <dt className="text-[0.75rem] font-semibold uppercase tracking-wider text-muted-foreground">{t("uikit.detail.looks")}</dt><dd className="text-end">{VARIANTS.length}</dd>
              <dt className="text-[0.75rem] font-semibold uppercase tracking-wider text-muted-foreground">{t("uikit.detail.category")}</dt><dd className="text-end">{glyph.category}</dd>
              <dt className="text-[0.75rem] font-semibold uppercase tracking-wider text-muted-foreground">{t("uikit.detail.color")}</dt><dd className="text-end">{ui.accent || (ui.colorMode === "natural" && defaultColorName(glyph.slug)) || "currentColor"}</dd>
            </dl>
            <div className="glass flex flex-wrap gap-1.5 rounded-2xl p-4">
              {glyph.tags.slice(0, 8).map((t) => <span key={t} className="rounded-full border px-2.5 py-0.5 text-[0.75rem] text-muted-foreground">{t}</span>)}
              {glyph.tags.length === 0 && <span className="text-xs text-muted-foreground">{t("uikit.detail.noTags")}</span>}
            </div>
          </div>
          </div>
          <div className="order-2 flex min-w-0 flex-col gap-4 2xl:sticky 2xl:top-[4.4rem] 2xl:col-start-3 2xl:row-start-1 2xl:self-start">
            <div className="empty:hidden">
              <CarbonAd key={glyph.slug} />
            </div>
            {related.length > 0 && (
              <div className="hidden 2xl:block">
                <Section title={t("uikit.detail.moreIn", { category: glyph.category })}>
                  <div className="grid grid-cols-3 gap-2">
                    <RelatedIcons items={related} />
                  </div>
                </Section>
              </div>
            )}
          </div>
        </aside>

        <div className="flex min-w-0 flex-col gap-5 2xl:col-start-2 2xl:row-start-1">
          <header className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h1 className="text-2xl font-bold capitalize tracking-tight">{title}</h1>
              <p className="mt-0.5 text-xs text-muted-foreground">{t("uikit.detail.subtitle", { slug: glyph.slug, category: glyph.category })}</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button type="button" onClick={() => copy("svg", svg)} className="inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-[0.8125rem] text-muted-foreground transition-colors hover:text-foreground">
                {done === "svg" ? <UiGlyph name="check" className="size-4 text-emerald-400" /> : <UiGlyph name="copy" className="size-4" />} {done === "svg" ? t("uikit.card.copied") : t("uikit.card.copyWhat", { what: "SVG" })}
              </button>
              <OpenInEditorMenu svg={svg} title={title} slug={glyph.slug} />
              <DownloadMenu
                svgContent={svg}
                rasterSvg={svg.replace(/currentColor/g, tint)}
                rasterNote={ui.accent ? t("uikit.detail.rasterPicked") : t("uikit.detail.rasterBlack")}
                currentPath=""
                slug={glyph.slug}
                title={title}
                activeVariant={ui.variant}
              />
            </div>
            {brandForUiMark(glyph.slug) && (
              <Link href={`/icon/${brandForUiMark(glyph.slug)}`} className="mt-3 inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-[0.8125rem] text-muted-foreground transition-colors hover:border-orange-500/50 hover:text-foreground">
                <img src={`/icons/${brandForUiMark(glyph.slug)}/default.svg`} alt="" width={20} height={20} className="size-5 object-contain" />
                {t("uikit.detail.officialLogo")}
                <UiGlyph name="arrow-up-right" className="size-4 text-orange-500" />
              </Link>
            )}
          </header>

          <Section title={t("uikit.detail.looks")} aside={<span className="flex items-center gap-3"><span className="hidden lg:inline">{t("uikit.detail.looksHint")}</span><StyleBar /></span>}>
            <LookPicker glyph={glyph} />
          </Section>

          

          <div className="grid min-w-0 grid-cols-1 gap-2">
            <CommandRow tag="CLI" text={`npx @thesvg/cli add ui:${glyph.slug}${ui.variant === "outline" ? "" : ` --look ${ui.variant}`}`} />
            <CommandRow tag="CDN" text={`thesvg.org/ui/${glyph.slug}/${ui.variant}.svg`} />
          </div>

          <CodeBlock svg={svg} slug={glyph.slug} look={ui.variant} customized={Object.keys(ui.lab).length > 0} />

          <Section title={t("uikit.detail.inContext")} aside={t("uikit.detail.inContextHint")}>
            <InContext glyph={glyph} />
          </Section>

          <Section title={t("uikit.detail.opticalSizes")}>
            <div className="flex items-end gap-6 rounded-2xl border bg-card/60 p-5">
              {SIZES.map((s) => (
                <div key={s} className="flex flex-col items-center gap-2">
                  <Glyph nodes={glyph.nodes} variant={ui.variant} size={s} accent={ui.accent} className="text-foreground" />
                  <span className="text-[0.75rem] text-muted-foreground">{s}px</span>
                </div>
              ))}
            </div>
          </Section>

          {related.length > 0 && (
            <div className="2xl:hidden">
              <Section title={t("uikit.detail.moreIn", { category: glyph.category })}>
                <div className="grid grid-cols-5 gap-2 sm:grid-cols-10">
                  <RelatedIcons items={related} />
                </div>
              </Section>
            </div>
          )}

          <section className="rounded-2xl border bg-card/40 p-5 text-sm leading-relaxed text-muted-foreground">
            <h2 className="mb-2 text-sm font-semibold text-foreground">{t("uikit.detail.aboutTitle", { title })}</h2>
            <p>
              {t("uikit.detail.aboutBody", { title, category: glyph.category.toLowerCase(), count: VARIANTS.length, looks: new Intl.ListFormat(locale, { type: "conjunction" }).format((["outline", "glass", "duotone", "offset", "fill", "glass-outline", "depth"] as const).map(look)) })}
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
