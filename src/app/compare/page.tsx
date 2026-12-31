import type { Metadata } from "next";
import { AdBanner } from "@/components/ads/ad-banner";
import Link from "next/link";
import { Suspense } from "react";
import {
  Check,
  X,
  Minus,
  ArrowRight,
  Layers,
  Palette,
  Terminal,
  Globe,
  Code,
  FileText,
  Package,
  Star,
  Sparkles,
  TrendingUp,
} from "@/components/own-icons";
import { getCategoryCounts, getFormattedIconCount, getIconCount } from "@/lib/icons";
import { SidebarShell } from "@/components/layout/sidebar-shell";
import { withUtm } from "@/lib/external-link";
import { JsonLd } from "@/components/json-ld";
import { T } from "@/components/t";

const count = getFormattedIconCount();

export const metadata: Metadata = {
  title: "Best SVG Icon Library 2026: theSVG vs Simple Icons, svgl, Lucide, Font Awesome, Iconify",
  description:
    `Updated 2026 comparison of the largest brand SVG icon libraries. theSVG ships ${count}+ brand icons, cloud icons (AWS/Azure/GCP), the Google 2026 refresh, Figma, VS Code, Raycast, Alfred, MCP, Iconify, and skills.sh agent skill. Compare features side by side.`,
  keywords: [
    "best SVG icon library 2026",
    "largest open SVG brand library",
    "icon library comparison 2026",
    "theSVG vs Simple Icons",
    "Simple Icons alternative",
    "svgl alternative",
    "brand icon library comparison",
    "SVG icon library for developers",
    "free brand icon library",
    "Figma brand icons plugin",
    "VS Code SVG icons",
    "Raycast SVG icons",
    "AI agent icon library skills.sh",
    "AWS Azure GCP cloud SVG icons",
    "Google 2026 icons SVG",
  ],
  openGraph: {
    title: "Best SVG Icon Library 2026 - theSVG vs Simple Icons, svgl, Lucide, Font Awesome, Iconify",
    description:
      `Updated 2026 comparison of brand SVG icon libraries. theSVG ships ${count}+ icons with Figma, VS Code, Raycast, Alfred, MCP, and skills.sh agent skill.`,
    siteName: "theSVG",
  },
  alternates: {
    canonical: "https://thesvg.org/compare",
  },
};

type Val = "yes" | "no" | "partial";

function FeatureIcon({ value }: { value: Val }) {
  if (value === "yes") {
    return (
      <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-green-500/10 text-green-600 dark:text-green-400">
        <Check className="h-3.5 w-3.5" strokeWidth={3} />
      </span>
    );
  }
  if (value === "partial") {
    return (
      <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-400">
        <Minus className="h-3.5 w-3.5" strokeWidth={3} />
      </span>
    );
  }
  return (
    <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-red-500/10 text-red-400">
      <X className="h-3.5 w-3.5" strokeWidth={3} />
    </span>
  );
}

interface LibInfo {
  name: string;
  icons: string;
  focus: string;
  desc: string;
  highlight?: boolean;
}

const LIBRARIES: LibInfo[] = [
  {
    name: "theSVG",
    icons: `${count}+`,
    focus: "Brand logos + Cloud icons",
    desc: "Largest open brand SVG library with multi-variant support (color, dark, light, wordmark, mono). Includes AWS, Azure, GCP cloud icons and the Google 2026 gradient refresh. Full toolchain: Figma, VS Code, Raycast, Alfred, npm, React/Vue/Svelte, CLI, REST API, MCP server, Iconify, skills.sh agent skill.",
    highlight: true,
  },
  {
    name: "Simple Icons",
    icons: "3,400+",
    focus: "Brand logos",
    desc: "Established single-color brand icon library. Strong community, Figma/Raycast/Alfred plugins. Mono only, no color variants.",
  },
  {
    name: "svgl",
    icons: "~600",
    focus: "Brand logos",
    desc: "SvelteKit-based browser for brand SVGs. Color + wordmark variants. Smaller collection, no npm package.",
  },
  {
    name: "Lucide",
    icons: "1,500+",
    focus: "UI icons",
    desc: "Community fork of Feather Icons. Clean, consistent UI icons. No brand logos, strictly utility icons for interfaces.",
  },
  {
    name: "Font Awesome",
    icons: "~500 brand",
    focus: "Mixed (UI + brand)",
    desc: "Iconic library with ~500 brand icons in the free tier. Font-based, larger bundle. Pro tier adds more icons and styles.",
  },
  {
    name: "Iconify",
    icons: "200,000+",
    focus: "Aggregator",
    desc: "Meta-library aggregating 150+ icon sets. Unified API across sources. Not brand-focused, can be overwhelming for brand logos.",
  },
  {
    name: "Devicon",
    icons: "800+",
    focus: "Dev tools",
    desc: "Developer technology icons (languages, frameworks, tools). Limited to tech brands only. SVG and font formats.",
  },
];

interface FeatureRow {
  feature: string;
  thesvg: Val;
  simpleicons: Val;
  svgl: Val;
  lucide: Val;
  fontawesome: Val;
  iconify: Val;
  devicon: Val;
  note?: string;
}

const FEATURES: {
  category: string;
  id: string;
  icon: React.ElementType;
  items: FeatureRow[];
}[] = [
  {
    category: "Brand Icon Coverage",
    id: "coverage",
    icon: Layers,
    items: [
      { feature: "Brand logo icons", thesvg: "yes", simpleicons: "yes", svgl: "yes", lucide: "no", fontawesome: "partial", iconify: "partial", devicon: "partial", note: "Lucide: UI only | FA: ~500 brands | Iconify: aggregated | Devicon: tech only" },
      { feature: "Cloud provider icons (AWS/Azure/GCP)", thesvg: "yes", simpleicons: "no", svgl: "no", lucide: "no", fontawesome: "no", iconify: "partial", devicon: "no", note: "Iconify: via aggregated third-party sets" },
      { feature: "Tracks 2026 brand refreshes (e.g. Google 2026)", thesvg: "yes", simpleicons: "no", svgl: "partial", lucide: "no", fontawesome: "no", iconify: "no", devicon: "no" },
      { feature: "Color variants (light/dark)", thesvg: "yes", simpleicons: "no", svgl: "yes", lucide: "no", fontawesome: "no", iconify: "no", devicon: "partial" },
      { feature: "Mono/single-color variant", thesvg: "yes", simpleicons: "yes", svgl: "no", lucide: "yes", fontawesome: "yes", iconify: "yes", devicon: "yes" },
      { feature: "Wordmark variants", thesvg: "yes", simpleicons: "no", svgl: "yes", lucide: "no", fontawesome: "no", iconify: "no", devicon: "yes" },
      { feature: "Brand hex colors", thesvg: "yes", simpleicons: "yes", svgl: "no", lucide: "no", fontawesome: "no", iconify: "no", devicon: "yes" },
      { feature: "Brand guidelines links", thesvg: "yes", simpleicons: "no", svgl: "no", lucide: "no", fontawesome: "no", iconify: "no", devicon: "no" },
      { feature: "Category tagging", thesvg: "yes", simpleicons: "no", svgl: "yes", lucide: "yes", fontawesome: "yes", iconify: "yes", devicon: "yes" },
    ],
  },
  {
    category: "Developer Tooling",
    id: "tooling",
    icon: Terminal,
    items: [
      { feature: "npm package", thesvg: "yes", simpleicons: "yes", svgl: "no", lucide: "yes", fontawesome: "yes", iconify: "yes", devicon: "yes" },
      { feature: "React components", thesvg: "yes", simpleicons: "partial", svgl: "no", lucide: "yes", fontawesome: "yes", iconify: "yes", devicon: "no", note: "Simple Icons: community wrapper" },
      { feature: "Vue components", thesvg: "yes", simpleicons: "no", svgl: "no", lucide: "yes", fontawesome: "yes", iconify: "yes", devicon: "no" },
      { feature: "Svelte components", thesvg: "yes", simpleicons: "no", svgl: "partial", lucide: "yes", fontawesome: "no", iconify: "yes", devicon: "no" },
      { feature: "CLI tool", thesvg: "yes", simpleicons: "no", svgl: "no", lucide: "no", fontawesome: "no", iconify: "no", devicon: "no" },
      { feature: "Tree-shakeable", thesvg: "yes", simpleicons: "yes", svgl: "no", lucide: "yes", fontawesome: "partial", iconify: "yes", devicon: "no" },
      { feature: "CDN URLs", thesvg: "yes", simpleicons: "yes", svgl: "yes", lucide: "yes", fontawesome: "yes", iconify: "yes", devicon: "yes" },
      { feature: "REST API", thesvg: "yes", simpleicons: "no", svgl: "no", lucide: "no", fontawesome: "no", iconify: "yes", devicon: "no" },
      { feature: "MCP server (AI)", thesvg: "yes", simpleicons: "no", svgl: "no", lucide: "no", fontawesome: "no", iconify: "no", devicon: "no" },
      { feature: "AI agent skill (skills.sh)", thesvg: "yes", simpleicons: "no", svgl: "no", lucide: "no", fontawesome: "no", iconify: "no", devicon: "no" },
    ],
  },
  {
    category: "Ecosystem & Plugins",
    id: "ecosystem",
    icon: Package,
    items: [
      { feature: "Figma plugin", thesvg: "yes", simpleicons: "yes", svgl: "yes", lucide: "yes", fontawesome: "yes", iconify: "yes", devicon: "no" },
      { feature: "Raycast extension", thesvg: "yes", simpleicons: "yes", svgl: "yes", lucide: "yes", fontawesome: "no", iconify: "no", devicon: "no" },
      { feature: "VS Code extension", thesvg: "yes", simpleicons: "no", svgl: "yes", lucide: "yes", fontawesome: "yes", iconify: "yes", devicon: "no" },
      { feature: "Alfred workflow", thesvg: "yes", simpleicons: "yes", svgl: "no", lucide: "no", fontawesome: "no", iconify: "no", devicon: "no" },
      { feature: "Browser extension", thesvg: "yes", simpleicons: "no", svgl: "no", lucide: "no", fontawesome: "no", iconify: "no", devicon: "no" },
      { feature: "Composer/Packagist", thesvg: "yes", simpleicons: "yes", svgl: "no", lucide: "no", fontawesome: "yes", iconify: "no", devicon: "no" },
    ],
  },
  {
    category: "Governance & Quality",
    id: "governance",
    icon: FileText,
    items: [
      { feature: "Open source", thesvg: "yes", simpleicons: "yes", svgl: "yes", lucide: "yes", fontawesome: "partial", iconify: "yes", devicon: "yes", note: "Font Awesome: free tier is open source, Pro is proprietary" },
      { feature: "Icon submission process", thesvg: "yes", simpleicons: "yes", svgl: "yes", lucide: "yes", fontawesome: "no", iconify: "no", devicon: "yes" },
      { feature: "Trademark policy", thesvg: "yes", simpleicons: "yes", svgl: "no", lucide: "yes", fontawesome: "yes", iconify: "no", devicon: "no" },
      { feature: "Per-icon license data", thesvg: "yes", simpleicons: "yes", svgl: "no", lucide: "no", fontawesome: "no", iconify: "partial", devicon: "no" },
    ],
  },
];

type LibKey = "thesvg" | "simpleicons" | "svgl" | "lucide" | "fontawesome" | "iconify" | "devicon";

const COLUMNS: { key: LibKey; label: string; highlight?: boolean }[] = [
  { key: "thesvg", label: "theSVG", highlight: true },
  { key: "simpleicons", label: "Simple Icons" },
  { key: "svgl", label: "svgl" },
  { key: "lucide", label: "Lucide" },
  { key: "fontawesome", label: "Font Awesome" },
  { key: "iconify", label: "Iconify" },
  { key: "devicon", label: "Devicon" },
];

const COMPARE_FAQ = [
  {
    question: "Is theSVG better than Simple Icons?",
    answer: `For most projects, yes. theSVG has ${count}+ brand icons vs Simple Icons' 3,400+, plus cloud provider icons (AWS, Azure, GCP), up to 7 variants per icon vs Simple Icons' mono-only, and a wider toolchain (CLI, REST API, MCP server, React/Vue/Svelte packages). Simple Icons is still a solid, established choice if you only need single-color marks.`,
  },
  {
    question: "What's the difference between theSVG and svgl?",
    answer: `svgl is a SvelteKit-based browser for brand SVGs with color and wordmark variants, but no npm package - you copy the SVG source by hand. theSVG covers the same variants (plus mono, light, and dark) as an installable package with CLI, REST API, and framework components, so logos update automatically instead of needing to be re-copied.`,
  },
  {
    question: "Should I use theSVG or Iconify?",
    answer: "They solve different problems. Iconify aggregates 200,000+ icons across 150+ sets with one unified API, but it isn't brand-focused. theSVG is purpose-built for brand logos, with cloud provider icons and multi-variant support Iconify's aggregated sets don't guarantee. Many projects use both: theSVG for brand logos, Iconify for everything else.",
  },
] as const;

export default function ComparePage() {
  const categoryCounts = getCategoryCounts();
  const iconCount = getIconCount();

  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: COMPARE_FAQ.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: { "@type": "Answer", text: item.answer },
    })),
  };

  return (
    <Suspense>
      <JsonLd data={faqJsonLd} />
      <SidebarShell categoryCounts={categoryCounts}>
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12">
          {/* Header */}
          <div className="mb-10">
            <div className="mb-3 inline-flex items-center gap-1.5 rounded-full border border-orange-200/50 bg-orange-50/80 px-3 py-1 text-xs font-medium text-orange-600 dark:border-orange-500/20 dark:bg-orange-500/10 dark:text-orange-400">
              <Palette className="h-3.5 w-3.5" />
              <T k="pages.compare.badge" fallback="Honest comparison" />
            </div>
            <h1 className="mb-2 text-2xl font-bold sm:text-3xl">
              <T k="pages.compare.title" fallback="Compare Brand Icon Libraries" />
            </h1>
            <p className="max-w-3xl text-muted-foreground">
              <T k="pages.compare.intro" fallback="Seven popular icon libraries compared across features, tooling, and ecosystem. We built this to be fair, every library has strengths. Pick what fits your project." />
            </p>
          </div>

          {/* Milestone banner */}
          <div className="relative mb-10 overflow-hidden rounded-2xl border border-emerald-500/20 bg-gradient-to-br from-emerald-500/[0.06] via-background to-amber-500/[0.05] p-5 sm:p-7 dark:border-emerald-500/15">
            <div className="pointer-events-none absolute -top-12 -end-12 h-40 w-40 rounded-full bg-emerald-500/10 blur-3xl" />
            <div className="relative flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="mb-2 inline-flex items-center gap-1.5 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                  <TrendingUp className="h-3.5 w-3.5" />
                  <T k="pages.compare.milestone.badge" fallback="2026 milestone" />
                </div>
                <h2 className="text-lg font-bold tracking-tight sm:text-xl">
                  <T k="pages.compare.milestone.title" fallback="{{count}} brand icons in three months" values={{ count: iconCount.toLocaleString() }} />
                </h2>
                <p className="mt-1.5 max-w-2xl text-xs leading-relaxed text-muted-foreground sm:text-sm">
                  thesvg launched March 2026 and crossed 6,500 curated brand SVGs by August. The largest open brand SVG library available today, by count and by feature coverage.
                </p>
              </div>
              <Link
                href="/blog/top-svg-brand-library-2026"
                className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-lg border border-emerald-500/30 bg-background/60 px-3.5 py-2 text-xs font-medium text-emerald-600 transition-colors hover:bg-emerald-500/10 dark:text-emerald-400 sm:self-center"
              >
                <Sparkles className="h-3.5 w-3.5" />
                <T k="pages.compare.milestone.cta" fallback="Read the milestone post" />
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>

          {/* Library summary cards */}
          <AdBanner />
          <div className="mb-12 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {LIBRARIES.map((lib) => (
              <div
                key={lib.name}
                className={`rounded-xl border p-4 ${
                  lib.highlight
                    ? "border-orange-500/30 bg-gradient-to-br from-orange-50/30 to-background dark:border-orange-500/20 dark:from-orange-500/5"
                    : "border-border/40 bg-card/30 dark:border-white/[0.06] dark:bg-white/[0.02]"
                }`}
              >
                <div className="mb-1.5">
                  <h3 className="text-sm font-semibold">{lib.name}</h3>
                </div>
                <div className="mb-2 flex items-center gap-2">
                  <span className="rounded-full bg-muted/50 px-2 py-0.5 font-mono text-[11px] text-muted-foreground dark:bg-white/[0.04]">
                    {lib.icons}
                  </span>
                  <span className="text-[11px] text-muted-foreground/60">{lib.focus}</span>
                </div>
                <p className="text-[11px] leading-relaxed text-muted-foreground/80">
                  {lib.desc}
                </p>
              </div>
            ))}
          </div>

          {/* Feature comparison tables */}
          <div className="space-y-8">
            {FEATURES.map((section) => {
              const Icon = section.icon;
              return (
                <div
                  key={section.category}
                  className="overflow-hidden rounded-xl border border-border/40 dark:border-white/[0.06]"
                >
                  <div className="flex items-center gap-2.5 border-b border-border/30 bg-muted/20 px-5 py-3.5 dark:border-white/[0.04] dark:bg-white/[0.02]">
                    <Icon className="h-4 w-4 text-muted-foreground" />
                    <h2 className="text-sm font-semibold"><T k={`pages.compare.sections.${section.id}`} fallback={section.category} /></h2>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b border-border/20 dark:border-white/[0.04]">
                          <th className="sticky start-0 z-10 bg-background px-4 py-3 text-start text-xs font-medium text-muted-foreground">
                            <T k="pages.compare.table.feature" fallback="Feature" />
                          </th>
                          {COLUMNS.map((col) => (
                            <th
                              key={col.key}
                              className={`min-w-[70px] px-2 py-3 text-center text-[11px] font-medium ${
                                col.highlight
                                  ? "font-semibold text-orange-600 dark:text-orange-400"
                                  : "text-muted-foreground"
                              }`}
                            >
                              {col.label}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {section.items.map((item, i) => (
                          <tr
                            key={item.feature}
                            className={
                              i < section.items.length - 1
                                ? "border-b border-border/10 dark:border-white/[0.03]"
                                : ""
                            }
                          >
                            <td className="sticky start-0 z-10 bg-background px-4 py-2.5">
                              <span className="text-xs text-foreground">{item.feature}</span>
                              {item.note && (
                                <span className="mt-0.5 block text-[10px] leading-tight text-muted-foreground/60">
                                  {item.note}
                                </span>
                              )}
                            </td>
                            {COLUMNS.map((col) => (
                              <td key={col.key} className="px-2 py-2.5 text-center">
                                <FeatureIcon value={item[col.key]} />
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              );
            })}
          </div>

          {/* When to use what */}
          <div className="mt-12 space-y-6">
            <h2 className="text-lg font-semibold"><T k="pages.compare.when" fallback="When to use what" /></h2>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-xl border border-orange-500/20 bg-gradient-to-br from-orange-50/20 to-background p-4 dark:from-orange-500/5">
                <h3 className="mb-2 flex items-center gap-2 text-sm font-semibold">
                  <Globe className="h-4 w-4 text-orange-500" />
                  theSVG
                </h3>
                <p className="text-[11px] leading-relaxed text-muted-foreground">
                  Need brand logos with color, dark, light, wordmark, and mono variants. Want Figma, VS Code, Raycast, Alfred, CLI, REST API, MCP server, Iconify, or a skills.sh agent skill. Building with any framework.
                </p>
              </div>
              <div className="rounded-xl border border-border/40 p-4 dark:border-white/[0.06]">
                <h3 className="mb-2 flex items-center gap-2 text-sm font-semibold">
                  <Code className="h-4 w-4 text-muted-foreground" />
                  Simple Icons
                </h3>
                <p className="text-[11px] leading-relaxed text-muted-foreground">
                  Need mono brand icons only. Want the most established library with Figma, Raycast, and Alfred plugins.
                </p>
              </div>
              <div className="rounded-xl border border-border/40 p-4 dark:border-white/[0.06]">
                <h3 className="mb-2 flex items-center gap-2 text-sm font-semibold">
                  <Star className="h-4 w-4 text-muted-foreground" />
                  Lucide / Font Awesome
                </h3>
                <p className="text-[11px] leading-relaxed text-muted-foreground">
                  Need UI icons (arrows, menus, settings) not brand logos. Lucide for clean modern icons, FA for the widest selection.
                </p>
              </div>
              <div className="rounded-xl border border-border/40 p-4 dark:border-white/[0.06]">
                <h3 className="mb-2 flex items-center gap-2 text-sm font-semibold">
                  <Palette className="h-4 w-4 text-muted-foreground" />
                  svgl / Iconify
                </h3>
                <p className="text-[11px] leading-relaxed text-muted-foreground">
                  svgl for a beautiful browsing experience with color variants. Iconify to search across 150+ icon sets from one API.
                </p>
              </div>
            </div>
          </div>

          {/* FAQ */}
          <div className="mt-12 space-y-4">
            <h2 className="text-lg font-semibold"><T k="pages.compare.faq" fallback="Frequently asked" /></h2>
            <div className="space-y-3">
              {COMPARE_FAQ.map((item) => (
                <div
                  key={item.question}
                  className="rounded-xl border border-border/40 p-4 dark:border-white/[0.06]"
                >
                  <h3 className="mb-1.5 text-sm font-semibold">{item.question}</h3>
                  <p className="text-xs leading-relaxed text-muted-foreground">{item.answer}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Transparency note */}
          <div className="mt-10 rounded-xl border border-border/40 bg-muted/10 p-5 dark:border-white/[0.06] dark:bg-white/[0.02]">
            <h3 className="mb-1.5 text-sm font-semibold"><T k="pages.compare.note" fallback="A note on fairness" /></h3>
            <p className="text-xs leading-relaxed text-muted-foreground">
              This comparison is maintained by the theSVG team. We respect every library listed here
              and built this to help developers make informed choices. Simple Icons has years of
              community trust. Lucide powers most modern React apps. Font Awesome is an industry
              standard. Iconify is an incredible aggregator. Each serves a different need.
              If something is inaccurate,{" "}
              <a
                href={withUtm("https://github.com/GLINCKER/thesvg/issues", "compare_page")}
                className="text-orange-600 underline underline-offset-2 dark:text-orange-400"
                target="_blank"
                rel="noopener noreferrer"
              >
                open an issue
              </a>{" "}
              and we will correct it.
            </p>
          </div>

          {/* CTA */}
          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              href="/"
              className="inline-flex items-center gap-2 rounded-lg bg-foreground px-5 py-2.5 text-sm font-medium text-background transition-opacity hover:opacity-90"
            >
              <T k="pages.compare.browse" fallback="Browse {{count}} icons" values={{ count: iconCount.toLocaleString() }} />
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
            <Link
              href="/extensions"
              className="inline-flex items-center gap-2 rounded-lg border border-border px-5 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-accent dark:border-white/[0.08]"
            >
              <T k="pages.common.extensions" fallback="Extensions" />
            </Link>
          </div>
        </div>
      </SidebarShell>
    </Suspense>
  );
}
