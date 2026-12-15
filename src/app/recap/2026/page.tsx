import type { Metadata } from "next";
import Link from "next/link";
import { LogoTile } from "@/components/recap/logo-tile";
import { FallScene, type SceneLogo } from "@/components/recap/fall-scene";
import { tileFor } from "@/components/recap/logo-tile";
import { Finale } from "@/components/recap/finale";
import { ShareCard } from "@/components/recap/share-card";
import { Ideas, Next, Sources, YearCharts } from "@/components/recap/story-sections";
import { fetchRepoStars, formatStarCount } from "@/lib/github-stars";
import { getMarkHexes } from "@/lib/mark-sample";
import { CHAPTERS, COMMUNITY_MILESTONES, MILESTONES, MOVES, NEWS, PROJECT_FACTS, WALL_SLUGS } from "@/data/recap-2026-story";
import { getIconBySlug } from "@/lib/icons";
import { JsonLd } from "@/components/json-ld";
import { CopySnippet } from "@/components/recap/copy-snippet";
import { getCalendar, getDotData, getDotIndexes, getLibraryFacts, getRecap2026, getUiFacts, runSearchDemo } from "@/lib/recap-2026";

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
    images: [{ url: "/og-recap-2026-v2.png", width: 1200, height: 630, alt: "theSVG 2026 in review: 8,146 brand icons in year one" }],
  },
  twitter: { card: "summary_large_image", title: `${TITLE} | theSVG`, description: DESCRIPTION, images: ["/og-recap-2026-v2.png"] },
  alternates: { canonical: "https://thesvg.org/recap/2026" },
};

const SEARCH_QUERIES = ["docker", "ai", "azure"];
const PICK_SLUGS = ["react", "typescript", "docker", "kubernetes", "tailwindcss", "figma", "github", "vercel", "netlify", "prisma", "supabase", "postgresql", "openai", "stripe", "spotify"];

function logoFromSrc(src: string, alt: string): SceneLogo {
  return { src, alt, tile: tileFor(src) };
}

function logo(slug: string, alt: string): SceneLogo | null {
  const icon = getIconBySlug(slug);
  if (!icon) return null;
  const src = icon.variants.default;
  return { src, alt, tile: tileFor(src) };
}

function present<T>(value: T | null): value is T {
  return value !== null;
}

export default async function Recap2026Page() {
  const recap = getRecap2026();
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
    const variantSrc = m.variant ? icon?.variants[m.variant] : undefined;
    const mark = variantSrc ? logoFromSrc(variantSrc, m.slug) : logo(m.slug, m.slug);
    return icon && mark ? [{ slug: m.slug, logo: mark, title: icon.title, date: m.date, note: m.note }] : [];
  });
  const news = NEWS.map((n) => ({ tag: n.tag, date: n.date, title: n.title, takeaway: n.takeaway }));

  const docker = getIconBySlug("docker");
  const cal = getCalendar();
  const facts = getLibraryFacts();
  const busiestDay = Math.round((Date.parse(`${cal.busiest.iso}T00:00:00Z`) - Date.parse(`${cal.startIso}T00:00:00Z`)) / 86_400_000);
  const busiestLabel = `${new Date(`${cal.busiest.iso}T00:00:00Z`).toLocaleDateString("en-US", { month: "long", day: "numeric", timeZone: "UTC" })}: ${cal.busiest.count.toLocaleString("en-US")} icons, launch day`;
  const searches = SEARCH_QUERIES.map(runSearchDemo).map((s) => ({
    query: s.query,
    total: s.total,
    results: s.results.map((r) => ({ slug: r.slug, title: r.title, logo: { src: r.src, alt: r.title, tile: tileFor(r.src) } })),
  }));
  const archive = recap.rebrands.map(({ current, currentSrc, legacySrc }) => ({
    title: current.title,
    before: logoFromSrc(legacySrc, `${current.title} before`),
    after: logoFromSrc(currentSrc, `${current.title} now`),
  }));
  const spotlight = {
    title: docker?.title ?? "Docker",
    hex: docker?.hex ?? "",
    license: docker?.license ?? "",
    variants: Object.keys(docker?.variants ?? {}),
    supersedes: docker?.supersedes ?? "docker-legacy",
    cdn: "cdn.jsdelivr.net/gh/glincker/thesvg@main/public/icons/docker/default.svg",
  };

  const stars = await fetchRepoStars().catch(() => null);
  const tools = PICK_SLUGS.flatMap((slug) => {
    const icon = getIconBySlug(slug);
    const mark = logo(slug, slug);
    return icon && mark ? [{ slug, title: icon.title, logo: mark }] : [];
  });
  const demoOf = (slug: string) => {
    const demo = runSearchDemo(slug);
    return {
      query: slug,
      total: demo.total,
      results: demo.results.map((r) => ({ slug: r.slug, title: r.title, logo: { src: r.src, alt: r.title, tile: tileFor(r.src) } })),
    };
  };
  const toolSearch = Object.fromEntries(tools.map((t) => [t.slug, demoOf(t.slug)]));
  const toolSpot = Object.fromEntries(
    tools.flatMap((t) => {
      const icon = getIconBySlug(t.slug);
      if (!icon) return [];
      return [[t.slug, { title: icon.title, hex: icon.hex, license: icon.license, variants: Object.keys(icon.variants), supersedes: icon.supersedes ?? "", cdn: `cdn.jsdelivr.net/gh/glincker/thesvg@main/public/icons/${icon.slug}/default.svg` }]];
    }),
  );
  const ui = getUiFacts();
  const slams = [
    { value: recap.total, label: "icons in the library", sub: `${cal.busiest.count.toLocaleString("en-US")} of them landed on launch day.` },
    { value: recap.variants, label: "variants to pick from", sub: "Colour, mono, light, dark and wordmark, where the brand allows." },
    { value: ui.total, label: "UI icons, drawn in-house", sub: `${ui.looks.length} looks each, so ${(ui.total * ui.looks.length).toLocaleString("en-US")} drawings.` },
    { value: recap.rebrands.length, label: "logos refreshed", sub: "Old artwork kept as legacy entries. Nothing breaks." },
    { value: cal.activeDays, label: "days we shipped", sub: `Across ${facts.collections} collections and ${facts.categories} categories.` },
    ...MILESTONES,
    ...COMMUNITY_MILESTONES,
  ];

  return (
    <div className="recap-paper min-h-dvh">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "WebPage",
          name: "theSVG 2026 in review",
          description: DESCRIPTION,
          url: "https://thesvg.org/recap/2026",
          inLanguage: "en",
          primaryImageOfPage: "https://thesvg.org/og-recap-2026-v2.png",
          isPartOf: { "@type": "WebSite", name: "theSVG", url: "https://thesvg.org" },
          publisher: { "@type": "Organization", name: "GLINR Studios", url: "https://glinr.dev" },
        }}
      />
      <FallScene
        stats={{ total: recap.total, variants: recap.variants, refreshed: recap.rebrands.length }}
        wall={wall}
        chapters={chapters}
        moves={moves}
        news={news}
        dots={getDotData()}
        calendar={{ startIso: cal.startIso, counts: cal.counts, busiestIndex: busiestDay, busiestLabel, activeDays: cal.activeDays }}
        searches={searches}
        spotlight={spotlight}
        archive={archive}
        tools={tools}
        toolSearch={toolSearch}
        toolSpot={toolSpot}
        pickIndex={getDotIndexes(tools.map((t) => t.slug))}
        slams={slams}
        growth={recap.months.map((m) => ({ label: m.label, added: m.added, total: m.total }))}
        ui={ui}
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
<YearCharts months={recap.months} collections={recap.collections} total={recap.total} launch={launch} />
        <section className="py-16" aria-labelledby="refreshed">
          <h2 id="refreshed" className="text-3xl font-bold tracking-tight">Refreshed in the library</h2>
          <p className="mt-2 max-w-xl text-muted-foreground">
            Every time we replaced a mark with a newer one, the old artwork stayed as a legacy entry, so nothing in your project breaks.
          </p>
          <ul className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2">
            {recap.rebrands.map(({ current, legacy, currentSrc, legacySrc }) => (
              <li key={current.slug} className="recap-reveal rounded-xl border border-border bg-card p-5">
                <div className="flex items-center justify-between gap-3">
                  <Link href={`/icon/${current.slug}`} className="font-semibold hover:underline">{current.title}</Link>
                  <Link href={`/icon/${legacy.slug}`} className="text-xs text-muted-foreground hover:underline">legacy</Link>
                </div>
                <div className="mt-4 flex items-center gap-3">
                  <figure className="flex flex-1 flex-col items-center gap-2">
                    <LogoTile preferLight src={legacySrc} alt={`${current.title} before`} className="h-24 w-full" />
                    <figcaption className="text-xs text-muted-foreground">before</figcaption>
                  </figure>
                  <span aria-hidden="true" className="text-muted-foreground">&rarr;</span>
                  <figure className="flex flex-1 flex-col items-center gap-2">
                    <LogoTile preferLight src={currentSrc} alt={`${current.title} now`} className="h-24 w-full" />
                    <figcaption className="text-xs text-muted-foreground">now</figcaption>
                  </figure>
                </div>
              </li>
            ))}
          </ul>
        </section>

                <Next />
        <Sources />

      </div>
      <Finale
        markHexes={getMarkHexes()}
        stars={stars}
        achievements={[
          { icon: "thesvg", value: recap.total.toLocaleString("en-US"), label: "icons in the library" },
          { icon: "thesvg", value: recap.variants.toLocaleString("en-US"), label: "variants to pick from" },
          { icon: "thesvg", value: ui.total.toLocaleString("en-US"), label: "UI icons drawn in-house" },
          { icon: "jsdelivr", value: `${MILESTONES[0].value}${MILESTONES[0].suffix}`, label: "jsDelivr hits" },
          { icon: "npm", value: `${MILESTONES[1].value}${MILESTONES[1].suffix}`, label: "npm downloads, all packages" },
          { icon: "github", value: stars === null ? "3k+" : formatStarCount(stars), label: "GitHub stars" },
          ...COMMUNITY_MILESTONES.map((m) => ({ icon: m.icon, value: m.value.toLocaleString("en-US"), label: m.label })),
          { icon: "thesvg", value: String(recap.rebrands.length), label: "logos refreshed, old ones kept" },
          { icon: "thesvg", value: String(cal.activeDays), label: "days we shipped" },
          { icon: "npm", value: String(PROJECT_FACTS.packages), label: "packages on npm" },
          { icon: "thesvg", value: String(PROJECT_FACTS.extensions), label: "editor and app extensions" },
        ]}
      >
            <ShareCard
              facts={{
                total: recap.total,
                variants: recap.variants,
                uiTotal: ui.total,
                refreshed: recap.rebrands.length,
                activeDays: cal.activeDays,
                collections: facts.collections,
                stars,
                launchLabel: launch,
                hueSample: facts.hueSample,
                tools: tools.map((t) => ({ slug: t.slug, title: t.title, src: t.logo.src })),
                defaultTools: ["react", "typescript", "docker", "figma", "github", "vercel", "supabase", "stripe"],
                url: "https://thesvg.org/recap/2026",
              }}
            />
        </Finale>
    </div>
  );
}
