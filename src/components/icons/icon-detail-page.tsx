"use client";

import { themeArt } from "@/lib/theme-art";
import { CarbonAd } from "@/components/ads/carbon-ad";
import { uiMarkForBrand } from "@/lib/brand-ui-links";
import { ShieldCheck, Users } from "@/components/own-icons";
import { getProvenance } from "@/lib/provenance";
import { UiGlyph } from "@/components/ui-glyph";
import { requiresUnmodifiedSvg } from "@/lib/license-terms.mjs";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { CSSProperties } from "react";
import { capture } from "@/lib/analytics";
import Link from "next/link";
import { useSearchParams, usePathname } from "next/navigation";
import {
  ArrowUpRight,
  Heart,
  Home,
} from "@/components/own-icons";
import { Badge } from "@/components/ui/badge";
import type { IconEntry } from "@/lib/icons";
import { useFavoritesStore } from "@/lib/stores/favorites-store";
import { cn } from "@/lib/utils";
import { categoryUrl } from "@/lib/categories";
import { BrandGlow } from "@/components/icons/detail/brand-glow";
import { brandGlowColor } from "@/lib/brand-glow-color";
import { IconInspectorModal } from "@/components/icons/detail/icon-inspector-modal";
import { JsDelivrButton } from "@/components/icons/detail/jsdelivr-button";
import { VariantPicker } from "@/components/icons/detail/variant-picker";
import { QuickCommands } from "@/components/icons/detail/quick-commands";
import { CodeBlock } from "@/components/icons/detail/code-block";
import { PngExport } from "@/components/icons/detail/png-export";
import { ContributionCta } from "@/components/icons/detail/contribution-cta";
import { QualityScoreCard } from "@/components/icons/detail/quality-score-card";
import { DownloadMenu } from "@/components/icons/detail/download-menu";
import { OpenInEditorMenu } from "@/components/icons/detail/open-in-editor-menu";
import { withUtm } from "@/lib/external-link";
import { edgeShadowClass, variantTone } from "@/lib/logo-surface";
import { IconLinksRow } from "@/components/icons/detail/icon-links-row";
import { FamilyStrip } from "@/components/icons/detail/family-strip";
import { useRecentsStore } from "@/lib/stores/recents-store";
import { useT } from "@/i18n/use-t";
import { IconFeedback } from "@/components/icons/detail/icon-feedback";
import iconTones from "@/data/icon-tones.json";
import type { IconTone } from "@/lib/icon-tone";

// The preview already invites interaction with hover:scale-105, so a click
// must do something: copy the SVG markup with a visible confirmation. Kept as
// a leaf so its transient state does not re-render the whole detail page.
/** A related logo: the file that reads on each theme, with an outline shadow when there is only one that does not. */
function RelatedArt({ icon }: { icon: IconEntry }) {
  const art = themeArt(icon);
  const swaps = art.light !== art.dark;
  return (
    <div
      className="icon-preview-bg relative flex h-12 w-12 items-center justify-center rounded-xl p-2.5 transition-transform group-hover:scale-105"
      data-tone={swaps ? "neutral" : ((iconTones as Record<string, IconTone>)[icon.slug] ?? "neutral")}
    >
      {swaps ? (
        <>
          <img src={art.light} alt={icon.title} className="h-full w-full object-contain dark:hidden" />
          <img src={art.dark} alt={icon.title} className="hidden h-full w-full object-contain dark:block" />
        </>
      ) : (
        <img src={art.light} alt={icon.title} className="h-full w-full object-contain" />
      )}
    </div>
  );
}

function PreviewCopyButton({
  src,
  title,
  svgContent,
  slug,
  activeVariant,
  themeSrcs,
  edgeClass,
}: {
  src: string;
  title: string;
  svgContent: string;
  slug: string;
  activeVariant: string;
  /** Artwork made for each theme; when set, the preview shows the one that matches the current theme. */
  themeSrcs?: { light: string; dark: string };
  /** Soft edge shadow for artwork that would blend into the tile. */
  edgeClass?: string;
}) {
  const { t } = useT();
  const [state, setState] = useState<"idle" | "copied" | "error">("idle");
  const recordCopy = useRecentsStore((s) => s.recordCopy);

  const handleCopy = useCallback(async () => {
    if (!svgContent) return;
    try {
      await navigator.clipboard.writeText(svgContent);
      recordCopy(slug, "svg");
      setState("copied");
      capture("icon_svg_copied", {
        slug,
        variant: activeVariant,
        source: "preview",
      });
    } catch {
      setState("error");
    }
    setTimeout(() => setState("idle"), 1600);
  }, [svgContent, slug, activeVariant, recordCopy]);

  const label =
    state === "copied"
      ? t("icon.preview.copied")
      : state === "error"
        ? t("icon.preview.failed")
        : t("icon.preview.copy");

  return (
    <button
      type="button"
      onClick={handleCopy}
      disabled={!svgContent}
      aria-label={
        state === "copied" ? t("icon.preview.ariaCopied") : t("icon.preview.ariaCopy", { title })
      }
      className="group/preview relative flex items-center justify-center rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-foreground/40"
    >
      {themeSrcs ? (
        <>
          <img src={themeSrcs.light} alt={title} className="h-40 w-40 object-contain drop-shadow-md transition-transform duration-300 group-hover/preview:scale-105 dark:hidden" />
          <img src={themeSrcs.dark} alt={title} className="hidden h-40 w-40 object-contain drop-shadow-md transition-transform duration-300 group-hover/preview:scale-105 dark:block" />
        </>
      ) : (
        <img
          src={src}
          alt={title}
          className={cn("h-40 w-40 object-contain transition-transform duration-300 group-hover/preview:scale-105", edgeClass || "drop-shadow-md")}
        />
      )}
      <span
        className={cn(
          "pointer-events-none absolute -bottom-2 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full px-2.5 py-1 text-[10px] font-medium shadow-md transition-opacity duration-200",
          state === "error"
            ? "bg-red-500 text-white"
            : "bg-foreground text-background",
          state === "idle"
            ? "opacity-0 group-hover/preview:opacity-100"
            : "opacity-100",
        )}
      >
        {label}
      </span>
    </button>
  );
}

export interface IconFamilyInfo {
  slug: string;
  title: string;
  /** Other family members, excluding the icon being viewed. */
  members: IconEntry[];
  /** Family size including the parent icon. */
  total: number;
}

interface IconDetailPageProps {
  icon: IconEntry;
  relatedIcons?: IconEntry[];
  /** Brand family (parent plus siblings), resolved server-side. */
  family?: IconFamilyInfo | null;
  versionCounterpartSlug?: string | null;
  versionCounterpartYear?: string | null;
  versionCounterpartIsNewer?: boolean;
  /** Supersedes/supersededBy lineage target, resolved server-side. */
  lineageIcon?: IconEntry | null;
  /** Brand <-> auth-badge counterpart, resolved server-side. */
  badgeCounterpart?: IconEntry | null;
  /** Extra content under the title and slug (the flag palette on flag pages). */
  headerExtra?: React.ReactNode;
}

// Hostname only so long paths never blow the layout; the full URL stays in title.
function FactLink({ href }: { href: string }) {
  const host = URL.canParse(href) ? new URL(href).hostname.replace(/^www\./i, "") : href;
  return (
    <a href={href} title={href} target="_blank" rel="noopener noreferrer" className="block truncate font-medium text-foreground underline underline-offset-2">
      {host}
    </a>
  );
}

export function IconDetailPage({
  icon,
  relatedIcons = [],
  family = null,
  versionCounterpartSlug,
  versionCounterpartYear,
  versionCounterpartIsNewer,
  lineageIcon = null,
  badgeCounterpart = null,
  headerExtra,
}: IconDetailPageProps) {
  const { t } = useT();
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const restricted = requiresUnmodifiedSvg(icon.license);
  const provenance = getProvenance(icon);
  const official = provenance.status === "official";

  // Read variant from URL param, fallback to "default"
  const variantParam = searchParams.get("variant");
  const initialVariant =
    variantParam && icon.variants[variantParam as keyof typeof icon.variants]
      ? variantParam
      : "default";
  const [activeVariant, setActiveVariant] = useState(initialVariant);
  const [svgContent, setSvgContent] = useState("");

  const toggleFavorite = useFavoritesStore((s) => s.toggleFavorite);
  const isFavorite = useFavoritesStore((s) => s.favorites.includes(icon.slug));
  const recordView = useRecentsStore((s) => s.recordView);

  // Update URL when variant changes (shareable link)
  const handleVariantSelect = useCallback(
    (variant: string) => {
      setActiveVariant(variant);
      capture("icon_variant_selected", {
        slug: icon.slug,
        variant,
        source: "detail_page",
      });
      // history.replaceState (used below) bypasses the Next router, so
      // useSearchParams does not refresh after the first update. Read the
      // current query from window.location.search so repeated variant clicks
      // preserve any other params (e.g. utm tags, future filters) rather than
      // folding them back to whatever useSearchParams captured on mount.
      const currentSearch =
        typeof window !== "undefined"
          ? window.location.search
          : `?${searchParams.toString()}`;
      const params = new URLSearchParams(currentSearch);
      if (variant === "default") {
        params.delete("variant");
      } else {
        params.set("variant", variant);
      }
      const qs = params.toString();
      const queryString = qs ? `?${qs}` : "";
      const newUrl = `${pathname}${queryString}`;
      // Avoid router.replace here: it re-runs App Router reconciliation and
      // triggers loading.tsx, causing a visible flash. Active variant is
      // already tracked in local state; the URL update is for shareability.
      if (typeof window !== "undefined") {
        window.history.replaceState(null, "", newUrl);
      }
    },
    [searchParams, pathname, icon.slug],
  );

  const variants = Object.entries(icon.variants).filter(
    ([, v]) => v !== undefined && v !== "",
  );

  // Track page view once
  const tracked = useRef(false);
  useEffect(() => {
    if (tracked.current) return;
    tracked.current = true;
    capture("icon_page_viewed", {
      slug: icon.slug,
      title: icon.title,
      collection: icon.collection,
      categories: icon.categories,
      variant_count: variants.length,
    });
    recordView(icon.slug);
  }, [
    icon.slug,
    icon.title,
    icon.collection,
    icon.categories,
    variants.length,
    recordView,
  ]);

  const currentPath =
    icon.variants[activeVariant as keyof typeof icon.variants] ||
    icon.variants.default;

  useEffect(() => {
    if (!currentPath) return;
    let cancelled = false;
    // Clear immediately so consumers (copy button, code panels) never treat
    // the previous variant's markup as belonging to the new currentPath
    // while this fetch is in flight.
    setSvgContent("");
    fetch(currentPath)
      .then((r) => r.text())
      .then((text) => {
        if (!cancelled) setSvgContent(text);
      })
      .catch(() => {
        if (!cancelled) setSvgContent("");
      });
    return () => { cancelled = true; };
  }, [currentPath]);

  const primaryCategory = icon.categories[0] ?? null;
  // Near-black and near-white marks get a plate so they stay visible. The tile shows the default artwork, so the
  // tone applies whenever that variant is selected; the Light and Dark variants are made for their own surface.
  // Icons that ship their own light and dark artwork show the one made for the current theme, so they need no plate.
  // The wordmark swaps the same way through its own light and dark files.
  const isWordmark = activeVariant === "wordmark";
  const lightArt = isWordmark ? icon.variants.wordmarkLight : themeArt(icon).light;
  const darkArt = isWordmark ? icon.variants.wordmarkDark : themeArt(icon).dark;
  const themeSwap = (activeVariant === "default" || isWordmark) && Boolean(lightArt) && Boolean(darkArt) && lightArt !== darkArt;
  // Tiles that show the raw file (variant strip, PNG export) need the plate even when the big preview swaps.
  const artTone: IconTone = variantTone(activeVariant, (iconTones as Record<string, IconTone>)[icon.slug] ?? "neutral");
  const previewEdge = themeSwap ? "" : edgeShadowClass(artTone);
  const previewTint = useMemo(() => brandGlowColor(icon.hex), [icon.hex]);

  // Name the category only when every icon shown is in it; otherwise the heading stays generic.
  const relatedCard = (limit: number, className: string, columns: string) => {
    const shown = relatedIcons.slice(0, limit);
    if (shown.length === 0) return null;
    const category =
      primaryCategory && shown.every((rel) => rel.categories.includes(primaryCategory))
        ? primaryCategory
        : null;
    const viewAllHref = category ? categoryUrl(category) : family ? `/family/${family.slug}` : null;
    return (
      <div className={className}>
        <div className="mb-3 flex items-center justify-between">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            {category ? t("icon.detail.relatedIn", { category }) : t("icon.detail.relatedIcons")}
          </p>
          {viewAllHref && (
            <Link
              href={viewAllHref}
              className="flex items-center gap-1 text-[11px] font-medium text-muted-foreground transition-colors hover:text-foreground"
            >
              {t("icon.detail.viewAll")}
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          )}
        </div>
        <div className={cn("grid gap-2", columns)}>
          {shown.map((rel) => (
            <Link
              key={rel.slug}
              href={`/icon/${rel.slug}`}
              prefetch={false}
              className="group flex min-w-0 flex-col items-center gap-1.5 rounded-xl px-1 py-2 transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <RelatedArt icon={rel} />
              <span className="line-clamp-2 w-full text-center text-[10px] font-medium leading-tight [overflow-wrap:anywhere] text-muted-foreground transition-colors group-hover:text-foreground">
                {rel.title}
              </span>
            </Link>
          ))}
        </div>
      </div>
    );
  };

  return (
    <div className="relative mx-auto max-w-5xl px-4 py-8 sm:px-6 2xl:max-w-[88rem] 2xl:pe-16">
      <BrandGlow hex={icon.hex} />
      {/* Breadcrumb */}
      <nav
        aria-label={t("icon.detail.breadcrumb")}
        className="mb-6 flex min-w-0 items-center gap-2 text-sm text-muted-foreground"
      >
        <Link
          href="/"
          aria-label={t("icon.detail.home")}
          className="flex items-center gap-1 transition-colors hover:text-foreground"
        >
          <Home className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">{t("icon.detail.home")}</span>
        </Link>
        {primaryCategory && (
          <>
            <span className="text-border">/</span>
            <Link
              href={categoryUrl(primaryCategory)}
              className="font-medium transition-colors hover:text-foreground"
            >
              {primaryCategory}
            </Link>
          </>
        )}
        <span className="text-border">/</span>
        <span className="min-w-0 truncate font-semibold text-foreground">
          {icon.title}
        </span>
      </nav>

      {/* Main two-column layout */}
      <div className="grid grid-cols-1 gap-8 md:grid-cols-[240px_minmax(0,1fr)] lg:grid-cols-[280px_minmax(0,1fr)] 2xl:grid-cols-[272px_minmax(0,1fr)_15rem] 2xl:gap-6">
        {/* Left column: large preview - sticky on desktop */}
        <div className="flex min-w-0 flex-col gap-4 md:sticky md:top-20 md:h-fit 2xl:contents">
        <div className="contents 2xl:sticky 2xl:top-[calc(5rem+var(--banner-h,0px))] 2xl:row-start-1 2xl:flex 2xl:max-h-[calc(100dvh-6rem-var(--banner-h,0px))] 2xl:min-w-0 2xl:flex-col 2xl:gap-3 2xl:overflow-y-auto 2xl:[scrollbar-width:thin] 2xl:*:shrink-0 2xl:self-start 2xl:col-start-1">
          {/* Preview card. `--icon-tint` is a deliberate, narrow exception to
              the Tailwind-only rule: it carries a per-icon color derived at
              runtime from each icon's own hex, one of thousands of distinct
              values, so it cannot be expressed as a static utility class. */}
          <div
            className={cn(
              "icon-preview-bg relative isolate mx-auto flex w-full max-w-[17rem] items-center justify-center rounded-2xl p-12 shadow-sm md:max-w-none md:p-10 lg:p-16 transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg",
              previewTint && "icon-preview-bg--tinted"
            )}
            style={
              previewTint
                ? ({ "--icon-tint": previewTint } as CSSProperties)
                : undefined
            }
          >
            <PreviewCopyButton
              src={currentPath}
              title={icon.title}
              svgContent={svgContent}
              slug={icon.slug}
              activeVariant={activeVariant}
              edgeClass={previewEdge}
              themeSrcs={themeSwap && lightArt && darkArt ? { light: lightArt, dark: darkArt } : undefined}
            />
            {icon.hex && icon.hex !== "000000" && (
              <div className="absolute top-3 end-3 flex items-center gap-1.5 rounded-full border border-border/40 bg-background/70 px-2.5 py-1 backdrop-blur-sm">
                <div
                  className="h-3 w-3 rounded-full ring-1 ring-border/30"
                  style={{ backgroundColor: `#${icon.hex}` }}
                />
                <span className="font-mono text-[10px] text-muted-foreground">
                  #{icon.hex}
                </span>
              </div>
            )}
            <button
              type="button"
              onClick={() => toggleFavorite(icon.slug)}
              className={cn(
                "absolute top-3 start-3 flex h-8 w-8 items-center justify-center rounded-full border border-border/40 bg-background/70 backdrop-blur-sm transition-colors",
                isFavorite
                  ? "text-red-500"
                  : "text-muted-foreground hover:text-red-500",
              )}
              aria-label={
                isFavorite ? t("icon.detail.removeFavorite") : t("icon.detail.addFavorite")
              }
            >
              <Heart className={cn("h-4 w-4", isFavorite && "fill-current")} />
            </button>

            <IconInspectorModal title={icon.title} src={currentPath} />
          </div>

          <QualityScoreCard icon={icon} />

          <div className="order-2 flex flex-col gap-4 empty:hidden">
          {/* Details: license, variant count and categories in one card */}
          <div className="space-y-2.5 rounded-xl border border-border/60 bg-card p-3 shadow-sm">
            {icon.license && (
              <div className="flex items-start justify-between gap-3">
                <span className="shrink-0 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">{t("icon.detail.license")}</span>
                <span className="min-w-0 text-end text-xs text-muted-foreground [overflow-wrap:anywhere]">{icon.license}</span>
              </div>
            )}
            {variants.length > 1 && (
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">{t("icon.detail.variants")}</span>
                <span className="text-xs text-muted-foreground">{variants.length}</span>
              </div>
            )}
            {icon.categories.length > 0 && (
              <div className="border-t border-border/40 pt-2.5">
                <p className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">{t("icon.detail.categories")}</p>
                <div className="flex flex-wrap gap-1.5">
                  {icon.categories.map((cat) => (
                    <Link key={cat} href={categoryUrl(cat)}>
                      <Badge variant="secondary" className="cursor-pointer text-[10px] transition-colors hover:bg-accent hover:text-accent-foreground">
                        {cat}
                      </Badge>
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Aliases */}
          {icon.aliases.length > 0 && (
            <div className="rounded-xl border border-border/60 bg-card p-3 shadow-sm">
              <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                {t("icon.detail.alsoKnownAs")}
              </p>
              <p className="text-xs text-muted-foreground">
                {icon.aliases.join(", ")}
              </p>
            </div>
          )}

          {lineageIcon && (() => {
            const isOlder = Boolean(icon.supersededBy);
            return (
              <Link
                href={`/icon/${lineageIcon.slug}`}
                className="group/lineage flex items-center gap-3 rounded-xl border border-orange-500/30 bg-gradient-to-r from-orange-500/[0.06] to-amber-500/[0.04] p-3 shadow-sm transition-all hover:-translate-y-0.5 hover:border-orange-500/50 hover:shadow-md"
              >
                <span className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-background ring-1 ring-inset ring-border/40")}>
                  <img
                    src={lineageIcon.variants.default}
                    alt=""
                    className={cn("h-6 w-6 object-contain", edgeShadowClass(variantTone("default", (iconTones as Record<string, IconTone>)[lineageIcon.slug] ?? "neutral")))}
                    loading="lazy"
                  />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[10px] font-semibold uppercase tracking-wider text-orange-600 dark:text-orange-400">
                    {isOlder ? t("icon.detail.currentVersion") : t("icon.detail.previousVersion")}
                  </span>
                  <span className="block truncate text-sm font-medium text-foreground">
                    {lineageIcon.title}
                  </span>
                </span>
                <ArrowUpRight className="h-4 w-4 shrink-0 text-orange-600 transition-transform group-hover/lineage:translate-x-0.5 group-hover/lineage:-translate-y-0.5 dark:text-orange-400" />
              </Link>
            );
          })()}

          {badgeCounterpart && (() => {
            const isBadge = icon.collection === "auth-badges";
            return (
              <Link
                href={`/icon/${badgeCounterpart.slug}`}
                className="group/badge-link flex items-center gap-3 rounded-xl border border-emerald-500/30 bg-gradient-to-r from-emerald-500/[0.06] to-teal-500/[0.04] p-3 shadow-sm transition-all hover:-translate-y-0.5 hover:border-emerald-500/50 hover:shadow-md"
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-background ring-1 ring-inset ring-border/40">
                  <img
                    src={badgeCounterpart.variants.default}
                    alt=""
                    className="h-6 w-6 object-contain"
                    loading="lazy"
                  />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[10px] font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                    {isBadge ? t("icon.detail.brandLogo") : t("icon.detail.alsoAvailableAs")}
                  </span>
                  <span className="block truncate text-sm font-medium text-foreground">
                    {isBadge ? badgeCounterpart.title : t("icon.detail.authBadge")}
                  </span>
                </span>
                <ArrowUpRight className="h-4 w-4 shrink-0 text-emerald-600 transition-transform group-hover/badge-link:translate-x-0.5 group-hover/badge-link:-translate-y-0.5 dark:text-emerald-400" />
              </Link>
            );
          })()}

          {uiMarkForBrand(icon.slug) && (
            <Link
              href={`/ui/${uiMarkForBrand(icon.slug)}`}
              className="group/ui-mark flex items-center gap-3 rounded-xl border border-orange-500/30 bg-gradient-to-r from-orange-500/[0.06] to-transparent p-3 shadow-sm transition-all hover:border-orange-500/50"
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-background ring-1 ring-inset ring-border/40">
                <UiGlyph name={uiMarkForBrand(icon.slug) ?? ""} className="size-6" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[10px] font-semibold uppercase tracking-wider text-orange-600 dark:text-orange-400">{t("icon.detail.alsoUiIcon")}</span>
                <span className="block truncate text-sm font-medium text-foreground">{t("icon.detail.glassMark")}</span>
              </span>
              <ArrowUpRight className="h-4 w-4 shrink-0 text-orange-600 dark:text-orange-400" />
            </Link>
          )}
          </div>

          {/* Website + Guidelines links */}
          <div className="order-3 space-y-1.5">
            {icon.url &&
              (() => {
                const hostname = new URL(icon.url).hostname.replace(
                  "www.",
                  "",
                );
                return (
                  <a
                    href={withUtm(icon.url, "icon_detail")}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2 rounded-lg border border-border bg-card px-3 py-2 text-xs text-muted-foreground shadow-sm transition-colors hover:bg-accent hover:text-accent-foreground"
                  >
                    <img
                      src={`https://www.google.com/s2/favicons?domain=${hostname}&sz=32`}
                      alt=""
                      className="h-3.5 w-3.5 rounded-sm"
                    />
                    <span className="flex-1 truncate">{hostname}</span>
                    <ArrowUpRight className="h-3.5 w-3.5 opacity-50" />
                  </a>
                );
              })()}
            {icon.guidelines && (
              <a
                href={withUtm(icon.guidelines, "icon_detail")}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 rounded-lg border border-violet-500/25 bg-violet-500/[0.06] px-3 py-2 text-xs text-violet-600 shadow-sm transition-colors hover:bg-violet-500/[0.12] dark:text-violet-400"
              >
                <UiGlyph name="book-open-text" look="fill" className="h-3.5 w-3.5 opacity-80" />
                <span className="flex-1 truncate">{t("icon.detail.brandGuidelines")}</span>
                <ArrowUpRight className="h-3.5 w-3.5 opacity-50" />
              </a>
            )}
            <IconLinksRow links={icon.links} source="icon_detail" />
          </div>
        </div>

          {/* From 2xl: sticky column with the ad and related icons. Below that, `contents` and order-* fold it into the left column. */}
          <div className="contents 2xl:sticky 2xl:top-[calc(5rem+var(--banner-h,0px))] 2xl:row-start-1 2xl:flex 2xl:min-w-0 2xl:flex-col 2xl:gap-4 2xl:self-start 2xl:col-start-3">
            <div className="order-1 empty:hidden">
              <CarbonAd key={icon.slug} />
            </div>

            {relatedCard(6, "order-4 hidden 2xl:block", "grid-cols-3")}

            {/* Contribution CTA in sidebar - combines the variant/asset ask
                with the guidelines-link ask into one box when both are missing,
                instead of two separate dashed boxes. */}
            <div className="order-3 2xl:hidden">
              <ContributionCta
                slug={icon.slug}
                title={icon.title}
                hasMultipleVariants={variants.length > 1}
                guidelinesMissing={!icon.guidelines}
              />
            </div>
          </div>
        </div>

        {/* Right column: info + actions */}
        <div className="flex min-w-0 flex-col gap-5 2xl:col-start-2 2xl:row-start-1">
          {/* Title + slug + download + jsDelivr */}
          <div className="flex flex-col items-start gap-3 sm:flex-row sm:justify-between sm:gap-4">
            <div className="min-w-0">
              <h1 className="text-2xl font-bold tracking-tight">
                {icon.title}
              </h1>
              <p className="mt-0.5 font-mono text-xs text-muted-foreground">
                {icon.slug}
              </p>
              {headerExtra}
              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                {versionCounterpartSlug && versionCounterpartYear && (
                  <Link
                    href={`/icon/${versionCounterpartSlug}`}
                    prefetch={false}
                    className="inline-flex items-center gap-1.5 rounded-full border border-border/40 bg-card/60 px-2.5 py-1 text-[11px] font-medium text-muted-foreground transition-colors hover:border-border hover:bg-card hover:text-foreground"
                  >
                    {versionCounterpartIsNewer ? (
                      <>
                        <span className="rounded-full bg-gradient-to-r from-fuchsia-500/90 via-orange-500/90 to-amber-400/90 px-1.5 py-0.5 font-mono text-[9px] font-semibold uppercase leading-none tracking-wider text-white">
                          {versionCounterpartYear}
                        </span>
                        <span>{t("icon.detail.refresh", { year: versionCounterpartYear })}</span>
                        <ArrowUpRight className="h-3.5 w-3.5 opacity-50" />
                      </>
                    ) : (
                      <>
                        <ArrowUpRight className="h-3.5 w-3.5 rotate-180 opacity-50" />
                        <span>{t("icon.detail.compareOriginal")}</span>
                      </>
                    )}
                  </Link>
                )}
                {family && (
                  <Link
                    href={`/family/${family.slug}`}
                    prefetch={false}
                    className="inline-flex items-center gap-1.5 rounded-full border border-border/40 bg-card/60 px-2.5 py-1 text-[11px] font-medium text-muted-foreground transition-colors hover:border-border hover:bg-card hover:text-foreground"
                  >
                    <img
                      src={`/icons/${family.slug}/default.svg`}
                      alt=""
                      className="h-3.5 w-3.5 object-contain"
                    />
                    <span>
                      {icon.slug === family.slug
                        ? t("icon.detail.familyOf", { title: family.title })
                        : t("icon.detail.partOf", { title: family.title })}
                    </span>
                    <ArrowUpRight className="h-3.5 w-3.5 opacity-50" />
                  </Link>
                )}
                {icon.categories.includes("Google 2026") && (
                  <Link
                    href="/category/google-2026"
                    prefetch={false}
                    className="inline-flex items-center gap-1.5 rounded-full border border-border/40 bg-card/60 px-2.5 py-1 text-[11px] font-medium text-muted-foreground transition-colors hover:border-border hover:bg-card hover:text-foreground"
                  >
                    <span
                      className="h-1.5 w-1.5 rounded-full bg-gradient-to-r from-[#4285f4] via-[#34a853] to-[#ea4335]"
                      aria-hidden
                    />
                    <span>{t("icon.detail.partOfGoogle")}</span>
                    <ArrowUpRight className="h-3.5 w-3.5 opacity-50" />
                  </Link>
                )}
              </div>
            </div>
            <div className="flex max-w-full flex-wrap items-center gap-2 sm:shrink-0 sm:justify-end">
              <JsDelivrButton slug={icon.slug} activeVariant={activeVariant} variants={icon.variants} />
              <OpenInEditorMenu
                svg={svgContent}
                title={icon.title}
                slug={icon.slug}
                srcUrl={`https://thesvg.org${currentPath}`}
              />
              <DownloadMenu
                svgContent={svgContent}
                currentPath={currentPath}
                slug={icon.slug}
                title={icon.title}
                activeVariant={activeVariant}
              />
            </div>
          </div>

          {/* Single-variant icons have no picker, so the family strip takes
              that slot instead of leaving a gap above the code block. */}
          {family && variants.length <= 1 && (
            <FamilyStrip
              familySlug={family.slug}
              familyTitle={family.title}
              members={family.members}
              total={family.total}
              prominent
            />
          )}

          {/* Variant switcher with thumbnails */}
          <VariantPicker
            variants={variants as [string, string | undefined][]}
            activeVariant={activeVariant}
            onSelect={handleVariantSelect}
            slug={icon.slug}
            tone={(iconTones as Record<string, IconTone>)[icon.slug] ?? "neutral"}
          />

          {/* Quick Commands - CLI + CDN (variant-aware) */}
          <QuickCommands slug={icon.slug} activeVariant={activeVariant} variants={icon.variants} />

          {/* Unified code block: Usage (React/Vue/HTML/Next.js/CSS) + Copy (SVG/JSX/CDN/URI) */}
          <CodeBlock
            svgContent={svgContent}
            slug={icon.slug}
            title={icon.title}
            activeVariant={activeVariant}
            variants={icon.variants}
          />

          {/* Export PNG with visual cards */}
          <PngExport
            currentPath={currentPath}
            svgContent={svgContent}
            slug={icon.slug}
            activeVariant={activeVariant}
            tone={artTone}
          />

          {family && variants.length > 1 && (
            <FamilyStrip
              familySlug={family.slug}
              familyTitle={family.title}
              members={family.members}
              total={family.total}
            />
          )}

          <IconFeedback slug={icon.slug} title={icon.title} />

          {relatedCard(12, "2xl:hidden", "grid-cols-4 sm:grid-cols-5 md:grid-cols-6")}

          <div className="hidden 2xl:block">
            <ContributionCta
              slug={icon.slug}
              title={icon.title}
              hasMultipleVariants={variants.length > 1}
              guidelinesMissing={!icon.guidelines}
            />
          </div>
        </div>
      </div>

      {/* About and provenance in one card: crawlable text, facts, then the trademark note */}
      <section className="mt-10 rounded-2xl border border-border/40 bg-card/30 dark:border-white/[0.06] dark:bg-white/[0.02]">
        <div className="flex flex-col gap-5 p-5 sm:p-6">
          <div>
            <div className="mb-2 flex flex-wrap items-center gap-x-3 gap-y-2">
              <h2 className="text-sm font-semibold text-foreground">{t("icon.about.heading", { title: icon.title })}</h2>
              {provenance.status && (
                <span
                  className={cn(
                    "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium",
                    official
                      ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                      : "border-border text-muted-foreground",
                  )}
                >
                  {official ? <ShieldCheck className="h-3 w-3" aria-hidden="true" /> : <Users className="h-3 w-3" aria-hidden="true" />}
                  {official ? "Official brand asset" : "Community contributed"}
                </span>
              )}
            </div>
            <div className="space-y-2 text-sm leading-relaxed text-muted-foreground">
              <p>
                {t("icon.about.free", { title: icon.title })}
                {variants.length > 1
                  ? ` ${t("icon.about.variantsLine", { count: variants.length, names: variants.map(([name]) => (name === "default" ? t("icon.about.colorName") : t(`icon.variant.${name}`, { defaultValue: name }))).join(", ") })}`
                  : ""}
                {icon.categories.length > 0 ? ` ${t("icon.about.filed", { categories: icon.categories.join(", ") })}` : ""}
              </p>
              <p>
                {t("icon.about.use")}{" "}
                <code className="rounded bg-muted px-1 py-0.5 font-mono text-xs">@thesvg/react</code>{" "}
                <code className="rounded bg-muted px-1 py-0.5 font-mono text-xs">npx @thesvg/cli add {icon.slug}</code>
              </p>
              {icon.collection !== "brands" && (
                <p>
                  {t("icon.about.collection", {
                    name:
                      icon.collection === "aws"
                        ? "AWS Architecture"
                        : icon.collection === "azure"
                          ? "Microsoft Azure"
                          : icon.collection === "gcp"
                            ? "Google Cloud Platform"
                            : icon.collection,
                  })}
                  {icon.collectionMeta?.type === "service" ? ` ${t("icon.about.serviceNote")}` : ""}
                </p>
              )}
            </div>
          </div>
          <dl className="grid grid-cols-2 gap-x-6 gap-y-4 rounded-xl border border-border/40 bg-background/40 p-4 text-xs dark:border-white/[0.06] sm:grid-cols-4">
          <div className="min-w-0 space-y-1">
            <dt className="text-muted-foreground">{t("icon.detail.license")}</dt>
            <dd className="font-medium text-foreground">{icon.license}</dd>
          </div>
          <div className="min-w-0 space-y-1">
            <dt className="text-muted-foreground">{t("icon.detail.variants")}</dt>
            <dd className="font-medium text-foreground">{variants.length}</dd>
          </div>
          {icon.hex && icon.hex !== "000" ? (
            <div className="min-w-0 space-y-1">
              <dt className="text-muted-foreground">{t("icon.about.brandColor")}</dt>
              <dd className="flex items-center gap-1.5 font-mono font-medium text-foreground">
                <span className="size-3 rounded-full ring-1 ring-border/40" style={{ backgroundColor: `#${icon.hex}` }} />
                #{icon.hex}
              </dd>
            </div>
          ) : null}
          {provenance.sourceUrl && (
            <div className="min-w-0 space-y-1">
              <dt className="text-muted-foreground">Source</dt>
              <dd className="min-w-0"><FactLink href={provenance.sourceUrl} /></dd>
            </div>
          )}
          {provenance.guidelinesUrl && (
            <div className="min-w-0 space-y-1">
              <dt className="text-muted-foreground">Brand guidelines</dt>
              <dd className="min-w-0"><FactLink href={provenance.guidelinesUrl} /></dd>
            </div>
          )}
          {provenance.dateAdded && (
            <div className="min-w-0 space-y-1">
              <dt className="text-muted-foreground">Date added</dt>
              <dd className="font-medium text-foreground">{provenance.dateAdded}</dd>
            </div>
          )}
          <div className="min-w-0 space-y-1">
            <dt className="text-muted-foreground">{t("icon.about.useLabel")}</dt>
            <dd className="text-foreground">
              {restricted ? t("icon.about.useRestricted") : icon.license === "Trademark" ? t("icon.about.useTrademark") : t("icon.about.usePersonal")}
            </dd>
          </div>
          </dl>
        </div>
        <p className="border-t border-border/40 px-5 py-3 text-xs leading-relaxed text-muted-foreground dark:border-white/[0.06] sm:px-6">
          {icon.collection === "flags"
            ? t("icon.about.flagNote", { title: icon.title })
            : `${t("icon.about.trademark", { title: icon.title })}${icon.license === "Trademark" || restricted ? ` ${t("icon.about.noModify")}` : ""}${restricted ? ` ${t("icon.about.restricted", { license: icon.license })}` : ""}`}{" "}
          {provenance.status && (
            <>
              {official
                ? "Official means the brand publishes guidelines. It does not prove this exact file came from them."
                : "Community contributed means we have no brand guidelines on file for this logo."}{" "}
              <Link href="/brand#verify" className="text-foreground underline underline-offset-2">
                Check you are on thesvg.org
              </Link>
            </>
          )}
        </p>
      </section>
    </div>
  );
}
