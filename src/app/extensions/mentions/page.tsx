import type { ReactNode } from "react";
import { Fragment, Suspense } from "react";
import Link from "next/link";
import { ArrowUpRight, Github } from "@/components/own-icons";
import type { Metadata } from "next";
import { getCategoryCounts, getIconBySlug } from "@/lib/icons";
import { AdAside } from "@/components/ads/ad-aside";
import { SidebarShell } from "@/components/layout/sidebar-shell";
import { MENTIONS, type Mention } from "@/lib/mentions";
import { cn } from "@/lib/utils";
import { logoPlateClass } from "@/lib/logo-surface";
import { T } from "@/components/t";

export const metadata: Metadata = {
  title: "Mentioned on - Where thesvg is listed",
  description:
    "Projects, lists and write-ups that use or link to thesvg, the open SVG brand library.",
  openGraph: {
    title: "Mentioned on | theSVG",
    description:
      "Projects, lists and write-ups that use or link to thesvg, the open SVG brand library.",
    siteName: "theSVG",
  },
  alternates: { canonical: "https://thesvg.org/extensions/mentions" },
};

type Kind = NonNullable<Mention["kind"]>;

const GROUPS: { kind: Kind; label: string; blurb: string }[] = [
  { kind: "code", label: "Used in code", blurb: "Projects that fetch, depend on or vendor thesvg icons." },
  { kind: "list", label: "Listed in curated lists", blurb: "Directories and awesome lists that point to thesvg." },
  { kind: "editorial", label: "Written about", blurb: "Reviews and articles." },
];

const formatDate = (iso: string) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });

// Featured first, then most recent. ISO dates sort lexically.
const byPriority = (a: Mention, b: Mention) =>
  Number(!!b.featured) - Number(!!a.featured) || b.date.localeCompare(a.date);

function describeLink(url: string): { isGithub: boolean; label: string } {
  const u = new URL(url);
  const host = u.hostname.replace(/^www\./, "");
  if (host === "github.com") {
    const [owner, repo] = u.pathname.split("/").filter(Boolean);
    return { isGithub: true, label: repo ? `${owner}/${repo}` : owner ?? host };
  }
  return { isGithub: false, label: host };
}

// Theme-aware thesvg logo. `light` is the dark-fill file for light backgrounds,
// `dark` is the light-fill file for dark backgrounds.
function Logo({ slug, className }: { slug: string; className: string }) {
  const icon = getIconBySlug(slug);
  if (!icon) return null;
  return (
    <>
      <img src={icon.variants.light || icon.variants.default} alt="" className={cn(className, "dark:hidden")} />
      <img src={icon.variants.dark || icon.variants.default} alt="" className={cn(className, "hidden dark:block")} />
    </>
  );
}

function LogoTile({ mention, large }: { mention: Mention; large: boolean }) {
  const hasLogo = !!mention.logo && !!getIconBySlug(mention.logo);
  return (
    <span
      aria-hidden="true"
      className={cn(
        "flex shrink-0 items-center justify-center rounded-lg border border-border/40 bg-background/60 dark:border-white/[0.06] dark:bg-white/[0.04]",
        large ? "h-12 w-12" : "h-10 w-10",
        mention.logo ? logoPlateClass(mention.logo) : "",
      )}
    >
      {hasLogo && mention.logo ? (
        <Logo slug={mention.logo} className={large ? "h-7 w-7 object-contain" : "h-6 w-6 object-contain"} />
      ) : (
        <span className="text-sm font-semibold text-muted-foreground">
          {mention.source.charAt(0).toUpperCase()}
        </span>
      )}
    </span>
  );
}

const secondaryLink =
  "relative z-10 rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";

function MentionCard({ mention }: { mention: Mention }) {
  const large = !!mention.featured;
  const link = describeLink(mention.url);
  const isPr = !!mention.evidenceUrl?.includes("/pull/");
  const identity = (
    <>
      <LogoTile mention={mention} large={large} />
      <span className="min-w-0">
        <span className="block truncate text-sm font-medium text-foreground">{mention.source}</span>
        <span className="block text-xs text-muted-foreground">
          <time dateTime={mention.date}>{formatDate(mention.date)}</time>
        </span>
      </span>
    </>
  );
  return (
    <li className={cn("flex", large && "md:col-span-2")}>
      {/* Stretched-link card: the title link covers the card, other links sit above it. */}
      <article
        className={cn(
          "group relative flex w-full flex-col rounded-xl border border-border/40 bg-card/30 transition-colors hover:border-border/70 hover:bg-card/60 dark:border-white/[0.06] dark:bg-white/[0.02] dark:hover:border-white/[0.1] dark:hover:bg-white/[0.04]",
          large ? "p-6" : "p-5",
        )}
      >
        {mention.homepageUrl ? (
          <a
            href={mention.homepageUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`${mention.source} homepage (opens in a new tab)`}
            className={cn(secondaryLink, "mb-4 flex items-center gap-3 self-start")}
          >
            {identity}
          </a>
        ) : (
          <div className="mb-4 flex items-center gap-3">{identity}</div>
        )}

        <h3 className={cn("font-semibold leading-snug", large ? "text-lg" : "text-base")}>
          <a
            href={mention.url}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-xl after:absolute after:inset-0 after:rounded-xl focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-ring focus-visible:after:ring-offset-2 focus-visible:after:ring-offset-background"
          >
            {mention.title}
            <span className="sr-only"> <T k="pages.common.opensInNewTab" fallback="(opens in a new tab)" /></span>
          </a>
        </h3>
        <p className="mt-2 flex-1 text-sm text-muted-foreground">{mention.description}</p>

        <div className="mt-5 flex items-center justify-between gap-3 border-t border-border/40 pt-3 text-xs text-muted-foreground dark:border-white/[0.06]">
          <span className="flex min-w-0 items-center gap-1.5">
            {link.isGithub ? <Logo slug="github" className="h-3.5 w-3.5 shrink-0 object-contain" /> : null}
            <span className="truncate">{link.label}</span>
          </span>
          {mention.evidenceUrl ? (
            <a
              href={mention.evidenceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={cn(secondaryLink, "inline-flex shrink-0 items-center gap-1 font-medium transition-colors hover:text-foreground")}
            >
              {isPr ? <T k="pages.mentions.evidence.pr" fallback="PR" /> : <T k="pages.mentions.evidence.commit" fallback="Commit" />}
              <ArrowUpRight className="h-3.5 w-3.5" />
              <span className="sr-only"> <T k="pages.mentions.evidence.sr" fallback="that added thesvg (opens in a new tab)" /></span>
            </a>
          ) : (
            <ArrowUpRight
              aria-hidden="true"
              className="h-3.5 w-3.5 shrink-0 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
            />
          )}
        </div>
      </article>
    </li>
  );
}

function FirstWithAd({ first, children }: { first: boolean; children: ReactNode }) {
  // Above the list on phones: the first section is taller than the three screens the ad must show within.
  return first ? <AdAside className="flex-col-reverse">{children}</AdAside> : children;
}

export default function MentionsPage() {
  const categoryCounts = getCategoryCounts();
  const sections = GROUPS.map((g) => ({
    ...g,
    id: g.kind as string,
    items: MENTIONS.filter((m) => m.kind === g.kind).sort(byPriority),
  }));
  const untagged = MENTIONS.filter((m) => !m.kind).sort(byPriority);
  if (untagged.length) {
    sections.push({ kind: "editorial", id: "more", label: "More mentions", blurb: "", items: untagged });
  }
  const visible = sections.filter((s) => s.items.length > 0);
  const summarized = visible.filter((s) => s.id !== "more");

  return (
    <Suspense>
      <SidebarShell categoryCounts={categoryCounts}>
        <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
          {/* Header */}
          <div className="mb-10">
            <h1 className="mb-2 text-2xl font-bold sm:text-3xl"><T k="pages.mentions.title" fallback="Mentioned on" /></h1>
            <p className="max-w-2xl text-muted-foreground">
              <T k="pages.mentions.intro" fallback="Projects that use thesvg, lists that include it and pages that write about it." />
            </p>
            <p className="mt-3 text-xs text-muted-foreground">
              <span className="font-medium text-foreground">
                <T k="pages.mentions.total" fallback="{{count}} mentions" values={{ count: String(MENTIONS.length) }} />
              </span>
              {summarized.length ? (
                <span>
                  {": "}
                  {summarized.map((s, i) => (
                    <Fragment key={s.id}>
                      {i > 0 ? ", " : null}
                      <T k={`pages.mentions.summary.${s.id}`} fallback="{{count}}" values={{ count: String(s.items.length) }} />
                    </Fragment>
                  ))}
                </span>
              ) : null}
            </p>
          </div>

          {/* Groups */}
          <div className="space-y-12">
            {visible.map((section, index) => (
              <section key={section.id} aria-labelledby={`m-${section.id}`}>
                <div className="mb-4 flex items-center gap-2">
                  <h2
                    id={`m-${section.id}`}
                    className="text-sm font-semibold text-foreground"
                  >
                    <T k={`pages.mentions.groups.${section.id}.label`} fallback={section.label} />
                  </h2>
                  <span className="rounded-full bg-muted/60 px-2 py-0.5 font-mono text-[10px] text-muted-foreground dark:bg-white/[0.04]">
                    {section.items.length}
                  </span>
                  <div className="h-px flex-1 bg-border/40 dark:bg-white/[0.04]" />
                </div>
                {section.blurb ? (
                  <p className="mb-4 text-sm text-muted-foreground">
                    <T k={`pages.mentions.groups.${section.id}.blurb`} fallback={section.blurb} />
                  </p>
                ) : null}
                <FirstWithAd first={index === 0}>
                <ul className="grid grid-flow-dense gap-3 md:grid-cols-2 xl:grid-cols-3">
                  {section.items.map((mention) => (
                    <MentionCard key={mention.url} mention={mention} />
                  ))}
                </ul>
                </FirstWithAd>
              </section>
            ))}
          </div>

          {/* Invitation */}
          <div className="mt-14 overflow-hidden rounded-xl border border-border/40 bg-gradient-to-br from-card/50 to-muted/20 dark:border-white/[0.06] dark:from-white/[0.03] dark:to-white/[0.01]">
            <div className="flex flex-col gap-5 p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8">
              <div>
                <h2 className="mb-1 text-lg font-semibold"><T k="pages.mentions.invite.title" fallback="Know a page that mentions thesvg?" /></h2>
                <p className="max-w-xl text-sm text-muted-foreground">
                  <T k="pages.mentions.invite.body" fallback="Open an issue with the link and we will add it here." />
                </p>
              </div>
              <div className="flex flex-wrap gap-3">
                <a
                  href="https://github.com/GLINCKER/thesvg/issues"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-lg bg-foreground px-4 py-2 text-sm font-medium text-background transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                >
                  <Github className="h-4 w-4" />
                  <T k="pages.mentions.invite.cta" fallback="Open an issue" />
                </a>
                <Link
                  href="/extensions"
                  className="inline-flex items-center gap-2 rounded-lg border border-border px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                >
                  <T k="pages.common.extensions" fallback="Extensions" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </SidebarShell>
    </Suspense>
  );
}
