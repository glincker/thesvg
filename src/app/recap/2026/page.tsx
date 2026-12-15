import type { Metadata } from "next";
import Link from "next/link";
import { CountUp } from "@/components/count-up";
import { LogoTile } from "@/components/recap/logo-tile";
import { Chapters, Ideas, LogoWall, Moves, NewsRail } from "@/components/recap/story-sections";
import { getRecap2026 } from "@/lib/recap-2026";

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

const CHART_W = 600;
const CHART_H = 200;
const BAR_W = 44;

export default function Recap2026Page() {
  const recap = getRecap2026();
  const peak = Math.sqrt(Math.max(...recap.months.map((m) => m.added)));
  const step = CHART_W / recap.months.length;
  const topCollection = recap.collections[0]?.count ?? 1;
  const launch = new Date(`${recap.launchDate}T00:00:00Z`).toLocaleDateString("en-US", { month: "long", day: "numeric", timeZone: "UTC" });

  return (
    <div className="md:pl-58">
      <div className="recap-progress" aria-hidden="true" />
      <div className="mx-auto max-w-5xl px-4 sm:px-6">
        <section className="relative flex min-h-[85vh] flex-col justify-center py-16">
          <LogoWall />
          <p className="mb-4 text-sm font-medium tracking-wide text-muted-foreground uppercase">theSVG, year one</p>
          <h1 className="text-5xl font-bold tracking-tight sm:text-8xl">2026 in review</h1>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-muted-foreground">
            The year brands redrew their marks, the icon world argued about how to ship them, and we counted every one.
          </p>
          <dl className="mt-12 grid grid-cols-1 gap-8 sm:grid-cols-3">
            <div>
              <dt className="text-sm text-muted-foreground">icons</dt>
              <dd className="text-4xl font-bold tabular-nums sm:text-5xl"><CountUp value={recap.total} /></dd>
            </div>
            <div>
              <dt className="text-sm text-muted-foreground">variants</dt>
              <dd className="text-4xl font-bold tabular-nums sm:text-5xl"><CountUp value={recap.variants} /></dd>
            </div>
            <div>
              <dt className="text-sm text-muted-foreground">logos refreshed in the library</dt>
              <dd className="text-4xl font-bold tabular-nums sm:text-5xl"><CountUp value={recap.rebrands.length} /></dd>
            </div>
          </dl>
        </section>

        <Chapters />
        <Moves />
        <NewsRail />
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
