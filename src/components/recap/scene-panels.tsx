import Link from "next/link";
import { useState, type PointerEvent, type ReactNode } from "react";
import type { SceneLogo } from "./fall-scene";

export interface SearchPanelData {
  query: string;
  total: number;
  results: { slug: string; title: string; logo: SceneLogo }[];
}

export interface SpotlightData {
  title: string;
  hex: string;
  license: string;
  variants: string[];
  supersedes: string;
  cdn: string;
}

export interface ArchivePair {
  title: string;
  before: SceneLogo;
  after: SceneLogo;
}

export interface CalendarPanelData {
  startIso: string;
  counts: number[];
  busiestIndex: number;
  busiestLabel: string;
  activeDays: number;
}

/** Final resting place of each ring card, as a fraction of half the viewport, plus its tilt in degrees. */
export const RING_SLOTS: { x: number; y: number; tilt: number }[] = [
  { x: -0.62, y: -0.58, tilt: -4 },
  { x: 0.0, y: -0.8, tilt: 0 },
  { x: 0.56, y: -0.48, tilt: 3 },
  { x: 0.66, y: 0.08, tilt: 0 },
  { x: 0.58, y: 0.56, tilt: 3 },
  { x: -0.05, y: 0.82, tilt: 0 },
  { x: -0.62, y: 0.62, tilt: -3 },
];

const MONO = "font-mono text-[10px] tracking-wider uppercase";

function RingCard({ index, className, children }: { index: number; className: string; children: ReactNode }) {
  return (
    <div data-ring={index} className={`absolute top-1/2 left-1/2 opacity-0 will-change-transform ${className}`}>
      {children}
    </div>
  );
}

export function SpotlightPanel({ data }: { data: SpotlightData }) {
  return (
    <div data-panel="spot" className="invisible absolute inset-0 opacity-0">
      <RingCard index={0} className="w-72">
        <p className={`${MONO} mb-2 text-[var(--muted)]`}>Issue #1741 · icons</p>
        <div className="rounded-2xl rounded-bl-sm bg-orange-400 px-4 py-3 text-base font-semibold text-neutral-900 shadow-md">Icon update: support mono for C# (csharp)</div>
        <div className="mt-2 ml-6 rounded-2xl bg-white/90 px-4 py-2 text-sm text-neutral-700 shadow">Missing variant: light, dark, mono or wordmark</div>
      </RingCard>
      <RingCard index={1} className="w-56">
        <div className="rounded-2xl p-3 border border-[var(--glass-line)] bg-[var(--glass)] shadow-[inset_0_1px_0_rgba(255,255,255,0.55),0_24px_60px_-24px_rgba(10,10,10,0.45)]">
          <p className={`${MONO} text-[var(--accent)]`}>Rule</p>
          <p className="mt-1 text-sm font-semibold text-[var(--ink)]">Old marks stay as legacy entries, never overwritten.</p>
        </div>
      </RingCard>
      <RingCard index={2} className="w-72">
        <div className="rounded-2xl p-4 font-mono text-xs text-[var(--ink)] border border-[var(--glass-line)] bg-[var(--glass)] shadow-[inset_0_1px_0_rgba(255,255,255,0.55),0_24px_60px_-24px_rgba(10,10,10,0.45)]">
          <p className="text-[var(--muted)]">registry · {data.supersedes}</p>
          <p className="mt-2">&gt; supersededBy <span className="text-[var(--accent)]">{data.title.toLowerCase()}</span></p>
          <p className="mt-1 text-[var(--muted)]">Both sides link, or CI fails.</p>
        </div>
      </RingCard>
      <RingCard index={3} className="w-52">
        <div className="rounded-2xl p-3 border border-[var(--glass-line)] bg-[var(--glass)] shadow-[inset_0_1px_0_rgba(255,255,255,0.55),0_24px_60px_-24px_rgba(10,10,10,0.45)]">
          <p className={`${MONO} text-[var(--accent)]`}>Rule</p>
          <p className="mt-1 text-sm font-semibold text-[var(--ink)]">Brand marks are never recoloured.</p>
        </div>
      </RingCard>
      <RingCard index={4} className="w-72">
        <div className="rounded-2xl p-4 text-neutral-900 border border-[var(--glass-line)] bg-[var(--glass)] shadow-[inset_0_1px_0_rgba(255,255,255,0.55),0_24px_60px_-24px_rgba(10,10,10,0.45)]">
          <p className={`${MONO} text-neutral-500`}>Pull request #1749</p>
          <p className="mt-1 text-base font-semibold">Docker rebrand, new cloud and Kubernetes icons</p>
          <p className="mt-2 text-xs text-neutral-600">Azure +27 · AWS +4 · GCP +7 · Kubernetes +3</p>
        </div>
      </RingCard>
      <RingCard index={5} className="w-60">
        <div className="rounded-2xl p-3 border border-[var(--glass-line)] bg-[var(--glass)] shadow-[inset_0_1px_0_rgba(255,255,255,0.55),0_24px_60px_-24px_rgba(10,10,10,0.45)]">
          <p className={`${MONO} text-[var(--accent)]`}>Rule</p>
          <p className="mt-1 text-sm font-semibold text-[var(--ink)]">Every icon stays under 50 KB.</p>
        </div>
      </RingCard>
      <RingCard index={6} className="w-60">
        <div className="rounded-2xl p-3 border border-[var(--glass-line)] bg-[var(--glass)] shadow-[inset_0_1px_0_rgba(255,255,255,0.55),0_24px_60px_-24px_rgba(10,10,10,0.45)]">
          <p className={`${MONO} text-[var(--accent)]`}>Rule</p>
          <p className="mt-1 text-sm font-semibold text-[var(--ink)]">Variants for light, dark and mono, where the brand allows.</p>
        </div>
      </RingCard>

      <div data-center className="absolute top-1/2 left-1/2 w-[min(34rem,86vw)] opacity-0 will-change-transform">
        <div className="rounded-2xl bg-[#0b0c10] p-5 font-mono text-sm text-neutral-200 shadow-[0_0_60px_rgba(255,106,0,0.35)] ring-2 ring-orange-500">
          <div className="flex items-center justify-between text-xs text-neutral-500">
            <span>icon · {data.title.toLowerCase()}</span>
            <span className="text-orange-400">DEC 2026</span>
          </div>
          <p className="mt-4"><span className="text-neutral-500">&gt;</span> variants: {data.variants.join(", ")}</p>
          <p className="mt-2"><span className="text-neutral-500">●</span> hex {data.hex} · licence {data.license}</p>
          <p data-hl className="mt-2 rounded bg-orange-950/70 px-2 py-1 text-orange-100"><span className="text-orange-400">&gt;</span> supersedes {data.supersedes}. Nothing is overwritten.</p>
          <p className="mt-2 break-all text-neutral-400"><span className="text-neutral-500">└</span> {data.cdn}</p>
        </div>
      </div>
    </div>
  );
}

export function SearchPanel({ searches }: { searches: SearchPanelData[] }) {
  return (
    <div data-panel="search" className="invisible absolute inset-0 opacity-0">
      <div className="absolute inset-x-0 top-[17%] bottom-[16%] flex flex-col items-center justify-center gap-10 px-4 sm:pl-[22%]">
        <div className={`flex w-[min(40rem,92vw)] items-center gap-3 rounded-[1.75rem] px-6 py-5 font-mono text-lg text-[var(--ink)] ${GLASS_TILE} shadow-[0_0_60px_rgba(249,115,22,0.3)]`}>
          <span className="text-[var(--accent)]">&gt;</span>
          <span data-typed="" className="flex-1" />
          <span className="h-6 w-2 animate-pulse bg-orange-500" />
          <span data-count="" className="rounded-full bg-orange-500 px-3 py-1 text-xs font-semibold tracking-wider text-neutral-950 uppercase empty:hidden" />
        </div>
        <div className="relative h-[17rem] w-[min(54rem,94vw)] sm:h-[19rem]">
          <div className="absolute inset-0 grid grid-cols-3 content-start justify-items-center gap-x-4 gap-y-5 sm:grid-cols-6" aria-hidden="true">
            {Array.from({ length: 12 }, (_, i) => (
              <div key={i} data-skel="" className="aspect-square w-full max-w-28 animate-pulse rounded-[1.6rem] border border-[var(--glass-line)] bg-[var(--glass)] opacity-0" />
            ))}
          </div>
          {searches.map((s, qi) => (
            <div key={s.query} className="absolute inset-0 grid grid-cols-3 content-start justify-items-center gap-x-4 gap-y-5 sm:grid-cols-6">
              {s.results.map((r, j) => (
                <div key={`${s.query}-${r.slug}`} data-res="" data-qi={qi} data-j={j} className="flex w-full max-w-28 flex-col items-center gap-2 opacity-0 will-change-transform">
                  <div className={`flex aspect-square w-full items-center justify-center rounded-[1.6rem] p-5 shadow-xl ring-1 ring-black/5 ${r.logo.tile}`}>
                    <img src={r.logo.src} alt={r.logo.alt} className="h-full w-full object-contain drop-shadow-[0_5px_12px_rgba(0,0,0,0.45)]" />
                  </div>
                  <span className="w-full truncate text-center text-xs font-medium text-[var(--ink)]">{r.title}</span>
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

const LEVEL_CLASSES = ["bg-white/[0.07]", "bg-[#3a2a1f]", "bg-[#7c2d12]", "bg-[#c2410c]", "bg-[#f97316]"] as const;
const LEVEL_STEPS = 4;

const DAY_MS = 86_400_000;

function dayLabel(startIso: string, index: number, count: number): string {
  const date = new Date(Date.parse(`${startIso}T00:00:00Z`) + index * DAY_MS);
  const when = date.toLocaleDateString("en-US", { month: "long", day: "numeric", timeZone: "UTC" });
  return count === 0 ? `${when}: quiet day` : `${when}: ${count.toLocaleString("en-US")} icon${count === 1 ? "" : "s"}`;
}

export function CalendarPanel({ data }: { data: CalendarPanelData }) {
  const peak = Math.max(...data.counts, 1);
  const [hover, setHover] = useState<string | null>(null);
  const onMove = (e: PointerEvent<HTMLDivElement>): void => {
    const cell = (e.target as HTMLElement).dataset.cell;
    if (cell === undefined) return;
    const i = Number(cell);
    setHover(dayLabel(data.startIso, i, data.counts[i]));
  };
  return (
    <div data-panel="cal" className="invisible absolute inset-0 opacity-0">
      <div className="absolute inset-0 flex flex-col items-center justify-center px-6 pb-[24vh]">
        <div className="mb-6 text-center">
          <p data-cal-date className="font-mono text-sm tracking-[0.25em] text-[var(--accent)] uppercase sm:text-base">March 7</p>
          <p data-cal-total className="text-[clamp(2.75rem,7vw,5.5rem)] leading-none font-bold tracking-tighter text-[var(--ink)] tabular-nums">0</p>
          <p className="mt-1 text-[var(--muted)]">icons shipped so far</p>
        </div>
        <div onPointerMove={onMove} onPointerLeave={() => setHover(null)} className="pointer-events-auto grid w-[min(86rem,92vw)] auto-cols-fr grid-flow-col grid-rows-7 gap-[3px]">
          {data.counts.map((count, i) => {
            const level = count === 0 ? 0 : Math.max(1, Math.ceil((Math.sqrt(count) / Math.sqrt(peak)) * LEVEL_STEPS));
            return <div key={i} data-cell={i} className={`aspect-square rounded-[4px] opacity-0 transition-transform hover:scale-125 ${LEVEL_CLASSES[level]} ${i === data.busiestIndex ? "ring-2 ring-orange-300" : ""}`} />;
          })}
        </div>
        <p data-busiest className="mt-8 font-mono text-sm tracking-wider text-[var(--accent)] uppercase opacity-0 sm:text-base">{hover ?? data.busiestLabel}</p>
        <div className="mt-2 flex items-center gap-2 text-xs text-[var(--muted)]" aria-hidden="true">
          less
          {LEVEL_CLASSES.map((c) => (
            <span key={c} className={`size-3 rounded-[3px] ${c}`} />
          ))}
          more
        </div>
        <p className="mt-2 text-sm text-[var(--muted)]">{data.activeDays} days with new icons. Hover a square.</p>
      </div>
    </div>
  );
}

export function ReportPanel() {
  return (
    <div data-panel="report" className="invisible absolute inset-0 opacity-0">
      <div className="absolute top-1/2 right-[6%] left-[6%] flex -translate-y-1/2 justify-end sm:left-[40%]">
        <div data-report-card className="w-full max-w-lg rounded-2xl bg-neutral-900 p-5 font-mono text-sm text-neutral-200 shadow-2xl will-change-transform">
          <div className="flex items-center justify-between text-xs text-neutral-500">
            <span>github · theSVG · new issue</span>
            <span className="text-orange-400">ICON UPDATE</span>
          </div>
          <p className="mt-4 text-neutral-500">Title</p>
          <p className="mt-1 min-h-6 text-neutral-100"><span data-r-typed="" /><span className="ml-0.5 inline-block h-4 w-1.5 animate-pulse bg-orange-500 align-middle" /></p>
          <p className="mt-4 text-neutral-500">What needs updating?</p>
          <p className="mt-1 text-neutral-300">Missing variant (light, dark, mono, wordmark)</p>
          <div className="mt-5 flex flex-wrap gap-3">
            <a href="https://github.com/glincker/thesvg/issues/new/choose" target="_blank" rel="noopener noreferrer" className="pointer-events-auto rounded-lg bg-orange-500 px-4 py-2 font-sans text-sm font-medium text-neutral-900">Open an issue</a>
            <Link href="/submit" className="pointer-events-auto rounded-lg border border-neutral-600 px-4 py-2 font-sans text-sm text-neutral-200">Submit an icon</Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export function CarouselPanel({ pairs }: { pairs: ArchivePair[] }) {
  return (
    <div data-panel="ring" className="invisible absolute inset-0 opacity-0 [perspective:1400px]">
      <div data-orbit className="absolute top-[44%] left-1/2 h-0 w-0 [transform-style:preserve-3d]">
        {pairs.map((pair, i) => (
          <div key={pair.title} data-card={i} className="absolute top-0 left-0 w-[10.5rem] -translate-x-1/2 -translate-y-1/2 [transform-style:preserve-3d] sm:w-52">
            <div data-flip className="relative aspect-[4/5] [transform-style:preserve-3d]">
              <div className="absolute inset-0 flex flex-col rounded-3xl bg-[#fffaf3] p-3 shadow-2xl [backface-visibility:hidden]">
                <div className={`flex flex-1 items-center justify-center rounded-2xl p-4 ${pair.after.tile}`}>
                  <img src={pair.after.src} alt={pair.after.alt} className="h-full w-full object-contain drop-shadow-[0_5px_12px_rgba(0,0,0,0.45)]" loading="lazy" />
                </div>
                <p className="mt-2 truncate text-center text-xs font-semibold text-neutral-800">{pair.title}</p>
                <p className="text-center font-mono text-[9px] tracking-widest text-orange-600 uppercase">now</p>
              </div>
              <div className="absolute inset-0 flex flex-col rounded-3xl bg-neutral-800 p-3 shadow-2xl [backface-visibility:hidden] [transform:rotateY(180deg)]">
                <div className={`flex flex-1 items-center justify-center rounded-2xl p-4 opacity-80 ${pair.before.tile}`}>
                  <img src={pair.before.src} alt={pair.before.alt} className="h-full w-full object-contain drop-shadow-[0_5px_12px_rgba(0,0,0,0.45)]" loading="lazy" />
                </div>
                <p className="mt-2 truncate text-center text-xs font-semibold text-neutral-300">{pair.title}</p>
                <p className="text-center font-mono text-[9px] tracking-widest text-neutral-500 uppercase">before</p>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export interface GrowthMonth {
  label: string;
  added: number;
  total: number;
}

/** The library month by month: bars grow in turn while a counter rolls up, then the whole year lands as one number. */
export function GrowthPanel({ months, year }: { months: GrowthMonth[]; year: number }) {
  const max = Math.max(...months.map((m) => m.total), 1);
  return (
    <div data-panel="growth" className="invisible absolute inset-0 opacity-0">
      <div className="absolute inset-0 flex flex-col items-center justify-center px-6">
        <p data-g-month className="text-xl font-semibold tracking-[0.2em] text-[var(--accent)] uppercase sm:text-2xl">{months[0]?.label}</p>
        <p data-g-total className="mt-1 text-[clamp(4.5rem,17vw,13rem)] leading-none font-bold tracking-tighter text-[var(--ink)] tabular-nums">0</p>
        <p data-g-sub className="mt-1 text-lg text-[var(--muted)] sm:text-2xl">icons in the library</p>
        <div className="mt-10 flex h-[26vh] w-full max-w-4xl items-end gap-2 sm:gap-3" aria-hidden="true">
          {months.map((m) => (
            <div key={m.label} className="flex h-full flex-1 flex-col items-center justify-end gap-2">
              <div data-g-bar data-h={(m.total / max).toFixed(4)} className="min-h-0 w-full flex-1 origin-bottom [transform:scaleY(0)] rounded-t-2xl bg-gradient-to-t from-orange-600 to-orange-300 shadow-[0_0_24px_rgba(249,115,22,0.35)]" />
              <span data-g-label className="text-[10px] tracking-widest text-[var(--muted)] uppercase sm:text-xs">{m.label.slice(0, 3)}</span>
            </div>
          ))}
        </div>
        <p data-g-year className="mt-8 text-2xl font-bold tracking-tight text-[var(--ink)] opacity-0 sm:text-4xl">2026: <span className="text-[var(--accent)]">{year.toLocaleString("en-US")}</span> icons in one year.</p>
      </div>
    </div>
  );
}

export interface NumberSlam {
  value: number;
  label: string;
  sub: string;
  /** Shown after the number, for figures given in millions such as 19M. */
  suffix?: string;
  /** Slug of a brand icon shown above the figure, for milestones tied to a product such as npm. */
  icon?: string;
}

export function NumbersPanel({ slams }: { slams: NumberSlam[] }) {
  return (
    <div data-panel="nums" className="invisible absolute inset-0 opacity-0">
      {slams.map((n, i) => (
        <div key={n.label} data-num={i} className="absolute inset-0 flex flex-col items-center justify-center px-6 text-center opacity-0 will-change-transform">
          <span aria-hidden="true" className="pointer-events-none absolute top-1/2 left-1/2 size-[min(78vmin,52rem)] -translate-x-1/2 -translate-y-1/2">
            <span className="absolute inset-0 bg-[radial-gradient(var(--accent)_1.3px,transparent_1.9px)] [background-size:16px_16px] opacity-40 [mask-image:radial-gradient(circle,#000_18%,transparent_66%)]" />
            <span className="absolute inset-[6%] rounded-full border border-dashed border-[var(--accent)]/35 motion-safe:animate-[spin_46s_linear_infinite]">
              <span className="absolute -top-1.5 left-1/2 size-3 rounded-full bg-[var(--accent)] shadow-[0_0_18px_var(--accent)]" />
            </span>
            <span className="absolute inset-[20%] rounded-full border border-[var(--accent)]/20 motion-safe:animate-[spin_62s_linear_infinite_reverse]">
              <span className="absolute top-1/2 -right-1 size-2 rounded-full bg-[var(--ink)]/70" />
            </span>
          </span>
          {n.icon && (
            <span className="mb-4 flex size-16 items-center justify-center rounded-[1.4rem] bg-white p-3 shadow-[0_14px_34px_-14px_rgba(10,10,10,0.6)] sm:size-20">
              <img src={`/icons/${n.icon}/default.svg`} alt="" className="h-full w-full object-contain" />
            </span>
          )}
          <p data-num-value data-suffix={n.suffix ?? ""} className="text-[clamp(5rem,22vw,17rem)] leading-none font-bold tracking-tighter text-[var(--ink)] tabular-nums">0</p>
          <p className="mt-2 text-2xl font-semibold text-[var(--accent)] sm:text-4xl">{n.label}</p>
          <p className="mt-3 max-w-md text-[var(--muted)]">{n.sub}</p>
        </div>
      ))}
    </div>
  );
}

export interface UiBurstData {
  total: number;
  sets: number;
  looks: string[];
  burstSlugs: string[];
  ambientSlugs: string[];
  lookSlug: string;
}

const AMBIENT_SIZE = ["size-8", "size-10", "size-12", "size-9", "size-14", "size-10"];
const AMBIENT_TILT = ["rotate-0", "-rotate-12", "rotate-12", "rotate-6", "-rotate-6", "rotate-3", "-rotate-3"];
const AMBIENT_DELAY = ["[animation-delay:0s]", "[animation-delay:-2s]", "[animation-delay:-4s]", "[animation-delay:-6s]", "[animation-delay:-8s]"];
const GLASS_TILE = "border border-[var(--glass-line)] bg-[var(--glass)] shadow-[inset_0_1px_0_rgba(255,255,255,0.55),0_14px_30px_-18px_rgba(10,10,10,0.45)]";

/** Icons snap into a grid of glass tiles, then a wave restyles every tile through all the looks. */
export function UiBurstPanel({ data }: { data: UiBurstData }) {
  return (
    <div data-panel="ui" className="invisible absolute inset-0 opacity-0">
      <div aria-hidden="true" className="pointer-events-none absolute inset-[-4%] grid grid-cols-8 content-between gap-y-6 sm:grid-cols-12 lg:grid-cols-14">
        {data.ambientSlugs.map((slug, i) => (
          <span key={slug} className={`flex items-center justify-center ${AMBIENT_SIZE[i % AMBIENT_SIZE.length]} ${AMBIENT_TILT[(i * 7) % AMBIENT_TILT.length]} ${AMBIENT_DELAY[(i * 5) % AMBIENT_DELAY.length]} motion-safe:animate-[ui-drift_11s_ease-in-out_infinite]`}>
            <img src={`/ui/${slug}/outline.svg`} alt="" loading="lazy" className="size-full object-contain opacity-[0.16]" onError={(e) => (e.currentTarget.style.visibility = "hidden")} />
          </span>
        ))}
      </div>
      <div data-ugrid className="absolute inset-0 grid grid-cols-6 content-center gap-3 px-4 sm:grid-cols-8 sm:gap-4 lg:grid-cols-10 lg:px-14" aria-hidden="true">
        {data.burstSlugs.map((slug) => (
          <div key={slug} data-utile={slug} className={`flex aspect-square items-center justify-center rounded-[1.5rem] opacity-0 will-change-transform ${GLASS_TILE}`}>
            <img data-uimg src={`/ui/${slug}/${data.looks[0]}.svg`} alt="" className="h-3/5 w-3/5" onError={(e) => (e.currentTarget.style.visibility = "hidden")} />
          </div>
        ))}
      </div>
      <div className="pointer-events-none absolute inset-0 flex items-center justify-center px-4">
        <div data-ucenter className={`rounded-[2.5rem] px-8 py-7 text-center backdrop-blur-xl sm:px-14 ${GLASS_TILE}`}>
          <p data-ubvalue className="text-[clamp(3.5rem,13vw,10rem)] leading-none font-bold tracking-tighter text-[var(--ink)] tabular-nums">0</p>
          <p className="mt-2 text-xl font-semibold text-[var(--accent)] sm:text-3xl">UI icons, drawn in-house</p>
          <p className="mt-1 text-sm text-[var(--muted)]">{data.sets} sets. {data.looks.length} looks each, restyled live.</p>
          <ul className="mt-4 flex flex-wrap justify-center gap-1.5">
            {data.looks.map((look) => (
              <li key={look} data-ulook={look} className="rounded-full border border-[var(--glass-line)] px-2.5 py-1 font-mono text-[10px] tracking-wider text-[var(--muted)] uppercase transition-colors data-[on=true]:border-orange-500 data-[on=true]:bg-orange-500 data-[on=true]:text-neutral-950">{look}</li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
