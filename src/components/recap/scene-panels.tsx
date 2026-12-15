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
      <div className="absolute inset-x-0 bottom-[16%] flex flex-col items-center gap-6 px-6">
        <div className="flex min-h-24 flex-wrap items-center justify-center gap-3">
          {searches.map((s, qi) =>
            s.results.map((r, j) => (
              <div key={`${s.query}-${r.slug}`} data-res="" data-qi={qi} data-j={j} className="flex w-24 flex-col items-center gap-1 opacity-0 will-change-transform">
                <div className={`flex h-20 w-20 items-center justify-center rounded-2xl p-4 shadow-md ring-1 ring-black/5 ${r.logo.tile}`}>
                  <img src={r.logo.src} alt={r.logo.alt} className="max-h-full max-w-full object-contain" />
                </div>
                <span className="w-full truncate text-center text-[11px] text-[var(--muted)]">{r.title}</span>
              </div>
            )),
          )}
        </div>
        <div className="flex w-[min(34rem,90vw)] items-center gap-3 rounded-2xl border border-orange-400 bg-white px-5 py-4 font-mono text-neutral-900 shadow-[0_0_40px_rgba(255,106,0,0.25)]">
          <span className="text-orange-600">&gt;</span>
          <span data-typed="" className="flex-1" />
          <span className="h-5 w-2 animate-pulse bg-orange-500" />
          <span data-count="" className="text-xs tracking-wider text-neutral-500 uppercase" />
        </div>
      </div>
    </div>
  );
}

const LEVEL_CLASSES = ["bg-white/[0.06]", "bg-orange-950", "bg-orange-800", "bg-orange-600", "bg-orange-400"] as const;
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
      <div className="absolute inset-x-0 top-[18%] flex flex-col items-center px-6">
        <div onPointerMove={onMove} onPointerLeave={() => setHover(null)} className="pointer-events-auto grid w-[min(62rem,92vw)] auto-cols-fr grid-flow-col grid-rows-7 gap-[3px]">
          {data.counts.map((count, i) => {
            const level = count === 0 ? 0 : Math.max(1, Math.ceil((Math.sqrt(count) / Math.sqrt(peak)) * LEVEL_STEPS));
            return <div key={i} data-cell={i} className={`aspect-square rounded-[4px] opacity-0 transition-transform hover:scale-125 ${LEVEL_CLASSES[level]} ${i === data.busiestIndex ? "ring-2 ring-orange-300" : ""}`} />;
          })}
        </div>
        <p data-busiest className="mt-6 h-4 font-mono text-xs tracking-wider text-[var(--accent)] uppercase opacity-0">{hover ?? data.busiestLabel}</p>
        <p className="mt-1 text-sm text-[var(--muted)]">{data.activeDays} days with new icons. Hover a square.</p>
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
            <span>github · thesvg · new issue</span>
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
      <div data-orbit className="absolute top-[40%] left-1/2 h-0 w-0 [transform-style:preserve-3d]">
        {pairs.map((pair, i) => (
          <div key={pair.title} data-card={i} className="absolute top-0 left-0 w-[9.5rem] -translate-x-1/2 -translate-y-1/2 [transform-style:preserve-3d] sm:w-44">
            <div data-flip className="relative aspect-[4/5] [transform-style:preserve-3d]">
              <div className="absolute inset-0 flex flex-col rounded-3xl bg-[#fffaf3] p-3 shadow-2xl [backface-visibility:hidden]">
                <div className={`flex flex-1 items-center justify-center rounded-2xl p-4 ${pair.after.tile}`}>
                  <img src={pair.after.src} alt={pair.after.alt} className="max-h-full max-w-full object-contain" loading="lazy" />
                </div>
                <p className="mt-2 truncate text-center text-xs font-semibold text-neutral-800">{pair.title}</p>
                <p className="text-center font-mono text-[9px] tracking-widest text-orange-600 uppercase">now</p>
              </div>
              <div className="absolute inset-0 flex flex-col rounded-3xl bg-neutral-800 p-3 shadow-2xl [backface-visibility:hidden] [transform:rotateY(180deg)]">
                <div className={`flex flex-1 items-center justify-center rounded-2xl p-4 opacity-80 ${pair.before.tile}`}>
                  <img src={pair.before.src} alt={pair.before.alt} className="max-h-full max-w-full object-contain" loading="lazy" />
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

export interface NumberSlam {
  value: number;
  label: string;
  sub: string;
}

export function NumbersPanel({ slams }: { slams: NumberSlam[] }) {
  return (
    <div data-panel="nums" className="invisible absolute inset-0 opacity-0">
      {slams.map((n, i) => (
        <div key={n.label} data-num={i} className="absolute inset-0 flex flex-col items-center justify-center px-6 text-center opacity-0 will-change-transform">
          <p data-num-value className="text-[clamp(5rem,22vw,17rem)] leading-none font-bold tracking-tighter text-[var(--ink)] tabular-nums">0</p>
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
  lookSlug: string;
}

export function UiBurstPanel({ data }: { data: UiBurstData }) {
  return (
    <div data-panel="ui" className="invisible absolute inset-0 opacity-0">
      <div className="absolute inset-0 overflow-hidden" aria-hidden="true">
        {data.burstSlugs.map((slug) => (
          <img key={slug} data-ub loading="eager" src={`/ui/${slug}/${data.looks.includes("glass") ? "glass" : data.looks[0]}.svg`} alt="" className="absolute top-1/2 left-1/2 h-14 w-14 opacity-0 will-change-transform sm:h-20 sm:w-20" />
        ))}
      </div>
      <div data-ubnum className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <p data-ubvalue className="text-[clamp(4rem,16vw,12rem)] leading-none font-bold tracking-tighter text-[var(--ink)] tabular-nums">0</p>
        <p className="mt-2 text-xl font-semibold text-[var(--accent)] sm:text-3xl">UI icons, drawn in-house</p>
        <p className="mt-2 text-[var(--muted)]">{data.sets} sets. {data.looks.length} looks each.</p>
      </div>
      <div data-looks className="absolute inset-x-0 bottom-[16%] flex flex-wrap items-end justify-center gap-3 px-4 opacity-0 sm:gap-6">
        {data.looks.map((look) => (
          <figure key={look} data-look className="flex w-20 flex-col items-center gap-2 opacity-0 sm:w-24">
            <div className="flex h-20 w-20 items-center justify-center rounded-3xl p-3 sm:h-24 sm:w-24 border border-[var(--glass-line)] bg-[var(--glass)] shadow-[inset_0_1px_0_rgba(255,255,255,0.55),0_24px_60px_-24px_rgba(10,10,10,0.45)]">
              <img src={`/ui/${data.lookSlug}/${look}.svg`} alt={`${data.lookSlug} in the ${look} look`} className="h-full w-full" loading="eager" />
            </div>
            <figcaption className="font-mono text-[10px] tracking-wider text-[var(--muted)] uppercase">{look}</figcaption>
          </figure>
        ))}
      </div>
    </div>
  );
}
