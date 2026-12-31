"use client";

import { withBrand } from "@/components/brand-name";
import { MarkField } from "@/components/mark-field";
import { DriftDots } from "@/lib/dots";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Anchor, ArrowRight, Check, ChevronRight, Clock, Cloud, Copy, Flame, Package, ShieldCheck, Sparkles, Users, X, Zap } from "@/components/own-icons";
import Link from "next/link";
import { capture } from "@/lib/analytics";
import type { Collection, IconEntry } from "@/lib/icons";
import { COLLECTIONS_META } from "@/lib/collections-meta";
import { IconRowsVisual } from "@/components/home-icon-rows";
import { withGridAd } from "@/components/ads/grid-ad";
import { FlagsHeroVisual } from "@/components/flags/flags-hero-visual";
import { DEV_FLOAT_SLUGS, HERO_ROW_ICON_LIMIT, type HeroVisualIcon, type HomeHeroData } from "@/lib/home-hero-data";
import { getIconsBySlugMap, loadIconsManifest } from "@/lib/icons-manifest";
import { IconCard } from "@/components/icons/icon-card";
import { IconGrid } from "@/components/icons/icon-grid";
import { IconDetail } from "@/components/icons/icon-detail";
import { useRecentsStore } from "@/lib/stores/recents-store";
import { logoImgClass, logoPlateClass } from "@/lib/logo-surface";
import { useCompactHeroStore } from "@/lib/stores/compact-hero-store";
import { useHomePrefsStore } from "@/lib/stores/home-prefs-store";
import { cn } from "@/lib/utils";
import { withUtm } from "@/lib/external-link";
import dynamic from "next/dynamic";
import { useT } from "@/i18n/use-t";
import { IconGridSkeleton } from "@/components/skeletons";

import { getPopularSlugs } from "@/lib/popular-icons";

// Decorative and desktop-only, so its glyph data loads after the page instead of with it.
const UiHeroPreview = dynamic(() => import("@/components/ui-icons/hero-preview").then((m) => m.UiHeroPreview), { ssr: false });

// Local aliases so ALL_SLIDES below (byte-identical to before this file
// started sharing the curated lists with home-content.tsx) doesn't need
// touching per-slide - keeps that unrelated diff out of this change.
const POPULAR_SLUGS = getPopularSlugs("brands");
const POPULAR_AWS_SLUGS = getPopularSlugs("aws");
const POPULAR_AZURE_SLUGS = getPopularSlugs("azure");
const POPULAR_GCP_SLUGS = getPopularSlugs("gcp");
const POPULAR_K8S_SLUGS = getPopularSlugs("k8s");
const POPULAR_COMMUNITY_SLUGS = getPopularSlugs("community");
const POPULAR_AUTH_BADGES_SLUGS = getPopularSlugs("auth-badges");

// The first slide changes theme along one slanted seam, measured from the end edge so it stays clear of the copy.
// Every layer shares its angle and eased stops, so tiles swap theme there instead of being greyed by a dark overlay.
const MARK_SCENE_CLASS =
  "hero-fade-in group/mark [--orb-w:min(19rem,30cqw)] [--seam:calc(min(max(28rem,38cqw),calc(100cqw-35.5rem))*0.95+2.9rem)] [--slant:288deg] [--to-end:to_right] rtl:[--slant:72deg] rtl:[--to-end:to_left]";
const MARK_DARK_MASK = "[mask-image:linear-gradient(var(--slant),black_calc(var(--seam)-4.5rem),rgba(0,0,0,0.94)_calc(var(--seam)-2.7rem),rgba(0,0,0,0.79)_calc(var(--seam)-1.5rem),rgba(0,0,0,0.5)_var(--seam),rgba(0,0,0,0.21)_calc(var(--seam)+1.5rem),rgba(0,0,0,0.06)_calc(var(--seam)+2.7rem),transparent_calc(var(--seam)+4.5rem))]";
const MARK_LIGHT_MASK = "[mask-image:linear-gradient(var(--slant),transparent_calc(var(--seam)-4.5rem),rgba(0,0,0,0.06)_calc(var(--seam)-2.7rem),rgba(0,0,0,0.21)_calc(var(--seam)-1.5rem),rgba(0,0,0,0.5)_var(--seam),rgba(0,0,0,0.79)_calc(var(--seam)+1.5rem),rgba(0,0,0,0.94)_calc(var(--seam)+2.7rem),black_calc(var(--seam)+4.5rem))]";
const MARK_DARK_ROWS_MASK = "[mask-image:linear-gradient(var(--slant),transparent_calc(var(--orb-w)+1.5rem),rgba(0,0,0,0.3)_calc(var(--orb-w)+3rem),black_calc(var(--orb-w)+6rem),black_calc(var(--seam)-4.5rem),rgba(0,0,0,0.94)_calc(var(--seam)-2.7rem),rgba(0,0,0,0.79)_calc(var(--seam)-1.5rem),rgba(0,0,0,0.5)_var(--seam),rgba(0,0,0,0.21)_calc(var(--seam)+1.5rem),rgba(0,0,0,0.06)_calc(var(--seam)+2.7rem),transparent_calc(var(--seam)+4.5rem))]";
// Only a trace of the rows stays behind the copy. The stops are in rem because the copy column is.
const MARK_COPY_MASK = "[mask-image:linear-gradient(var(--to-end),rgba(0,0,0,0.05)_32rem,rgba(0,0,0,0.12)_35rem,rgba(0,0,0,0.75)_37.5rem,black_39.5rem)]";
const MARK_DOTS_MASK = "[mask-image:linear-gradient(var(--slant),black_calc(var(--seam)-8rem),transparent_calc(var(--seam)-3rem))]";
const MARK_ROWS_CLASS = "absolute -inset-x-10 -inset-y-12 h-auto w-auto xl:w-auto";
const MARK_ORB_CLASS =
  "dark pointer-events-none absolute -end-20 -bottom-24 size-52 overflow-hidden rounded-full bg-neutral-950 [mask-image:radial-gradient(closest-side,black_84%,transparent)] @4xl:inset-y-0 @4xl:end-0 @4xl:size-auto @4xl:w-(--orb-w) @4xl:overflow-visible @4xl:rounded-none @4xl:bg-transparent @4xl:[mask-image:none]";

// Black logos without a dark version are inverted on the dark side, since a light plate would glare there.
const markPlateClass = (slug: string, icon: HeroVisualIcon): string =>
  logoPlateClass(slug) && !icon.variants.dark ? "dark:[&_img]:invert dark:[&_img]:hue-rotate-180" : "";

// How long a slide stays before the next one.
const SLIDE_MS = Number(process.env.NEXT_PUBLIC_HERO_SLIDE_MS) || 10_000;

// Tile surface per collection, so each banner picks up its own brand colour.
const ROW_TILE: Record<string, string> = {
  brands: "border-border/40 bg-background/70 dark:border-white/10 dark:bg-white/[0.06]",
  aws: "border-[#ff9900]/25 bg-[#ff9900]/10 dark:border-[#ff9900]/20 dark:bg-[#ff9900]/[0.07]",
  azure: "border-[#0078d4]/25 bg-[#0078d4]/10 dark:border-[#0078d4]/20 dark:bg-[#0078d4]/[0.08]",
  gcp: "border-[#4285f4]/25 bg-[#4285f4]/10 dark:border-[#4285f4]/20 dark:bg-[#4285f4]/[0.08]",
  k8s: "border-[#326ce5]/25 bg-[#326ce5]/10 dark:border-[#326ce5]/20 dark:bg-[#326ce5]/[0.08]",
  community: "border-violet-400/25 bg-violet-400/10 dark:border-violet-400/20 dark:bg-violet-400/[0.07]",
  "auth-badges": "border-emerald-400/25 bg-emerald-400/10 dark:border-emerald-400/20 dark:bg-emerald-400/[0.07]",
};


// Short names so the whole collection row fits next to the sidebar without scrolling.
const TAB_LABELS: Partial<Record<Collection, string>> = {
  aws: "AWS",
  azure: "Azure",
  flags: "Flags",
};

interface Slide {
  /** Key under home.slides in the locale files; the English strings below stay as the fallback. */
  id: string;
  badge: string;
  badgeIcon: React.ComponentType<{ className?: string }>;
  title: string;
  dynamicCount?: boolean;
  description: string;
  adopters?: { slug: string; label: string; href: string }[];
  cta: { label: string; href: string };
  ctaSecondary: { label: string; href: string };
  gradient: string;
  accent: string;
  blob: string;
  collection: Collection;
  floatSlugs: string[];
  ui?: boolean;
  /** Show the angled rows of flags on the right instead of scattered icons. */
  flags?: boolean;
  /** The theSVG mark in brand-coloured dots on a dark stage, over angled rows of icons. */
  mark?: boolean;
}

const ALL_SLIDES: Slide[] = [
  {
    id: "open",
    badge: "Open Source",
    badgeIcon: Sparkles,
    title: "SVG Icons. Search. Copy. Ship.",
    dynamicCount: true,
    description: "Search, copy, and ship brand icons in seconds. Free, open-source, and community-driven.",
    cta: { label: "Get Started", href: "/extensions" },
    ctaSecondary: { label: "Submit an Icon", href: "/submit" },
    gradient: "from-orange-50/50 via-background to-orange-50/30 dark:from-orange-950/20 dark:via-background dark:to-orange-950/10",
    accent: "border-orange-200/50 bg-orange-50/80 text-orange-700 dark:border-orange-500/20 dark:bg-orange-500/10 dark:text-orange-400",
    blob: "bg-orange-400/10 dark:bg-orange-500/5",
    collection: "brands" as const,
    floatSlugs: POPULAR_SLUGS,
    mark: true as const,
  },
  {
    id: "ui",
    badge: "theSVG 4.0",
    badgeIcon: Sparkles,
    title: "UI icons are here, in seven looks",
    description: "Interface icons drawn on one grid and restyled live. Free to copy.",
    cta: { label: "Explore UI icons", href: "/ui" },
    ctaSecondary: { label: "How it works", href: "/ui/docs" },
    gradient: "from-orange-50/60 via-background to-sky-50/30 dark:from-orange-950/25 dark:via-background dark:to-sky-950/10",
    accent: "border-orange-200/50 bg-orange-50/80 text-orange-700 dark:border-orange-500/20 dark:bg-orange-500/10 dark:text-orange-400",
    blob: "bg-orange-400/10 dark:bg-orange-500/5",
    collection: "brands" as const,
    floatSlugs: [] as string[],
    ui: true as const,
  },
  {
    id: "npm",
    badge: "npm install thesvg",
    badgeIcon: Package,
    title: "One Package, Every Brand",
    description: "Tree-shakeable, typed, dual ESM/CJS. Import any icon with zero config.",
    cta: { label: "View on npm", href: "https://www.npmjs.com/package/thesvg" },
    ctaSecondary: { label: "Extensions", href: "/extensions" },
    gradient: "from-blue-50/50 via-background to-blue-50/30 dark:from-blue-950/20 dark:via-background dark:to-blue-950/10",
    accent: "border-blue-200/50 bg-blue-50/80 text-blue-700 dark:border-blue-500/20 dark:bg-blue-500/10 dark:text-blue-400",
    blob: "bg-blue-400/10 dark:bg-blue-500/5",
    collection: "brands" as const,
    floatSlugs: DEV_FLOAT_SLUGS,
  },
  {
    id: "copy",
    badge: "Copy & Ship",
    badgeIcon: Zap,
    title: "SVG, JSX, CDN, or Download",
    description: "Every format you need. Copy raw SVG, grab a CDN link, or download files. Dark mode variants included.",
    cta: { label: "Browse Icons", href: "/" },
    ctaSecondary: { label: "Extensions", href: "/extensions" },
    gradient: "from-emerald-50/50 via-background to-emerald-50/30 dark:from-emerald-950/20 dark:via-background dark:to-emerald-950/10",
    accent: "border-emerald-200/50 bg-emerald-50/80 text-emerald-700 dark:border-emerald-500/20 dark:bg-emerald-500/10 dark:text-emerald-400",
    blob: "bg-emerald-400/10 dark:bg-emerald-500/5",
    collection: "brands" as const,
    floatSlugs: DEV_FLOAT_SLUGS,
  },
  {
    id: "flagsNew",
    badge: "New: Flags",
    badgeIcon: Sparkles,
    title: "Flags are here: 263 countries and regions",
    description: "Every country plus England, Scotland, Catalonia and more. Three shapes each, one small package.",
    cta: { label: "Browse flags", href: "/collection/flags" },
    ctaSecondary: { label: "How to use", href: "/docs/flags" },
    gradient: "from-sky-50/50 via-background to-orange-50/30 dark:from-sky-950/25 dark:via-background dark:to-orange-950/10",
    accent: "border-sky-200/50 bg-sky-50/80 text-sky-700 dark:border-sky-500/20 dark:bg-sky-500/10 dark:text-sky-400",
    blob: "bg-sky-400/10 dark:bg-sky-500/5",
    collection: "brands" as const,
    floatSlugs: [] as string[],
    flags: true as const,
  },
  {
    id: "aws",
    badge: "AWS Architecture",
    badgeIcon: Cloud,
    title: "Every AWS Icon for Your Diagrams",
    description: "300+ service icons, 400+ resource icons, and category icons. Browse, copy, and use in architecture diagrams instantly.",
    cta: { label: "Browse Services", href: "#popular" },
    ctaSecondary: { label: "All Categories", href: "#categories" },
    gradient: "from-[#232f3e]/5 via-background to-[#ff9900]/5 dark:from-[#232f3e]/30 dark:via-background dark:to-[#ff9900]/10",
    accent: "border-[#ff9900]/30 bg-[#ff9900]/10 text-[#c47b12] dark:border-[#ff9900]/30 dark:bg-[#ff9900]/15 dark:text-[#ff9900]",
    blob: "bg-[#ff9900]/10 dark:bg-[#ff9900]/5",
    collection: "aws" as const,
    floatSlugs: POPULAR_AWS_SLUGS,
  },
  {
    id: "awsOfficial",
    badge: "2026-Q1 Release",
    badgeIcon: Package,
    title: "Official AWS Architecture Icons",
    description: "Unmodified SVGs from the official AWS icon set. Updated quarterly. Services, resources, categories, and groups.",
    cta: { label: "Browse All", href: "#all" },
    ctaSecondary: { label: "View License", href: "https://aws.amazon.com/architecture/icons/" },
    gradient: "from-[#ff9900]/5 via-background to-[#232f3e]/5 dark:from-[#ff9900]/10 dark:via-background dark:to-[#232f3e]/20",
    accent: "border-[#232f3e]/20 bg-[#232f3e]/10 text-[#232f3e] dark:border-[#ff9900]/20 dark:bg-[#ff9900]/10 dark:text-[#ff9900]",
    blob: "bg-[#232f3e]/10 dark:bg-[#232f3e]/5",
    collection: "aws" as const,
    floatSlugs: POPULAR_AWS_SLUGS,
  },
  {
    id: "azure",
    badge: "Microsoft Azure",
    badgeIcon: Cloud,
    title: "626 Azure Service Icons",
    description: "Every Azure service icon for your architecture diagrams. VMs, App Services, SQL, Cosmos DB, and more. Free to use.",
    cta: { label: "Browse Services", href: "#popular" },
    ctaSecondary: { label: "All Categories", href: "#categories" },
    gradient: "from-[#0078d4]/5 via-background to-[#0078d4]/5 dark:from-[#0078d4]/20 dark:via-background dark:to-[#0078d4]/10",
    accent: "border-[#0078d4]/30 bg-[#0078d4]/10 text-[#0078d4] dark:border-[#0078d4]/30 dark:bg-[#0078d4]/15 dark:text-[#3ba0e6]",
    blob: "bg-[#0078d4]/10 dark:bg-[#0078d4]/5",
    collection: "azure" as const,
    floatSlugs: POPULAR_AZURE_SLUGS,
  },
  {
    id: "azureOfficial",
    badge: "2026-Q1 Release",
    badgeIcon: Package,
    title: "Official Azure Architecture Icons",
    description: "29 categories of Microsoft Azure service icons. Compute, Networking, Databases, AI, Security, and more.",
    cta: { label: "Browse All", href: "#all" },
    ctaSecondary: { label: "View License", href: "https://learn.microsoft.com/en-us/azure/architecture/icons/" },
    gradient: "from-[#0078d4]/5 via-background to-[#50e6ff]/5 dark:from-[#0078d4]/15 dark:via-background dark:to-[#50e6ff]/10",
    accent: "border-[#50e6ff]/30 bg-[#50e6ff]/10 text-[#0078d4] dark:border-[#50e6ff]/20 dark:bg-[#50e6ff]/10 dark:text-[#50e6ff]",
    blob: "bg-[#50e6ff]/10 dark:bg-[#50e6ff]/5",
    collection: "azure" as const,
    floatSlugs: POPULAR_AZURE_SLUGS,
  },
  {
    id: "gcp",
    badge: "Google Cloud",
    badgeIcon: Cloud,
    title: "214 GCP Service Icons",
    description: "Google Cloud Platform icons for architecture diagrams. Compute Engine, BigQuery, Cloud Run, GKE, and all GCP services.",
    cta: { label: "Browse Services", href: "#popular" },
    ctaSecondary: { label: "All Categories", href: "#categories" },
    gradient: "from-[#4285f4]/5 via-background to-[#34a853]/5 dark:from-[#4285f4]/20 dark:via-background dark:to-[#34a853]/10",
    accent: "border-[#4285f4]/30 bg-[#4285f4]/10 text-[#4285f4] dark:border-[#4285f4]/30 dark:bg-[#4285f4]/15 dark:text-[#6aa5f8]",
    blob: "bg-[#4285f4]/10 dark:bg-[#4285f4]/5",
    collection: "gcp" as const,
    floatSlugs: POPULAR_GCP_SLUGS,
  },
  {
    id: "gcpOfficial",
    badge: "Apache 2.0 License",
    badgeIcon: Package,
    title: "Official Google Cloud Icons",
    description: "Free GCP icons under Apache 2.0. Auto-categorized into Compute, Storage, AI, Networking, and more.",
    cta: { label: "Browse All", href: "#all" },
    ctaSecondary: { label: "View License", href: "https://cloud.google.com/icons" },
    gradient: "from-[#ea4335]/5 via-background to-[#fbbc05]/5 dark:from-[#ea4335]/10 dark:via-background dark:to-[#fbbc05]/10",
    accent: "border-[#34a853]/30 bg-[#34a853]/10 text-[#34a853] dark:border-[#34a853]/20 dark:bg-[#34a853]/10 dark:text-[#34a853]",
    blob: "bg-[#34a853]/10 dark:bg-[#34a853]/5",
    collection: "gcp" as const,
    floatSlugs: POPULAR_GCP_SLUGS,
  },
  {
    id: "k8s",
    badge: "Kubernetes",
    badgeIcon: Anchor,
    title: "38 Official Kubernetes Icons",
    description: "Pods, Deployments, Services, Ingress, ConfigMaps, and more. The full CNCF Kubernetes icon set for your architecture diagrams.",
    cta: { label: "Browse Icons", href: "#popular" },
    ctaSecondary: { label: "All Resources", href: "#categories" },
    gradient: "from-[#326ce5]/5 via-background to-[#326ce5]/5 dark:from-[#326ce5]/20 dark:via-background dark:to-[#326ce5]/10",
    accent: "border-[#326ce5]/30 bg-[#326ce5]/10 text-[#326ce5] dark:border-[#326ce5]/30 dark:bg-[#326ce5]/15 dark:text-[#5b8eef]",
    blob: "bg-[#326ce5]/10 dark:bg-[#326ce5]/5",
    collection: "k8s" as const,
    floatSlugs: POPULAR_K8S_SLUGS,
  },
  {
    id: "k8sOfficial",
    badge: "Apache 2.0 License",
    badgeIcon: Package,
    title: "CNCF Kubernetes Architecture Icons",
    description: "Official icons from the Kubernetes project. Free under Apache 2.0. Use in docs, diagrams, and presentations.",
    cta: { label: "Browse All", href: "#all" },
    ctaSecondary: { label: "View License", href: "https://github.com/kubernetes/community/tree/master/icons" },
    gradient: "from-[#326ce5]/5 via-background to-[#ffffff]/5 dark:from-[#326ce5]/15 dark:via-background dark:to-[#326ce5]/10",
    accent: "border-[#326ce5]/20 bg-[#326ce5]/10 text-[#326ce5] dark:border-[#326ce5]/20 dark:bg-[#326ce5]/10 dark:text-[#5b8eef]",
    blob: "bg-[#326ce5]/10 dark:bg-[#326ce5]/5",
    collection: "k8s" as const,
    floatSlugs: POPULAR_K8S_SLUGS,
  },
  {
    id: "flags",
    badge: "New: Flags",
    badgeIcon: Package,
    title: "263 Country and Region Flags",
    description: "Every ISO 3166-1 country plus England, Scotland, Wales, Catalonia, the Canary Islands, the EU and the UN. Three shapes each: 4x3, square and circle.",
    cta: { label: "Browse Flags", href: "#popular" },
    ctaSecondary: { label: "How to use", href: "/docs/flags" },
    gradient: "from-sky-50/50 via-background to-sky-50/30 dark:from-sky-950/20 dark:via-background dark:to-sky-950/10",
    accent: "border-sky-200/50 bg-sky-50/80 text-sky-700 dark:border-sky-500/20 dark:bg-sky-500/10 dark:text-sky-400",
    blob: "bg-sky-400/10 dark:bg-sky-500/5",
    collection: "flags" as const,
    floatSlugs: [] as string[],
    flags: true as const,
  },
  {
    id: "community",
    badge: "Community",
    badgeIcon: Users,
    title: "256 Community-Curated Icons",
    description: "Dev tools, databases, frameworks, and platforms sourced from the open-source community. Free to use, always growing.",
    cta: { label: "Browse Icons", href: "#popular" },
    ctaSecondary: { label: "Submit an Icon", href: "/submit" },
    gradient: "from-teal-50/50 via-background to-teal-50/30 dark:from-teal-950/20 dark:via-background dark:to-teal-950/10",
    accent: "border-teal-200/50 bg-teal-50/80 text-teal-700 dark:border-teal-500/20 dark:bg-teal-500/10 dark:text-teal-400",
    blob: "bg-teal-400/10 dark:bg-teal-500/5",
    collection: "community" as const,
    floatSlugs: POPULAR_COMMUNITY_SLUGS,
  },
  {
    id: "auth",
    badge: "CC0, No Attribution",
    badgeIcon: ShieldCheck,
    title: "858 Auth Badge Icons",
    description: "Circular service badges for 2FA setup screens and account security UIs. Exchanges, VPNs, hosting, games, and more.",
    cta: { label: "Browse Badges", href: "#popular" },
    ctaSecondary: { label: "All Categories", href: "#categories" },
    gradient: "from-emerald-50/50 via-background to-emerald-50/30 dark:from-emerald-950/20 dark:via-background dark:to-emerald-950/10",
    accent: "border-emerald-200/50 bg-emerald-50/80 text-emerald-700 dark:border-emerald-500/20 dark:bg-emerald-500/10 dark:text-emerald-400",
    blob: "bg-emerald-400/10 dark:bg-emerald-500/5",
    collection: "auth-badges" as const,
    floatSlugs: POPULAR_AUTH_BADGES_SLUGS,
  },
];

interface HomeHeroProps {
  data: HomeHeroData;
  count: number;
  collections: { name: Collection; count: number }[];
  defaultCollection?: Collection;
  onCategorySelect: (category: string) => void;
  onCollectionSelect: (collection: string) => void;
  /** Brand colours for the animated mark on the first slide. */
  markHexes?: string;
}

function InstallBadge({
  command,
  accent,
  Icon,
}: {
  command: string;
  accent: string;
  Icon: React.ComponentType<{ className?: string }>;
}) {
  const { t } = useT();
  const [copied, setCopied] = useState(false);
  const onCopy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(command);
      setCopied(true);
      capture("hero_install_command_copied", { command });
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      /* clipboard blocked; user can still triple-click the text */
    }
  }, [command]);
  return (
    <button
      type="button"
      onClick={onCopy}
      aria-label={t("home.copyCommand", { command })}
      className={`group mb-3 inline-flex items-center gap-2 rounded-full border px-3 py-1.5 font-mono text-xs shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md active:translate-y-0 ${accent}`}
    >
      <Icon className="h-3 w-3 shrink-0" />
      <span className="select-all opacity-50">$</span>
      <span className="font-medium">{command}</span>
      {copied ? (
        <Check className="h-3.5 w-3.5 shrink-0 text-emerald-500" />
      ) : (
        <Copy className="h-3.5 w-3.5 shrink-0 opacity-50 transition-opacity group-hover:opacity-100" />
      )}
    </button>
  );
}

/** One full row of the Continue rail on a wide screen. */
const CONTINUE_MAX_ITEMS = 8;
/** The rail stays hidden until it has this many, so it never renders as a mostly empty box. */
const CONTINUE_MIN_ITEMS = Math.min(Number(process.env.NEXT_PUBLIC_CONTINUE_MIN_ITEMS) || CONTINUE_MAX_ITEMS, CONTINUE_MAX_ITEMS);

export function HomeHero({
  data,
  count,
  collections,
  defaultCollection,
  onCategorySelect,
  onCollectionSelect,
  markHexes,
}: HomeHeroProps) {
  const { t } = useT();
  const [currentSlide, setCurrentSlide] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  // Off screen or in a hidden tab the banner stops rotating (no re-render of the page below) and its animations pause.
  const heroRef = useRef<HTMLDivElement>(null);
  const [heroVisible, setHeroVisible] = useState(true);
  useEffect(() => {
    const el = heroRef.current;
    if (!el) return;
    let inView = true;
    const apply = (): void => setHeroVisible(inView && !document.hidden);
    const io = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      apply();
    }, { threshold: 0.1 });
    io.observe(el);
    document.addEventListener("visibilitychange", apply);
    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", apply);
    };
  }, []);
  const [selectedIcon, setSelectedIcon] = useState<IconEntry | null>(null);
  // The route decides the collection, so every tab is its own page.
  const activeCollection: Collection = defaultCollection ?? "brands";

  // Filter slides by active collection
  const collectionSlides = useMemo(
    () => ALL_SLIDES.filter((s) => s.collection === activeCollection),
    [activeCollection],
  );

  // Reset slide when collection changes
  useEffect(() => {
    setCurrentSlide(0);
  }, [activeCollection]);

  // The progress fill's own animation drives rotation (see its onAnimationEnd),
  // so the bar and the slide can never drift apart. Pausing or going off screen
  // freezes the animation, which freezes the rotation with it.
  const advanceSlide = useCallback(() => {
    if (collectionSlides.length > 1) setCurrentSlide((prev) => (prev + 1) % collectionSlides.length);
  }, [collectionSlides.length]);

  const handleSelectIcon = useCallback((icon: IconEntry) => {
    setSelectedIcon(icon);
  }, []);

  const recentViewed = useRecentsStore((s) => s.viewed);
  const clearViewed = useRecentsStore((s) => s.clearViewed);
  const compactHeroDismissed = useCompactHeroStore((s) => s.dismissed);
  const dismissCompactHero = useCompactHeroStore((s) => s.dismiss);
  const sectionOrder = useHomePrefsStore((s) => s.sectionOrder);
  const setSectionOrder = useHomePrefsStore((s) => s.setSectionOrder);
  const continueCollapsed = useHomePrefsStore((s) => s.continueCollapsed);
  const toggleContinueCollapsed = useHomePrefsStore((s) => s.toggleContinueCollapsed);
  const allIconsRef = useRef<HTMLElement>(null);
  const [browseVisible, setBrowseVisible] = useState(false);
  const [manifest, setManifest] = useState<IconEntry[] | "error" | null>(null);
  const hasRecentViews = recentViewed.length > 0;
  useEffect(() => {
    const section = allIconsRef.current;
    if (!section) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      setBrowseVisible(true);
      observer.disconnect();
    }, { rootMargin: "400px 0px" });
    observer.observe(section);
    return () => observer.disconnect();
  }, []);

  // The grid and stored history can reference any icon in the catalog.
  useEffect(() => {
    if (!browseVisible && !hasRecentViews) return;
    let active = true;
    loadIconsManifest()
      .then((icons) => {
        if (active) setManifest(icons);
      })
      .catch(() => {
        if (active) setManifest("error");
      });
    return () => { active = false; };
  }, [browseVisible, hasRecentViews]);

  const collectionIcons = useMemo(
    () => browseVisible && Array.isArray(manifest) ? manifest.filter((icon) => icon.collection === activeCollection) : null,
    [activeCollection, browseVisible, manifest],
  );

  const recentViewedIcons = useMemo(() => {
    if (!Array.isArray(manifest) || recentViewed.length === 0) return [];
    const iconsBySlug = getIconsBySlugMap();
    const result: { entry: IconEntry; ts: number }[] = [];
    for (let i = 0; i < recentViewed.length; i++) {
      const r = recentViewed[i];
      const entry = iconsBySlug.get(r.slug);
      if (entry) {
        result.push({ entry, ts: r.ts });
        if (result.length >= CONTINUE_MAX_ITEMS) break;
      }
    }
    return result;
  }, [recentViewed, manifest]);

  // First-time visitors (nothing viewed yet) see universally-recognizable
  // Popular icons first; returning visitors see Recently Added first, since
  // that's the part most likely to have genuinely new content on a repeat
  // visit. An explicit toggle overrides this and sticks once set.
  let effectiveOrder: "popular" | "recent" = hasRecentViews ? "recent" : "popular";
  if (sectionOrder === "recent-first") effectiveOrder = "recent";
  if (sectionOrder === "popular-first") effectiveOrder = "popular";

  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 60_000);
    return () => window.clearInterval(id);
  }, []);

  function shortAgo(ts: number): string {
    const s = Math.max(0, Math.floor((now - ts) / 1000));
    if (s < 60) return t("home.ago.now");
    const m = Math.floor(s / 60);
    if (m < 60) return t("home.ago.minutes", { count: m });
    const h = Math.floor(m / 60);
    if (h < 24) return t("home.ago.hours", { count: h });
    const d = Math.floor(h / 24);
    if (d < 30) return t("home.ago.days", { count: d });
    return t("home.ago.months", { count: Math.floor(d / 30) });
  }

  const { popularIcons, recentIcons: collectionRecentIcons, topCategories } = data.collections[activeCollection];

  const fallbackSlide = ALL_SLIDES.find((s) => s.dynamicCount) ?? ALL_SLIDES[0];
  const slide = collectionSlides.length > 0
    ? collectionSlides[currentSlide % collectionSlides.length]
    : fallbackSlide;
  const BadgeIcon = slide.badgeIcon;
  const countText = count.toLocaleString();
  // English literals on each slide are the fallback when a key is missing.
  const slideText = (sl: Slide) => {
    const k = `home.slides.${sl.id}`;
    const title = sl.dynamicCount ? `${countText}+ ${sl.title}` : sl.title;
    return {
      badge: sl.badge.startsWith("npm install") ? sl.badge : t(`${k}.badge`, { count, defaultValue: sl.badge }),
      title: t(`${k}.title`, { count, defaultValue: title }),
      description: t(`${k}.description`, { defaultValue: sl.description }),
      cta: t(`${k}.cta`, { defaultValue: sl.cta.label }),
      ctaSecondary: t(`${k}.ctaSecondary`, { defaultValue: sl.ctaSecondary.label }),
    };
  };
  const slideTx = slideText(slide);
  const proofLogos = (slide.adopters ?? []).flatMap((a) => {
    const icon = data.slideIcons[a.slug];
    return icon ? [{ a, icon }] : [];
  });

  // Compact hero (md-to-lg gap, ~768-1023px) always shows the active
  // collection's first slide and never rotates - there are no pagination
  // dots in the single-row layout, so there's nothing to advance.
  const compactSlide = collectionSlides.length > 0 ? collectionSlides[0] : fallbackSlide;
  const CompactIcon = compactSlide.badgeIcon;
  const compactTx = slideText(compactSlide);

  // Pick up to 6 (8 on the proof slide) floating icons matching the current slide's collection
  const floatingIcons = useMemo(() => {
    const activeSlide = collectionSlides.length > 0
      ? collectionSlides[currentSlide % collectionSlides.length]
      : fallbackSlide;
    const MAX_FLOAT = activeSlide.adopters ? 8 : 6;
    const result: HeroVisualIcon[] = [];
    for (let i = 0; i < activeSlide.floatSlugs.length; i++) {
      const entry = data.slideIcons[activeSlide.floatSlugs[i]];
      if (entry) {
        result.push(entry);
        if (result.length >= MAX_FLOAT) break;
      }
    }
    return result;
  }, [currentSlide, collectionSlides, fallbackSlide, data.slideIcons]);

  // Start the rows with the slide's curated icons and fill the remaining slots in catalog order.
  const rowIcons = useMemo(() => {
    const activeSlide = collectionSlides.length > 0
      ? collectionSlides[currentSlide % collectionSlides.length]
      : fallbackSlide;
    const seen = new Set<string>();
    const out: HeroVisualIcon[] = [];
    for (const slug of activeSlide.floatSlugs) {
      const entry = data.slideIcons[slug];
      if (entry && !seen.has(slug)) { seen.add(slug); out.push(entry); }
    }
    for (const entry of data.collections[activeSlide.collection].rowCandidates) {
      if (out.length >= HERO_ROW_ICON_LIMIT) break;
      if (!seen.has(entry.slug)) { seen.add(entry.slug); out.push(entry); }
    }
    return out;
  }, [currentSlide, collectionSlides, fallbackSlide, data]);

  // Warm the next slide's first icons while the current one is showing, so the switch does not pop in image by image.
  useEffect(() => {
    if (collectionSlides.length <= 1 || !heroVisible) return;
    const next = collectionSlides[(currentSlide + 1) % collectionSlides.length];
    if (!next || next.flags || next.ui || next.mark) return;
    for (const slug of next.floatSlugs.slice(0, 20)) {
      const entry = data.slideIcons[slug];
      if (entry) {
        const img = new Image();
        img.src = entry.variants.light || entry.variants.default;
      }
    }
  }, [currentSlide, collectionSlides, heroVisible, data.slideIcons]);

  const rowsMode = !slide.flags && !slide.ui && !slide.mark && !slide.adopters && rowIcons.length > 0;

  // Predefined positions for floating icons (scattered, not grid). Timings
  // are baked in as Tailwind arbitrary-value classes (not inline styles)
  // since this is a small fixed set known at build time.
  const FLOAT_POSITIONS = [
    { position: "top-[8%] end-[5%]", entranceDelay: "[animation-delay:0s]", size: "h-10 w-10", opacity: "opacity-25", floatTiming: "[animation-delay:0s] [animation-duration:4s]" },
    { position: "top-[20%] end-[18%]", entranceDelay: "[animation-delay:0.08s]", size: "h-8 w-8", opacity: "opacity-20", floatTiming: "[animation-delay:0.8s] [animation-duration:4.5s]" },
    { position: "top-[55%] end-[3%]", entranceDelay: "[animation-delay:0.16s]", size: "h-9 w-9", opacity: "opacity-15", floatTiming: "[animation-delay:1.6s] [animation-duration:5s]" },
    { position: "top-[40%] end-[22%]", entranceDelay: "[animation-delay:0.24s]", size: "h-7 w-7", opacity: "opacity-20", floatTiming: "[animation-delay:2.4s] [animation-duration:5.5s]" },
    { position: "top-[70%] end-[15%]", entranceDelay: "[animation-delay:0.32s]", size: "h-11 w-11", opacity: "opacity-15", floatTiming: "[animation-delay:0.4s] [animation-duration:6s]" },
    { position: "top-[15%] end-[30%]", entranceDelay: "[animation-delay:0.4s]", size: "h-6 w-6", opacity: "opacity-10", floatTiming: "[animation-delay:1.2s] [animation-duration:6.5s]" },
  ];

  // Proof slide: real logos stay legible, so larger tiles, full opacity and a
  // tighter right-hand band that clears the copy at 1024 to 1440.
  const PROOF_POSITIONS = [
    { position: "top-[7%] end-[4%]", entranceDelay: "[animation-delay:0s]", size: "h-12 w-12", opacity: "opacity-100", floatTiming: "[animation-delay:0s] [animation-duration:4s]" },
    { position: "top-[12%] end-[21%]", entranceDelay: "[animation-delay:0.08s]", size: "h-10 w-10", opacity: "opacity-100", floatTiming: "[animation-delay:0.8s] [animation-duration:4.5s]" },
    { position: "top-[36%] end-[11%]", entranceDelay: "[animation-delay:0.16s]", size: "h-11 w-11", opacity: "opacity-100", floatTiming: "[animation-delay:1.6s] [animation-duration:5s]" },
    { position: "top-[40%] end-[27%]", entranceDelay: "[animation-delay:0.24s]", size: "h-9 w-9", opacity: "opacity-100", floatTiming: "[animation-delay:2.4s] [animation-duration:5.5s]" },
    { position: "top-[60%] end-[3%]", entranceDelay: "[animation-delay:0.32s]", size: "h-10 w-10", opacity: "opacity-100", floatTiming: "[animation-delay:0.4s] [animation-duration:6s]" },
    { position: "top-[62%] end-[19%]", entranceDelay: "[animation-delay:0.4s]", size: "h-12 w-12", opacity: "opacity-100", floatTiming: "[animation-delay:1.2s] [animation-duration:6.5s]" },
    { position: "top-[8%] end-[36%]", entranceDelay: "[animation-delay:0.48s]", size: "h-9 w-9", opacity: "opacity-100", floatTiming: "[animation-delay:2s] [animation-duration:5s]" },
    { position: "top-[78%] end-[9%]", entranceDelay: "[animation-delay:0.56s]", size: "h-9 w-9", opacity: "opacity-100", floatTiming: "[animation-delay:2.8s] [animation-duration:5.5s]" },
  ];

  // Sliding switch between the two orders. "auto" picks popular-first for
  // first-time visitors and recent-first for returning ones (see
  // isReturningVisitor above); touching the switch overrides auto and
  // sticks from then on. Rendered inside whichever section's header is
  // currently first, instead of its own row, so it never pushes the grid
  // down an extra line.
  const orderSwitch = (
    <button
      type="button"
      role="switch"
      aria-checked={effectiveOrder === "recent"}
      aria-label={effectiveOrder === "popular" ? t("home.showingPopularFirst") : t("home.showingRecentFirst")}
      onClick={() => setSectionOrder(effectiveOrder === "popular" ? "recent-first" : "popular-first")}
      className="relative inline-flex h-7 w-[132px] shrink-0 items-center rounded-full bg-muted/60 p-0.5 dark:bg-white/[0.06]"
    >
      <span
        className={cn(
          "absolute top-0.5 bottom-0.5 start-0.5 w-[63px] rounded-full bg-foreground shadow-sm transition-transform duration-200 ease-out",
          effectiveOrder === "recent" && "translate-x-[63px] rtl:-translate-x-[63px]"
        )}
      />
      <span className={cn("relative z-10 flex w-[64px] items-center justify-center gap-1 text-[10px] font-medium transition-colors", effectiveOrder === "popular" ? "text-background" : "text-muted-foreground")}>
        <Flame className="h-3.5 w-3.5" />
        {t("home.popular")}
      </span>
      <span className={cn("relative z-10 flex w-[64px] items-center justify-center gap-1 text-[10px] font-medium transition-colors", effectiveOrder === "recent" ? "text-background" : "text-muted-foreground")}>
        <Clock className="h-3.5 w-3.5" />
        {t("home.recent")}
      </span>
    </button>
  );

  const scopeLabel = activeCollection === "brands" ? null : COLLECTIONS_META[activeCollection]?.heroLabel ?? null;

  // The ad is one more card in whichever grid comes first.
  const topGrid = effectiveOrder === "recent" && collectionRecentIcons.length > 0 ? "recent" : "popular";
  const gridCells = (icons: IconEntry[], grid: "popular" | "recent") => {
    const cells = icons.map((icon) => <IconCard key={icon.slug} icon={icon} onSelect={handleSelectIcon} />);
    return grid === topGrid ? withGridAd(cells) : cells;
  };

  const recentSection = collectionRecentIcons.length > 0 && (
    <section key="recent">
      <div className="mb-4 flex items-center gap-2">
        <Clock className="h-3.5 w-3.5 text-muted-foreground" />
        <h2 className="text-sm font-semibold text-foreground">{scopeLabel ? t("home.scopedRecentlyAdded", { scope: scopeLabel }) : t("home.recentlyAdded")}</h2>
        <div className="h-px flex-1 bg-border/40 dark:bg-white/[0.04]" />
        {effectiveOrder === "recent" && orderSwitch}
        <Link
          href="/?sort=recent"
          className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
        >
          {t("home.viewAll")}
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
      <div className="grid grid-flow-dense grid-cols-3 gap-2 sm:grid-cols-4 sm:gap-3 lg:grid-cols-6">
        {gridCells(collectionRecentIcons, "recent")}
      </div>
    </section>
  );

  const popularSection = (
    <section key="popular" id="popular" className="scroll-mt-24">
      <div className="mb-4 flex items-center gap-2">
        <h2 className="text-sm font-semibold text-foreground">
          {activeCollection === "aws" ? t("home.popularAws") : activeCollection === "azure" ? t("home.popularAzure") : activeCollection === "gcp" ? t("home.popularGcp") : scopeLabel ? t("home.scopedPopular", { scope: scopeLabel }) : t("home.popular")}
        </h2>
        <div className="h-px flex-1 bg-border/40 dark:bg-white/[0.04]" />
        {effectiveOrder === "popular" && orderSwitch}
        <Link
          href="/?sort=popular"
          className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
        >
          {t("home.viewAll")}
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
      <div className="grid grid-flow-dense grid-cols-3 gap-2 sm:grid-cols-4 sm:gap-3 lg:grid-cols-5 xl:grid-cols-6">
        {gridCells(popularIcons, "popular")}
      </div>
    </section>
  );

  return (
    <div className="flex flex-col gap-8 pb-6">
      {/* Hero carousel - lifted card with depth. Hidden at the md-to-lg
          gap (~768-1023px, tablet/foldable-class viewports) where the
          compact single-row banner below takes over instead - the full
          carousel already looks right below md and from lg upward. */}
      <div className="relative md:hidden lg:block">
        {/* Bottom shadow layer for lifted effect */}
        <div className="absolute -bottom-2 start-4 end-4 h-8 rounded-3xl bg-black/5 blur-xl dark:bg-black/30" />
        <div className="absolute -bottom-1 start-8 end-8 h-4 rounded-2xl bg-black/[0.03] blur-md dark:bg-black/20" />

        <div
          ref={heroRef}
          data-offscreen={!heroVisible}
          className={`hero-root @container relative isolate overflow-hidden rounded-3xl border border-border/40 bg-gradient-to-br ${slide.gradient} px-5 pb-11 pt-6 shadow-[0_8px_30px_-6px_rgba(0,0,0,0.08),0_2px_8px_-2px_rgba(0,0,0,0.04),inset_0_1px_0_rgba(255,255,255,0.15)] transition-colors duration-700 sm:px-10 sm:pb-14 sm:pt-11 dark:border-white/[0.08] dark:shadow-[0_8px_30px_-6px_rgba(0,0,0,0.4),0_2px_8px_-2px_rgba(0,0,0,0.2),inset_0_1px_0_rgba(255,255,255,0.05)]`}
          onMouseEnter={() => setIsPaused(true)}
          onMouseLeave={() => setIsPaused(false)}
        >
          {/* Top highlight edge */}
          <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/30 to-transparent dark:via-white/10" />

          {/* One-shot light sweep on slide change, purely decorative. */}
          <div
            key={`shimmer-${currentSlide}`}
            className="animate-hero-shimmer pointer-events-none absolute inset-y-0 start-0 z-10 w-1/3 bg-gradient-to-r from-transparent via-white/25 to-transparent dark:via-white/10"
          />

          {/* Min-height reserves space so rotating slide titles/descriptions
              of different lengths don't trigger Cumulative Layout Shift.
              Sized to the longest expected slide content. */}
          <div className={cn("relative z-10 max-w-2xl min-h-[190px] sm:min-h-[200px] @5xl:max-w-[min(42rem,calc(100cqw-32rem))]", slide.mark && "@4xl:max-w-[35rem] @5xl:max-w-[35rem]")}>
            {/* Slide content with fade */}
            <div key={currentSlide} className="animate-fade-in">
              {slide.badge.startsWith("npm install") ? (
                <InstallBadge command={slide.badge} accent={slide.accent} Icon={BadgeIcon} />
              ) : (
                <div className={`mb-2 inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium shadow-sm sm:mb-3 sm:px-3 sm:py-1 sm:text-xs ${slide.accent}`}>
                  <BadgeIcon className="h-3 w-3" />
                  {slideTx.badge}
                </div>
              )}
              <h1 className="mb-1.5 text-lg font-bold tracking-tight whitespace-pre-line sm:mb-2 sm:text-3xl">
                {withBrand(slideTx.title)}
              </h1>
              <p className="mb-4 max-w-lg text-[13px] leading-snug text-foreground/75 sm:mb-6 sm:text-base sm:leading-relaxed">
                {slideTx.description}
              </p>
              <div className="flex flex-wrap gap-2 sm:gap-3">
                {slide.cta.href.startsWith("http") ? (
                  <a
                    href={withUtm(slide.cta.href, "home_hero")}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group/cta inline-flex items-center gap-2 rounded-xl min-h-[40px] px-4 py-2 text-xs font-medium shadow-lg transition-all hover:-translate-y-0.5 hover:shadow-xl sm:px-5 sm:py-2.5 sm:text-sm bg-foreground text-background shadow-black/10 hover:opacity-90 dark:shadow-black/30"
                  >
                    {slideTx.cta}
                    <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover/cta:translate-x-0.5" />
                  </a>
                ) : (
                  <Link
                    href={slide.cta.href}
                    className="group/cta inline-flex items-center gap-2 rounded-xl bg-foreground min-h-[40px] px-4 py-2 text-xs font-medium text-background shadow-lg shadow-black/10 transition-all hover:-translate-y-0.5 hover:opacity-90 hover:shadow-xl sm:px-5 sm:py-2.5 sm:text-sm dark:shadow-black/30"
                  >
                    {slideTx.cta}
                    <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover/cta:translate-x-0.5" />
                  </Link>
                )}
                {slide.ctaSecondary.href.startsWith("http") ? (
                  <a
                    href={withUtm(slide.ctaSecondary.href, "home_hero")}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded-xl border border-border/60 bg-background/50 min-h-[40px] px-4 py-2 text-xs font-medium text-foreground shadow-sm backdrop-blur-sm transition-all hover:bg-background/80 hover:shadow-md sm:px-5 sm:py-2.5 sm:text-sm dark:border-white/[0.1] dark:bg-white/[0.05]"
                  >
                    {slideTx.ctaSecondary}
                  </a>
                ) : (
                  <Link
                    href={slide.ctaSecondary.href}
                    className="inline-flex items-center gap-2 rounded-xl border border-border/60 bg-background/50 min-h-[40px] px-4 py-2 text-xs font-medium text-foreground shadow-sm backdrop-blur-sm transition-all hover:bg-background/80 hover:shadow-md sm:px-5 sm:py-2.5 sm:text-sm dark:border-white/[0.1] dark:bg-white/[0.05]"
                  >
                    {slideTx.ctaSecondary}
                  </Link>
                )}
              </div>
              {proofLogos.length > 0 && (
                <ul className="mt-4 flex flex-wrap items-center gap-2 @5xl:hidden">
                  {proofLogos.map(({ a, icon }) => (
                    <li key={a.slug}>
                      <a
                        href={a.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={a.label}
                        className={cn("flex h-10 w-10 items-center justify-center rounded-xl border border-border/50 bg-background/70 p-2 shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring dark:border-white/10 dark:bg-white/[0.06]", logoPlateClass(a.slug))}
                      >
                        <img src={icon.variants.light || icon.variants.default} alt="" className="h-full w-full object-contain dark:hidden" />
                        <img src={icon.variants.dark || icon.variants.default} alt="" className="hidden h-full w-full object-contain dark:block" />
                      </a>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          {/* Decorative blobs - the first one drifts slowly for an ambient,
              alive backdrop instead of a static painted gradient. */}
          <div className={`pointer-events-none absolute -top-24 -end-24 h-80 w-80 rounded-full ${slide.blob} opacity-80 blur-3xl transition-colors duration-700`} />
          <div className={`pointer-events-none absolute -bottom-14 -end-14 h-52 w-52 rounded-full ${slide.blob} opacity-70 blur-2xl transition-colors duration-700`} />
          <div className={`pointer-events-none absolute top-1/2 start-1/3 h-40 w-40 -translate-y-1/2 rounded-full ${slide.blob} opacity-30 blur-3xl transition-colors duration-700`} />

          {/* Floating scattered icons - outer div plays a one-shot staggered
              entrance (opacity 0->1) whenever the slide's logo set changes,
              inner div holds the continuous float + resting dim opacity, so
              the two animations don't fight over the same CSS property. */}
          {slide.mark && markHexes && (
            <div key={`mark-${currentSlide}`} className={MARK_SCENE_CLASS}>
              {/* The dark side is part of the card: one short neutral fade, no edge of its own. */}
              <div aria-hidden="true" className={cn("pointer-events-none absolute inset-0 hidden bg-neutral-950 @4xl:block", MARK_DARK_MASK)} />
              <div className={cn("pointer-events-none absolute inset-0 hidden overflow-hidden @4xl:block", MARK_COPY_MASK)}>
                <div className={cn("absolute inset-0", MARK_LIGHT_MASK)}>
                  <IconRowsVisual wide icons={rowIcons} tilt="left" tileClass={ROW_TILE.brands} plateClass={markPlateClass} className={MARK_ROWS_CLASS} />
                </div>
              </div>
              {/* Same rows in the dark theme, in step with the light ones. They pause together and are gone before the globe. */}
              <div aria-hidden="true" inert className={cn("dark pointer-events-none absolute inset-0 hidden overflow-hidden group-has-[.flags-scene:hover]/mark:[&_.flags-row]:[animation-play-state:paused] @4xl:block", MARK_DARK_ROWS_MASK)}>
                <IconRowsVisual wide icons={rowIcons} tilt="left" tileClass={ROW_TILE.brands} plateClass={markPlateClass} className={MARK_ROWS_CLASS} />
              </div>
              <DriftDots className={cn("pointer-events-none absolute inset-0 hidden opacity-70 @4xl:block", MARK_DOTS_MASK)} />
              {/* A phone gets a corner of the globe, wider cards the whole of it at the end edge. */}
              <div aria-hidden="true" className={MARK_ORB_CLASS}>
                {/* Brand orange behind the globe only, so the fade edge stays neutral. */}
                <div className="absolute inset-y-0 -inset-x-[20%] bg-[radial-gradient(closest-side,rgba(249,115,22,0.3),rgba(249,115,22,0.12)_55%,transparent)]" />
                <MarkField hexes={markHexes} tone="dark" entrance="condense" className="pointer-events-auto absolute inset-x-0 inset-y-2" />
              </div>
            </div>
          )}

          <div className="pointer-events-none absolute inset-0 hidden @5xl:block">
            {slide.flags && (
              <div key={`flags-${currentSlide}`} className="hero-fade-in absolute -end-6 top-1/2 -translate-y-1/2">
                <FlagsHeroVisual />
              </div>
            )}
            {slide.ui && (
              <div key={`ui-${currentSlide}`} className="hero-fade-in absolute end-10 top-1/2 -translate-y-1/2 xl:end-16">
                <UiHeroPreview />
              </div>
            )}
            {rowsMode && (
              <div key={`rows-${currentSlide}`} className="hero-fade-in absolute -end-6 top-1/2 -translate-y-1/2">
                <IconRowsVisual
                  icons={rowIcons}
                  tilt={currentSlide % 2 === 0 ? "left" : "right"}
                  tileClass={ROW_TILE[slide.collection] ?? ROW_TILE.brands}
                  plateClass={logoPlateClass}
                />
              </div>
            )}
            {(rowsMode || slide.mark ? [] : floatingIcons).map((icon, i) => {
              const pos = (slide.adopters ? PROOF_POSITIONS : FLOAT_POSITIONS)[i];
              const adopter = slide.adopters?.find((a) => a.slug === icon.slug);
              const tile = (
                <div className={cn(pos.size, "rounded-xl border border-border/40 bg-background/70 p-1.5 shadow-lg shadow-black/5 dark:border-white/10 dark:bg-white/[0.06] dark:shadow-black/20", logoPlateClass(icon.slug))}>
                  <img src={icon.variants.light || icon.variants.default} alt="" className={cn("h-full w-full object-contain dark:hidden", logoImgClass(icon.slug))} />
                  <img src={icon.variants.dark || icon.variants.default} alt="" className={cn("hidden h-full w-full object-contain dark:block", logoImgClass(icon.slug))} />
                </div>
              );
              if (adopter) {
                return (
                  <div
                    key={`${currentSlide}-${icon.slug}`}
                    className={`animate-float-in absolute ${pos.position} ${pos.entranceDelay}`}
                  >
                    <div className={`animate-float ${pos.floatTiming}`}>
                      <a
                        href={adopter.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={adopter.label}
                        className="pointer-events-auto block rounded-xl opacity-90 transition-opacity hover:opacity-100 focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        {tile}
                      </a>
                    </div>
                  </div>
                );
              }
              return (
                <div
                  key={`${currentSlide}-${icon.slug}`}
                  className={`animate-float-in absolute ${pos.position} ${pos.entranceDelay}`}
                >
                <div className={`animate-float ${pos.opacity} ${pos.floatTiming}`}>
                  <div className={`${pos.size} rounded-xl border border-white/10 ${slide.collection === "aws" ? "bg-[#ff9900]/10 dark:bg-[#ff9900]/5" : slide.collection === "azure" ? "bg-[#0078d4]/10 dark:bg-[#0078d4]/5" : slide.collection === "gcp" ? "bg-[#4285f4]/10 dark:bg-[#4285f4]/5" : "bg-background/30"} p-1.5 shadow-lg shadow-black/5 dark:border-white/5 dark:shadow-black/20`}>
                    <img src={icon.variants.light || icon.variants.default} alt="" className="h-full w-full object-contain dark:hidden" />
                    <img src={icon.variants.dark || icon.variants.default} alt="" className="hidden h-full w-full object-contain dark:block" />
                  </div>
                </div>
                </div>
              );
            })}
          </div>

        {/* Thin glowing progress dots */}
        <div className="absolute bottom-2.5 left-1/2 z-10 flex -translate-x-1/2 items-center gap-2 rounded-full border border-border/40 bg-background/70 px-2.5 py-1.5 shadow-sm backdrop-blur-md">
          {collectionSlides.map((_, i) => (
            <button
              key={i}
              type="button"
              onClick={() => setCurrentSlide(i)}
              className="group relative rounded-full before:absolute before:-inset-x-1 before:-inset-y-3 before:content-[''] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
              aria-label={t("home.goToSlide", { count: i + 1 })}
            >
              <div
                className={`h-1 rounded-full transition-[width,background-color,box-shadow] duration-300 ${
                  i === currentSlide
                    ? "w-10 bg-foreground/50 shadow-[0_0_6px_rgba(255,255,255,0.3)]"
                    : "w-2 bg-foreground/15 hover:bg-foreground/25"
                }`}
              />
              {/* Active glow fill */}
              {i === currentSlide && !isPaused && (
                <div onAnimationEnd={advanceSlide} style={{ "--slide-ms": `${SLIDE_MS}ms` } as React.CSSProperties} className="animate-progress absolute inset-y-0 start-0 w-full origin-left rounded-full bg-foreground/70 shadow-[0_0_8px_rgba(255,255,255,0.4)] [animation-duration:var(--slide-ms)] [animation-name:progress] [animation-timing-function:linear]" />
              )}
            </button>
          ))}
        </div>
      </div>
      </div>

      {/* Compact hero - single-row banner for the md-to-lg gap (~768-1023px,
          tablet/foldable-class viewports) where the full carousel above
          pushes the icon grid too far below the fold. No description, no
          rotation, one primary CTA, and a dismiss control backed by
          localStorage so it does not come back once closed. */}
      {!compactHeroDismissed && (
        <div
          className={`relative hidden items-center gap-3 overflow-hidden rounded-2xl border border-border/40 bg-gradient-to-r ${compactSlide.gradient} px-4 py-3 shadow-sm md:flex lg:hidden dark:border-white/[0.06]`}
        >
          <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border ${compactSlide.accent}`}>
            <CompactIcon className="h-4 w-4" />
          </span>
          <p className="min-w-0 flex-1 truncate text-sm font-semibold text-foreground">
            {withBrand(compactTx.title)}
          </p>
          {compactSlide.cta.href.startsWith("http") ? (
            <a
              href={withUtm(compactSlide.cta.href, "home_hero_compact")}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-foreground px-3 py-1.5 text-xs font-medium text-background shadow-sm transition-opacity hover:opacity-90"
            >
              {compactTx.cta}
              <ArrowRight className="h-3.5 w-3.5" />
            </a>
          ) : (
            <Link
              href={compactSlide.cta.href}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-foreground px-3 py-1.5 text-xs font-medium text-background shadow-sm transition-opacity hover:opacity-90"
            >
              {compactTx.cta}
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          )}
          <button
            type="button"
            onClick={dismissCompactHero}
            aria-label={t("home.dismissBanner")}
            title={t("home.dismiss")}
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-muted-foreground/60 transition-colors hover:bg-foreground/10 hover:text-foreground"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      <div className="empty:hidden">
          {/* Continue, only for returning visitors */}
          {recentViewedIcons.length >= CONTINUE_MIN_ITEMS && (
            <section
              className="relative rounded-2xl border border-border/50 bg-card/60 px-4 py-4 shadow-[0_1px_2px_rgba(0,0,0,0.03)] sm:px-5 dark:border-white/[0.07] dark:bg-white/[0.02]"
              aria-labelledby="recents-rail-heading"
            >
              <div className="mb-3 flex items-center justify-between gap-2">
                <div className="flex min-w-0 items-baseline gap-2.5">
                  <h2 id="recents-rail-heading" className="text-[15px] font-semibold tracking-tight text-foreground">
                    {t("home.continue")}
                  </h2>
                  <span className="hidden truncate text-[11px] text-muted-foreground sm:inline">
                    {t("home.whereYouLeftOff")}
                  </span>
                  <span className="rounded-full bg-foreground/[0.06] px-1.5 py-px font-mono text-[10px] tabular-nums text-muted-foreground dark:bg-white/[0.06]">
                    {recentViewedIcons.length}
                  </span>
                </div>
                <div className="flex items-center gap-1">
                  <Link
                    href="/recents"
                    className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                  >
                    {t("home.viewAll")}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                  <button
                    type="button"
                    onClick={toggleContinueCollapsed}
                    aria-expanded={!continueCollapsed}
                    aria-controls="continue-rail"
                    className="flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground/50 transition-colors hover:bg-accent hover:text-foreground"
                    aria-label={continueCollapsed ? t("home.expandContinue") : t("home.collapseContinue")}
                    title={continueCollapsed ? t("home.expand") : t("home.collapse")}
                  >
                    <ChevronRight className={cn("h-3.5 w-3.5 transition-transform duration-200", !continueCollapsed && "rotate-90")} />
                  </button>
                  <button
                    type="button"
                    onClick={() => clearViewed()}
                    className="flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground/50 transition-colors hover:bg-destructive/10 hover:text-destructive"
                    aria-label={t("home.clearViewed")}
                    title={t("home.clearRecents")}
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
              <div
                id="continue-rail"
                className={cn(
                  "-mx-1 gap-2 overflow-x-auto px-1 pb-1 sm:grid sm:grid-cols-4 sm:gap-2.5 sm:overflow-visible lg:grid-cols-8",
                  continueCollapsed ? "hidden" : "flex"
                )}
              >
                {recentViewedIcons.map(({ entry, ts }, idx) => (
                  <Link
                    key={entry.slug}
                    href={`/icon/${entry.slug}`}
                    onClick={() => {
                      capture("recents_clicked", {
                        kind: "viewed",
                        slug: entry.slug,
                        source: "home_rail",
                      });
                    }}
                    className={cn(
                      "group/recent flex min-w-[120px] shrink-0 items-center sm:min-w-0 gap-2.5 rounded-xl border bg-background/60 p-2 transition-all hover:-translate-y-0.5 hover:shadow-md sm:w-auto sm:flex-col sm:items-center sm:gap-1.5 sm:p-2.5 dark:bg-white/[0.02]",
                      idx === 0
                        ? "border-orange-500/30 ring-1 ring-orange-500/15 hover:border-orange-500/50 dark:border-orange-500/30"
                        : "border-border/50 hover:border-foreground/25 dark:border-white/[0.07] dark:hover:border-white/[0.18]",
                    )}
                  >
                    <span
                      className={cn(
                        "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-muted/60 dark:bg-white/[0.04]",
                        logoPlateClass(entry.slug),
                      )}
                    >
                      <img
                        src={entry.variants.default}
                        alt=""
                        className={cn(
                          "h-6 w-6 object-contain transition-transform duration-200 group-hover/recent:scale-110",
                          logoImgClass(entry.slug),
                        )}
                        loading="lazy"
                      />
                    </span>
                    <span className="flex min-w-0 flex-1 flex-col gap-0.5 sm:w-full sm:items-center sm:text-center">
                      <span className="line-clamp-1 w-full text-[12px] font-medium text-foreground group-hover/recent:text-foreground sm:line-clamp-1 sm:text-[11px]">
                        {entry.title}
                      </span>
                      <span className="text-[10px] text-muted-foreground/70 tabular-nums">
                        {shortAgo(ts)}
                      </span>
                    </span>
                  </Link>
                ))}
              </div>
            </section>
          )}
      </div>

      {/* Collection switcher: one scrolling row so no tab ever wraps alone, and the
          active tab is the strongest accent below the hero. */}
      {collections.length > 1 && (
        <div className="relative">
          <nav
            className="scrollbar-none flex snap-x items-center gap-0.5 overflow-x-auto rounded-2xl border border-border/50 bg-muted/30 p-1 pe-8 dark:border-white/[0.08] dark:bg-white/[0.03]"
            aria-label={t("home.iconCollections")}
          >
            {collections.map((col) => {
              const meta = COLLECTIONS_META[col.name];
              const Icon = meta?.icon;
              const isActive = activeCollection === col.name;
              return (
                <Link
                  key={col.name}
                  href={col.name === "brands" ? "/" : `/collection/${col.name}`}
                  scroll={false}
                  aria-current={isActive ? "page" : undefined}
                  onClick={() => capture("collection_switched", { collection: col.name })}
                  className={cn(
                    "inline-flex h-9 shrink-0 snap-start items-center gap-1.5 rounded-xl px-2.5 text-[13px] font-medium whitespace-nowrap transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    isActive
                      ? "bg-orange-500/15 text-foreground ring-1 ring-orange-500/40 dark:bg-orange-500/20"
                      : "text-muted-foreground hover:bg-accent hover:text-foreground dark:hover:bg-white/[0.06]",
                  )}
                >
                  {Icon && <Icon className={cn("h-4 w-4", isActive ? meta.color : "opacity-70")} />}
                  {col.name === "flags" ? t("nav.flags") : TAB_LABELS[col.name] ?? meta?.heroLabel ?? col.name}
                  <span
                    className={cn(
                      "rounded-full px-1.5 py-0.5 font-mono text-[11px] leading-none",
                      isActive
                        ? "bg-orange-500/25 text-foreground/80"
                        : "bg-muted/70 text-muted-foreground/80 dark:bg-white/[0.06]",
                    )}
                  >
                    {col.count.toLocaleString()}
                  </span>
                </Link>
              );
            })}
          </nav>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 end-0 w-10 rounded-e-2xl bg-gradient-to-l from-background to-transparent rtl:bg-gradient-to-r"
          />
        </div>
      )}

      {/* Popular / Recently Added - order depends on hasRecentViews
          (first-time sees universally-recognizable Popular first) unless
          overridden by the switch embedded in whichever section is
          currently first, which then sticks. */}
      {effectiveOrder === "recent" ? (
        <>
          {recentSection}
          {popularSection}
        </>
      ) : (
        <>
          {popularSection}
          {recentSection}
        </>
      )}

      {/* Browse by category */}
      <section id="categories" className="scroll-mt-24">
        <div className="mb-4 flex items-center gap-2">
          <h2 className="text-sm font-semibold text-foreground">{t("home.browseByCategory")}</h2>
          <div className="h-px flex-1 bg-border/40 dark:bg-white/[0.04]" />
        </div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4">
          {topCategories.map((cat) => (
            <button
              key={cat.name}
              type="button"
              onClick={() => {
                onCollectionSelect(activeCollection);
                onCategorySelect(cat.name);
              }}
              className="group flex items-center justify-between rounded-xl border border-border/40 bg-card/50 px-4 py-3 text-start transition-all hover:border-border hover:bg-card hover:shadow-md dark:border-white/[0.06] dark:bg-white/[0.02] dark:hover:border-white/[0.1] dark:hover:bg-white/[0.04]"
            >
              <span className="text-sm font-medium text-foreground">{cat.name}</span>
              <span className="rounded-full bg-muted/60 px-2 py-0.5 font-mono text-[10px] text-muted-foreground dark:bg-white/[0.04]">
                {cat.count}
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* All Icons - with infinite scroll */}
      <section id="all" ref={allIconsRef} className="scroll-mt-24">
        <div className="mb-4 flex items-center gap-2">
          <h2 className="text-sm font-semibold text-foreground">
            {activeCollection === "brands" ? t("home.allIcons") : t("home.allCollectionIcons", { collection: COLLECTIONS_META[activeCollection]?.heroLabel ?? activeCollection })}
          </h2>
          <span className="text-xs text-muted-foreground">{collections.find((entry) => entry.name === activeCollection)?.count.toLocaleString()}</span>
          <div className="h-px flex-1 bg-border/40 dark:bg-white/[0.04]" />
        </div>
        {collectionIcons ? (
          <IconGrid icons={collectionIcons} ad={false} />
        ) : manifest === "error" && browseVisible ? (
          <p className="py-24 text-center text-sm text-muted-foreground">{t("home.failedToLoadRefresh")}</p>
        ) : (
          <IconGridSkeleton />
        )}
      </section>

      {/* Cloud provider attributions */}
      {activeCollection === "aws" && (
        <p className="text-center text-[11px] text-muted-foreground/60">
          {t("home.attribution.aws")}
        </p>
      )}
      {activeCollection === "azure" && (
        <p className="text-center text-[11px] text-muted-foreground/60">
          {t("home.attribution.azure")}
        </p>
      )}
      {activeCollection === "gcp" && (
        <p className="text-center text-[11px] text-muted-foreground/60">
          {t("home.attribution.gcp")}
        </p>
      )}

      {/* Detail modal */}
      <IconDetail icon={selectedIcon} onClose={() => setSelectedIcon(null)} />
    </div>
  );
}
