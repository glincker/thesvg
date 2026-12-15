import { CHAPTERS, IDEAS, MOVES, NEWS, NEXT_UP, COMING_SOON } from "@/data/recap-2026-story";
import { BrandName, withBrand } from "@/components/brand-name";
import type { RecapMonth } from "@/lib/recap-2026";

function SourceLink({ label, url }: { label: string; url: string }) {
  return (
    <a href={url} target="_blank" rel="noopener noreferrer" className="text-xs text-muted-foreground underline-offset-4 hover:underline">
      {label}
    </a>
  );
}

export function Ideas() {
  return (
    <section aria-labelledby="ideas" className="py-16">
      <h2 id="ideas" className="text-3xl font-bold tracking-tight">Ideas worth keeping</h2>
      <ol className="mt-10 space-y-16">
        {IDEAS.map((idea, i) => (
          <li key={idea.heading} className="recap-reveal grid gap-4 sm:grid-cols-[5rem_1fr]">
            <span className="text-5xl font-bold text-muted-foreground/40 tabular-nums">{String(i + 1).padStart(2, "0")}</span>
            <div>
              <h3 className="text-2xl font-semibold tracking-tight sm:text-3xl">{idea.heading}</h3>
              <p className="mt-3 max-w-2xl leading-relaxed text-muted-foreground">{idea.body}</p>
              <div className="mt-3">
                <SourceLink {...idea.source} />
              </div>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

/** Every claim in the fall-through scene links back to where it came from. */
export function Sources() {
  const groups = [
    { name: "The marks that moved", items: CHAPTERS.map((c) => ({ title: c.title, ...c.source })) },
    { name: "Also on the move", items: MOVES.map((m) => ({ title: m.slug, ...m.source })) },
    { name: "Around the icon world", items: NEWS.map((n) => ({ title: n.title, ...n.source })) },
  ];
  return (
    <section id="sources" className="py-16" aria-labelledby="sources-title">
      <h2 id="sources-title" className="text-3xl font-bold tracking-tight">Sources</h2>
      <div className="mt-8 grid gap-10 sm:grid-cols-3">
        {groups.map((group) => (
          <div key={group.name}>
            <h3 className="text-sm font-semibold">{group.name}</h3>
            <ul className="mt-3 space-y-2">
              {group.items.map((item) => (
                <li key={`${item.title}-${item.url}`} className="text-sm">
                  <span className="text-muted-foreground capitalize">{item.title.replace(/-/g, " ")}: </span>
                  <SourceLink label={item.label} url={item.url} />
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}

export function Next() {
  return (
    <section id="2027" className="py-24" aria-labelledby="next-title">
      <p className="font-mono text-xs tracking-widest text-orange-600 uppercase">next</p>
      <h2 id="next-title" className="mt-3 text-5xl font-bold tracking-tighter sm:text-7xl">2027, get ready.</h2>
      <p className="mt-4 max-w-xl text-muted-foreground">{withBrand("Starting 2027, theSVG expands from logos and icons into the wider world of design.")}</p>
      <ul className="mt-10 grid gap-4 sm:grid-cols-2">
        {NEXT_UP.map((item, i) => (
          <li key={item.title} className="recap-reveal rounded-3xl border border-border bg-card p-6">
            <span className="font-mono text-xs text-orange-600">{String(i + 1).padStart(2, "0")}</span>
            <h3 className="mt-2 text-xl font-semibold tracking-tight">{item.title}</h3>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{item.body}</p>
          </li>
        ))}
      </ul>
      <p className="recap-reveal mt-8 inline-flex items-center gap-2.5 rounded-full border border-orange-500/30 bg-orange-500/10 px-4 py-2 text-sm font-medium text-orange-700 dark:text-orange-300">
        <span className="relative flex size-2">
          <span className="absolute inline-flex size-full animate-ping rounded-full bg-orange-500/70" />
          <span className="relative inline-flex size-2 rounded-full bg-orange-500" />
        </span>
        {COMING_SOON}
      </p>
    </section>
  );
}

const CHART_W = 800;
const CHART_H = 250;
const BAR_W = 54;
const GLASS_DARK = "border border-white/10 bg-white/[0.04] shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_30px_80px_-30px_rgba(0,0,0,0.8)]";

interface YearChartsProps {
  months: RecapMonth[];
  collections: { name: string; count: number }[];
  total: number;
  launch: string;
}

/** The year in two dark glass panels: icons added per month with hover detail, and what the library is made of. */
export function YearCharts({ months, collections, total, launch }: Readonly<YearChartsProps>) {
  const peak = Math.sqrt(Math.max(...months.map((m) => m.added)));
  const step = CHART_W / months.length;
  const top = collections[0]?.count ?? 1;
  const yearTotal = months.reduce((n, m) => n + m.added, 0) || 1;
  return (
    <section className="py-16" aria-labelledby="growth">
      <div className="relative overflow-hidden rounded-[2.5rem] bg-neutral-950 p-6 text-[#fbf8f4] sm:p-10">
        <div className="pointer-events-none absolute -top-32 -left-24 h-96 w-96 rounded-full bg-orange-500/20 blur-3xl" />
        <p className="relative font-mono text-xs tracking-widest text-orange-400 uppercase">our year</p>
        <h2 id="growth" className="relative mt-3 text-4xl font-bold tracking-tighter sm:text-6xl">Month by month.</h2>
        <p className="relative mt-3 max-w-xl text-neutral-400">
          We opened on {launch} and the library has grown to {total.toLocaleString("en-US")} icons. Hover a bar. Heights use a square-root scale so the quiet months stay visible.
        </p>
        <div className={`relative mt-10 rounded-3xl p-4 sm:p-8 ${GLASS_DARK}`}>
          <svg viewBox={`0 0 ${CHART_W} ${CHART_H + 56}`} className="w-full overflow-visible" role="img" aria-label="Icons added each month">
            <defs>
              <linearGradient id="bar-fill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#fdba74" />
                <stop offset="0.45" stopColor="#f97316" />
                <stop offset="1" stopColor="#9a3412" />
              </linearGradient>
              <filter id="bar-glow" x="-40%" y="-20%" width="180%" height="140%">
                <feGaussianBlur stdDeviation="9" />
              </filter>
            </defs>
            {[0.25, 0.5, 0.75, 1].map((g) => (
              <line key={g} x1="0" x2={CHART_W} y1={CHART_H - g * CHART_H} y2={CHART_H - g * CHART_H} stroke="rgba(255,255,255,0.07)" strokeDasharray="3 7" />
            ))}
            {months.map((month, i) => {
              const h = Math.max((Math.sqrt(month.added) / peak) * CHART_H, 4);
              const x = i * step + (step - BAR_W) / 2;
              const isPeak = month.added === Math.max(...months.map((m) => m.added));
              const share = Math.round((month.added / yearTotal) * 100);
              return (
                <g key={month.key} className="group/bar cursor-default">
                  <rect className="recap-bar opacity-0 transition-opacity duration-300 group-hover/bar:opacity-60" x={x} y={CHART_H - h} width={BAR_W} height={h} rx={14} fill="#f97316" filter="url(#bar-glow)" />
                  <rect className="recap-bar transition-[filter] duration-300 group-hover/bar:brightness-125" x={x} y={CHART_H - h} width={BAR_W} height={h} rx={14} fill="url(#bar-fill)" />
                  <rect x={x + 6} y={CHART_H - h + 4} width={6} height={Math.max(h - 12, 0)} rx={3} fill="rgba(255,255,255,0.28)" />
                  <text x={x + BAR_W / 2} y={CHART_H + 24} textAnchor="middle" className="fill-neutral-300 text-[14px] font-medium">{month.label}</text>
                  <text x={x + BAR_W / 2} y={CHART_H + 44} textAnchor="middle" className="fill-neutral-500 text-[12px]">+{month.added.toLocaleString("en-US")}</text>
                  <g className="pointer-events-none opacity-0 transition-opacity duration-200 group-hover/bar:opacity-100">
                    <rect x={x + BAR_W / 2 - 62} y={CHART_H - h - 54} width={124} height={42} rx={12} fill="rgba(251,248,244,0.96)" />
                    <text x={x + BAR_W / 2} y={CHART_H - h - 36} textAnchor="middle" className="fill-neutral-900 text-[13px] font-bold">{month.added.toLocaleString("en-US")} icons</text>
                    <text x={x + BAR_W / 2} y={CHART_H - h - 20} textAnchor="middle" className="fill-neutral-500 text-[11px]">{share}% of the year</text>
                  </g>
                  {isPeak ? <text x={x + BAR_W + 12} y={CHART_H - h + 18} className="fill-orange-300 text-[13px] font-semibold">Launch day</text> : null}
                </g>
              );
            })}
          </svg>
        </div>

        <h3 className="relative mt-14 text-2xl font-bold tracking-tight sm:text-3xl">What it is made of.</h3>
        <ul className="relative mt-6 grid gap-3 sm:grid-cols-2">
          {collections.map((c) => (
            <li key={c.name} className={`group/row rounded-2xl p-4 transition hover:-translate-y-0.5 hover:border-orange-400/40 ${GLASS_DARK}`}>
              <div className="flex items-baseline justify-between gap-3">
                <span className="font-medium capitalize">{c.name.replace(/-/g, " ")}</span>
                <span className="font-mono text-sm text-neutral-400 tabular-nums">{c.count.toLocaleString("en-US")} <span className="text-neutral-600">· {Math.round((c.count / total) * 100)}%</span></span>
              </div>
              <svg viewBox="0 0 100 8" preserveAspectRatio="none" className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-white/10" aria-hidden="true">
                <rect className="recap-hbar fill-orange-500 transition-[filter] group-hover/row:brightness-125" width={(c.count / top) * 100} height="8" />
              </svg>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
