import type { Metadata } from "next";
import Link from "next/link";
import { LogoTile } from "@/components/recap/logo-tile";
import { FallScene, type SceneLogo } from "@/components/recap/fall-scene";
import { tileFor } from "@/components/recap/logo-tile";
import { Ideas, Sources } from "@/components/recap/story-sections";
import { CHAPTERS, MOVES, NEWS, WALL_SLUGS } from "@/data/recap-2026-story";
import { getIconBySlug } from "@/lib/icons";
import { CopySnippet } from "@/components/recap/copy-snippet";
import { getCalendar, getDotData, getRecap2026, runSearchDemo } from "@/lib/recap-2026";

const TITLE = "2026 in review";
const DESCRIPTION =
  "The year in brand marks: the logos that changed, what happened across the icon world, and how theSVG grew in its first year.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  openGraph: {
    title: `${TITLE} | theSVG`,
    description: DESCRIPTION,
    url: "https://thesvg.org/recap/2026",
    siteName: "theSVG",
    images: [{ url: "/og-image.png", width: 1200, height: 630, alt: "theSVG - The Open SVG Brand Library" }],
  },
  twitter: { card: "summary_large_image", title: `${TITLE} | theSVG`, description: DESCRIPTION, images: ["/og-image.png"] },
  alternates: { canonical: "https://thesvg.org/recap/2026" },
};

const SEARCH_QUERIES = ["docker", "ai", "azure"];
const CHART_W = 600;
const CHART_H = 200;
const BAR_W = 44;

function logo(slug: string, alt: string): SceneLogo | null {
  const icon = getIconBySlug(slug);
  if (!icon) return null;
  const src = icon.variants.default;
  return { src, alt, tile: tileFor(src) };
}

function present<T>(value: T | null): value is T {
  return value !== null;
}

export default function Recap2026Page() {
  const recap = getRecap2026();
  const peak = Math.sqrt(Math.max(...recap.months.map((m) => m.added)));
  const step = CHART_W / recap.months.length;
  const topCollection = recap.collections[0]?.count ?? 1;
  const launch = new Date(`${recap.launchDate}T00:00:00Z`).toLocaleDateString("en-US", { month: "long", day: "numeric", timeZone: "UTC" });

  const wall = WALL_SLUGS.map((slug) => logo(slug, slug)).filter(present);
  const chapters = CHAPTERS.flatMap((c) => {
    const before = logo(c.before, `${c.title} before`);
    const after = logo(c.after, `${c.title} now`);
    return before && after
      ? [{ id: c.id, title: c.title, date: c.date, note: c.note, reported: c.confidence === "reported", before, after }]
      : [];
  });
  const moves = MOVES.flatMap((m) => {
    const icon = getIconBySlug(m.slug);
    const mark = logo(m.slug, m.slug);
    return icon && mark ? [{ logo: mark, title: icon.title, date: m.date, note: m.note }] : [];
  });
  const news = NEWS.map((n) => ({ tag: n.tag, date: n.date, title: n.title, takeaway: n.takeaway }));

  const docker = getIconBySlug("docker");
  const cal = getCalendar();
  const busiestDay = Math.round((Date.parse(`${cal.busiest.iso}T00:00:00Z`) - Date.parse(`${cal.startIso}T00:00:00Z`)) / 86_400_000);
  const busiestLabel = `${new Date(`${cal.busiest.iso}T00:00:00Z`).toLocaleDateString("en-US", { month: "long", day: "numeric", timeZone: "UTC" })}: ${cal.busiest.count.toLocaleString("en-US")} icons, launch day`;
  const searches = SEARCH_QUERIES.map(runSearchDemo).map((s) => ({
    query: s.query,
    total: s.total,
    results: s.results.map((r) => ({ slug: r.slug, title: r.title, logo: { src: r.src, alt: r.title, tile: tileFor(r.src) } })),
  }));
  const archive = recap.rebrands.flatMap(({ current, legacy }) => {
    const after = logo(current.slug, `${current.title} now`);
    const before = logo(legacy.slug, `${current.title} before`);
    return after && before ? [{ title: current.title, before, after }] : [];
  });
  const spotlight = {
    title: docker?.title ?? "Docker",
    hex: docker?.hex ?? "",
    license: docker?.license ?? "",
    variants: Object.keys(docker?.variants ?? {}),
    supersedes: docker?.supersedes ?? "docker-legacy",
    cdn: "cdn.jsdelivr.net/gh/glincker/thesvg@main/public/icons/docker/default.svg",
  };

  return (
    <div className="recap-paper min-h-dvh">
      <FallScene
        stats={{ total: recap.total, variants: recap.variants, refreshed: recap.rebrands.length }}
        wall={wall}
        chapters={chapters}
        moves={moves}
        news={news}
        dots={getDotData()}
        calendar={{ counts: cal.counts, busiestIndex: busiestDay, busiestLabel, activeDays: cal.activeDays }}
        searches={searches}
        spotlight={spotlight}
        archive={archive}
      />
      <div className="mx-auto max-w-5xl px-4 sm:px-6">
        <section className="py-16" aria-labelledby="use">
          <h2 id="use" className="text-3xl font-bold tracking-tight">Use the marks you just saw</h2>
          <p className="mt-2 max-w-xl text-muted-foreground">Every icon in this story is one line away.</p>
          <div className="mt-8 grid gap-4 sm:grid-cols-2">
            <CopySnippet label="CDN" code={`<img src="https://cdn.jsdelivr.net/gh/glincker/thesvg@main/public/icons/docker/default.svg" height="32" alt="Docker" />`} />
            <CopySnippet label="npm" code="npm install @thesvg/icons" />
          </div>
        </section>
        <Ideas />
<section className="recap-reveal py-16" aria-labelledby="growth">
          <h2 id="growth" className="text-3xl font-bold tracking-tight">Our year: month by month</h2>
          <p className="mt-2 max-w-xl text-muted-foreground">
            We opened on {launch}. Icons added each month, on a square-root scale so the quiet months after launch day stay visible.
          </p>
          <svg viewBox={`0 0 ${CHART_W} ${CHART_H + 44}`} className="mt-8 w-full" role="img" aria-label="Icons added by month">
            {recap.months.map((month, i) => {
              const h = Math.max((Math.sqrt(month.added) / peak) * CHART_H, 3);
              const x = i * step + (step - BAR_W) / 2;
              return (
                <g key={month.key}>
                  <rect className="recap-bar fill-primary" x={x} y={CHART_H - h} width={BAR_W} height={h} rx={4} />
                  <text x={x + BAR_W / 2} y={CHART_H + 16} textAnchor="middle" className="fill-foreground text-[12px]">{month.label}</text>
                  <text x={x + BAR_W / 2} y={CHART_H + 32} textAnchor="middle" className="fill-muted-foreground text-[10px]">+{month.added.toLocaleString("en-US")}</text>
                </g>
              );
            })}
          </svg>
        </section>

        <section className="recap-reveal py-16" aria-labelledby="collections">
          <h2 id="collections" className="text-3xl font-bold tracking-tight">What is in it</h2>
          <ul className="mt-8 space-y-4">
            {recap.collections.map((c) => (
              <li key={c.name} className="grid grid-cols-[7rem_1fr_4rem] items-center gap-3 text-sm">
                <Link href={`/collection/${c.name}`} className="capitalize hover:underline">{c.name.replace("-", " ")}</Link>
                <svg viewBox="0 0 100 8" preserveAspectRatio="none" className="h-2 w-full overflow-hidden rounded-full bg-muted" aria-hidden="true">
                  <rect className="recap-hbar fill-primary" width={(c.count / topCollection) * 100} height="8" />
                </svg>
                <span className="text-right tabular-nums text-muted-foreground">{c.count.toLocaleString("en-US")}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="py-16" aria-labelledby="refreshed">
          <h2 id="refreshed" className="text-3xl font-bold tracking-tight">Refreshed in the library</h2>
          <p className="mt-2 max-w-xl text-muted-foreground">
            Every time we replaced a mark with a newer one, the old artwork stayed as a legacy entry, so nothing in your project breaks.
          </p>
          <ul className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2">
            {recap.rebrands.map(({ current, legacy }) => (
              <li key={current.slug} className="recap-reveal rounded-xl border border-border bg-card p-5">
                <div className="flex items-center justify-between gap-3">
                  <Link href={`/icon/${current.slug}`} className="font-semibold hover:underline">{current.title}</Link>
                  <Link href={`/icon/${legacy.slug}`} className="text-xs text-muted-foreground hover:underline">legacy</Link>
                </div>
                <div className="mt-4 flex items-center gap-3">
                  <figure className="flex flex-1 flex-col items-center gap-2">
                    <LogoTile src={legacy.variants.default} alt={`${current.title} before`} className="h-24 w-full" />
                    <figcaption className="text-xs text-muted-foreground">before</figcaption>
                  </figure>
                  <span aria-hidden="true" className="text-muted-foreground">&rarr;</span>
                  <figure className="flex flex-1 flex-col items-center gap-2">
                    <LogoTile src={current.variants.default} alt={`${current.title} now`} className="h-24 w-full" />
                    <figcaption className="text-xs text-muted-foreground">now</figcaption>
                  </figure>
                </div>
              </li>
            ))}
          </ul>
        </section>

                <Sources />
<section className="py-24 text-center">
          <h2 className="text-3xl font-bold tracking-tight">Year two starts now</h2>
          <p className="mx-auto mt-3 max-w-md text-muted-foreground">Missing a brand or spotted an outdated logo? Tell us and it ships.</p>
          <div className="mt-8 flex justify-center gap-4">
            <Link href="/submit" className="rounded-lg bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground">Submit an icon</Link>
            <Link href="/" className="rounded-lg border border-border px-5 py-2.5 text-sm font-medium">Browse the library</Link>
          </div>
        </section>
      </div>
    </div>
  );
}
