import Link from "next/link";
import type { ReactNode } from "react";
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
        <div className="rounded-xl bg-neutral-900 p-3 text-neutral-100 shadow-lg">
          <p className={`${MONO} text-orange-400`}>Rule</p>
          <p className="mt-1 text-sm font-semibold">Old marks stay as legacy entries, never overwritten.</p>
        </div>
      </RingCard>
      <RingCard index={2} className="w-72">
        <div className="rounded-xl bg-neutral-900 p-4 font-mono text-xs text-neutral-200 shadow-lg">
          <p className="text-neutral-500">registry · {data.supersedes}</p>
          <p className="mt-2">&gt; supersededBy <span className="text-orange-400">{data.title.toLowerCase()}</span></p>
          <p className="mt-1 text-neutral-400">Both sides link, or CI fails.</p>
        </div>
      </RingCard>
      <RingCard index={3} className="w-52">
        <div className="rounded-xl bg-neutral-900 p-3 text-neutral-100 shadow-lg">
          <p className={`${MONO} text-orange-400`}>Rule</p>
          <p className="mt-1 text-sm font-semibold">Brand marks are never recoloured.</p>
        </div>
      </RingCard>
      <RingCard index={4} className="w-72">
        <div className="rounded-xl bg-[#fbfaf7] p-4 text-neutral-900 shadow-lg">
          <p className={`${MONO} text-neutral-500`}>Pull request #1749</p>
          <p className="mt-1 text-base font-semibold">Docker rebrand, new cloud and Kubernetes icons</p>
          <p className="mt-2 text-xs text-neutral-600">Azure +27 · AWS +4 · GCP +7 · Kubernetes +3</p>
        </div>
      </RingCard>
      <RingCard index={5} className="w-60">
        <div className="rounded-xl bg-neutral-900 p-3 text-neutral-100 shadow-lg">
          <p className={`${MONO} text-orange-400`}>Rule</p>
          <p className="mt-1 text-sm font-semibold">Every icon stays under 50 KB.</p>
        </div>
      </RingCard>
      <RingCard index={6} className="w-60">
        <div className="rounded-xl bg-neutral-900 p-3 text-neutral-100 shadow-lg">
          <p className={`${MONO} text-orange-400`}>Rule</p>
          <p className="mt-1 text-sm font-semibold">Variants for light, dark and mono, where the brand allows.</p>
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

export function CalendarPanel({ data }: { data: CalendarPanelData }) {
  const peak = Math.max(...data.counts, 1);
  return (
    <div data-panel="cal" className="invisible absolute inset-0 opacity-0">
      <div className="absolute inset-x-0 top-[18%] flex flex-col items-center px-6">
        <div className="grid w-[min(62rem,92vw)] auto-cols-fr grid-flow-col grid-rows-7 gap-[3px]">
          {data.counts.map((count, i) => {
            const level = count === 0 ? 0 : Math.max(1, Math.ceil((Math.sqrt(count) / Math.sqrt(peak)) * LEVEL_STEPS));
            return <div key={i} data-cell={i} className={`aspect-square rounded-[3px] opacity-0 ${LEVEL_CLASSES[level]} ${i === data.busiestIndex ? "ring-2 ring-orange-300" : ""}`} />;
          })}
        </div>
        <p data-busiest className="mt-6 font-mono text-xs tracking-wider text-[var(--accent)] uppercase opacity-0">{data.busiestLabel}</p>
        <p className="mt-1 text-sm text-[var(--muted)]">{data.activeDays} days with new icons.</p>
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

export function ClothesPanel({ pairs }: { pairs: ArchivePair[] }) {
  const split = Math.ceil(pairs.length / 2);
  const lines = [pairs.slice(0, split), pairs.slice(split)];
  return (
    <div data-panel="cloth" className="invisible absolute inset-0 opacity-0">
      {lines.map((line, li) => (
        <div key={li} data-line={li} className="absolute inset-x-0 h-1/3" data-count={line.length}>
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden="true">
            <path data-string="" d="M0 20 Q50 60 100 20" fill="none" stroke="rgba(255,240,225,0.55)" strokeWidth="0.4" vectorEffect="non-scaling-stroke" />
          </svg>
          {line.map((pair, i) => (
            <figure key={pair.title} data-pol={`${li}-${i}`} className="absolute top-0 left-0 w-[7vw] max-w-28 min-w-14 origin-top opacity-0 will-change-transform">
              <div className="rounded-sm bg-[#fbf6ef] p-1.5 shadow-lg">
                <div className={`flex aspect-square items-center justify-center rounded-[2px] p-2 ${pair.after.tile}`}>
                  <img src={pair.after.src} alt={pair.after.alt} className="max-h-full max-w-full object-contain" loading="lazy" />
                </div>
                <figcaption className="mt-1 flex items-center justify-between gap-1 text-[10px] leading-tight text-neutral-700">
                  <span className="truncate font-semibold">{pair.title}</span>
                  <img src={pair.before.src} alt={pair.before.alt} className="h-3 w-3 shrink-0 opacity-60" loading="lazy" />
                </figcaption>
              </div>
            </figure>
          ))}
        </div>
      ))}
    </div>
  );
}
