"use client";

import { memo, useCallback, useRef, useState, type CSSProperties } from "react";
import { Check, Copy, Download, Eye, Heart } from "@/components/own-icons";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { capture } from "@/lib/analytics";
import type { IconEntry } from "@/lib/icons";
import { useFavoritesStore } from "@/lib/stores/favorites-store";
import { useSettingsStore } from "@/lib/stores/settings-store";
import type { IconTone } from "@/lib/icon-tone";
import iconTones from "@/data/icon-tones.json";
import { useRecentsStore } from "@/lib/stores/recents-store";
import { formatSvg } from "@/lib/copy-formats";
import { FORMAT_LABELS } from "./shared/icon-constants";
import { cn } from "@/lib/utils";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { NewBadge } from "@/components/icons/new-badge";
import { Busy } from "@/components/skeletons";
import { useT } from "@/i18n/use-t";

interface IconCardProps {
  icon: IconEntry;
  onSelect: (icon: IconEntry) => void;
  compact?: boolean;
  /** Index within the current batch, used for a capped stagger on first
   * appearance. Only the first ~16 cards actually stagger visibly - beyond
   * that every later-loaded batch (infinite scroll) fades in together at a
   * flat delay rather than accumulating an ever-growing offset. */
  entranceDelay?: number;
}

export const IconCard = memo(function IconCard({
  icon,
  onSelect,
  compact = false,
  entranceDelay,
}: IconCardProps) {
  const { t } = useT();
  const [copied, setCopied] = useState(false);
  const [isCopying, setIsCopying] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const router = useRouter();
  // Track the slug we last prefetched, not a boolean, so virtualised/windowed
  // parents that reuse IconCard instances with different icons still prefetch
  // when the prop changes.
  const prefetchedSlug = useRef<string | null>(null);
  const toggleFavorite = useFavoritesStore((s) => s.toggleFavorite);
  const isFavorite = useFavoritesStore((s) => s.favorites.includes(icon.slug));
  const defaultCopyFormat = useSettingsStore((s) => s.defaultCopyFormat);
  const recordCopy = useRecentsStore((s) => s.recordCopy);

  const handleHoverPrefetch = useCallback(() => {
    if (prefetchedSlug.current === icon.slug) return;
    prefetchedSlug.current = icon.slug;
    router.prefetch(`/icon/${icon.slug}`);
  }, [router, icon.slug]);

  const handleCopy = useCallback(
    async () => {
      if (isCopying) return;
      setIsCopying(true);
      try {
        const res = await fetch(icon.variants.default);
        const svg = await res.text();
        const formatted = formatSvg(svg, defaultCopyFormat, icon.slug, "default", icon.variants);
        await navigator.clipboard.writeText(formatted);
        setCopied(true);
        setTimeout(() => setCopied(false), 1500);
      } catch {
        await navigator.clipboard.writeText(
          `https://thesvg.org${icon.variants.default}`
        );
        setCopied(true);
        setTimeout(() => setCopied(false), 1500);
      } finally {
        setIsCopying(false);
      }
      recordCopy(icon.slug, defaultCopyFormat);
      capture("icon_copied", {
        icon_slug: icon.slug,
        icon_title: icon.title,
        format: defaultCopyFormat,
        source: "card",
        categories: icon.categories,
      });
    },
    [icon.variants.default, icon.slug, icon.title, icon.categories, defaultCopyFormat, recordCopy, isCopying]
  );

  const handleDownload = useCallback(
    async () => {
      if (isDownloading) return;
      setIsDownloading(true);
      try {
        const res = await fetch(icon.variants.default);
        const blob = await res.blob();
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `${icon.slug}.svg`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
      } catch {
        window.open(icon.variants.default, "_blank", "noopener,noreferrer");
      } finally {
        setIsDownloading(false);
      }
      capture("icon_downloaded", {
        icon_slug: icon.slug,
        icon_title: icon.title,
        variant: "default",
        file_type: "svg",
        source: "card",
        categories: icon.categories,
      });
    },
    [icon.variants.default, icon.slug, icon.title, icon.categories, isDownloading]
  );

  const handleFavorite = useCallback(
    () => {
      toggleFavorite(icon.slug);
    },
    [icon.slug, toggleFavorite]
  );

  const handlePreview = useCallback(
    () => {
      onSelect(icon);
    },
    [icon, onSelect]
  );

  const primaryCategory = icon.categories[0];
  const formatLabel = FORMAT_LABELS.get(defaultCopyFormat) || defaultCopyFormat.toUpperCase();

  // Theme-aware variant: `light` is for light backgrounds, `dark` for dark backgrounds
  const lightSrc = icon.variants.light || icon.variants.default;
  const darkSrc = icon.variants.dark || icon.variants.default;
  const needsThemeSwap = lightSrc !== darkSrc;
  // Preview tile: user preference, or in "auto" a tone picked from the brand
  // colour so near-black and near-white marks stay visible. Icons that ship
  // their own light and dark variants already handle contrast.
  const previewBackground = useSettingsStore((s) => s.previewBackground);
  const tileTone: IconTone =
    previewBackground === "auto" && !needsThemeSwap
      ? ((iconTones as Record<string, IconTone>)[icon.slug] ?? "neutral")
      : "neutral";
  // A forced Light or Dark tile must show the variant made for that surface,
  // not the one for the current site theme. Auto and Checkerboard follow the theme.
  const forcedVariantSrc =
    needsThemeSwap && previewBackground === "light" ? lightSrc : needsThemeSwap && previewBackground === "dark" ? darkSrc : null;

  const entranceStyle: CSSProperties | undefined =
    entranceDelay != null
      ? { animationDelay: `${Math.min(entranceDelay, 16) * 20}ms`, animationFillMode: "backwards" }
      : undefined;

  /* ── Compact: icon-only grid ── */
  if (compact) {
    return (
      <article
        className={cn(
          "group relative flex w-full min-w-0 flex-col items-center gap-1.5 overflow-hidden rounded-xl border border-border/40 bg-card/80 p-3 shadow-sm shadow-black/[0.02] transition-all duration-200 hover:-translate-y-0.5 hover:border-border hover:bg-card hover:shadow-lg hover:shadow-black/[0.06] dark:shadow-black/10 dark:hover:shadow-black/25",
          entranceDelay != null && "animate-in fade-in slide-in-from-bottom-1 duration-300"
        )}
        onMouseEnter={handleHoverPrefetch}
        onTouchStart={handleHoverPrefetch}
        onFocus={handleHoverPrefetch}
        style={{ contentVisibility: "auto", containIntrinsicSize: "0 120px", ...entranceStyle }}
      >
        <button
          type="button"
          onClick={handleFavorite}
          aria-label={isFavorite ? t("icon.card.favRemove", { title: icon.title }) : t("icon.card.favAdd", { title: icon.title })}
          aria-pressed={isFavorite}
          className={cn(
            "absolute top-1.5 right-1.5 z-10 flex h-5 w-5 items-center justify-center rounded-full transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
            isFavorite
              ? "text-red-500 opacity-100"
              : "text-muted-foreground opacity-0 hover:text-red-500 group-hover:opacity-100 group-focus-within:opacity-100"
          )}
        >
          <Heart className={cn("h-2.5 w-2.5", isFavorite && "fill-current")} />
        </button>
        <Link
          href={`/icon/${icon.slug}`}
          prefetch={false}
          onMouseEnter={handleHoverPrefetch}
          onTouchStart={handleHoverPrefetch}
          className="flex w-full flex-col items-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 rounded-lg"
          aria-label={icon.title}
        >
          <div
            className="icon-preview-bg relative flex h-10 w-10 items-center justify-center rounded-lg p-1.5"
            data-preview={previewBackground}
            data-tone={tileTone}
          >
            {needsThemeSwap && !forcedVariantSrc ? (
              <>
                <img src={lightSrc} alt="" className="h-full w-full object-contain dark:hidden" loading="lazy" decoding="async" />
                <img src={darkSrc} alt="" className="hidden h-full w-full object-contain dark:block" loading="lazy" decoding="async" />
              </>
            ) : (
              <img src={forcedVariantSrc ?? icon.variants.default} alt="" className="h-full w-full object-contain" loading="lazy" decoding="async" />
            )}
            <NewBadge slug={icon.slug} className="absolute -top-1 -right-1 scale-90" />
          </div>
          <span className="w-full truncate text-center text-[10px] font-medium text-foreground">{icon.title}</span>
        </Link>
      </article>
    );
  }

  /* ── Default: modern spacious card ── */
  return (
    <article
      className={cn(
        "group relative flex h-full min-w-0 flex-col items-center rounded-2xl border border-border/50 bg-card/80 shadow-sm shadow-black/[0.02] transition-all duration-200 hover:-translate-y-1 hover:border-orange-500/30 hover:bg-card hover:shadow-xl hover:shadow-orange-500/[0.07] dark:border-white/[0.08] dark:shadow-black/10 dark:hover:border-orange-500/35 dark:hover:shadow-black/30",
        entranceDelay != null && "animate-in fade-in slide-in-from-bottom-1 duration-300"
      )}
      onMouseEnter={handleHoverPrefetch}
      onTouchStart={handleHoverPrefetch}
      onFocus={handleHoverPrefetch}
      style={{ contentVisibility: "auto", containIntrinsicSize: "0 180px", ...entranceStyle }}
    >
      {/* Favorite toggle */}
      <button
        type="button"
        onClick={handleFavorite}
        aria-label={isFavorite ? t("icon.card.favRemove", { title: icon.title }) : t("icon.card.favAdd", { title: icon.title })}
        aria-pressed={isFavorite}
        className={cn(
          "absolute top-2.5 right-2.5 z-10 flex h-7 w-7 items-center justify-center rounded-full transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
          isFavorite
            ? "text-red-500 opacity-100"
            : "text-muted-foreground opacity-0 hover:text-red-500 group-hover:opacity-100 group-focus-within:opacity-100"
        )}
      >
        <Heart className={cn("h-3.5 w-3.5", isFavorite && "fill-current")} />
      </button>

      {/* Copy toast - announced to screen readers via role="status" */}
      <div
        role="status"
        aria-live="polite"
        aria-atomic="true"
        className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center"
      >
        {copied && (
          <span className="animate-fade-in-up rounded-lg bg-foreground/90 px-3 py-1.5 text-xs font-medium text-background shadow-lg backdrop-blur-sm">
            {t("icon.card.copiedToast", { format: formatLabel })}
          </span>
        )}
      </div>

      {/* Icon preview area - clicking navigates to detail */}
      <Link
        href={`/icon/${icon.slug}`}
        prefetch={false}
        onMouseEnter={handleHoverPrefetch}
        onTouchStart={handleHoverPrefetch}
        className="flex w-full flex-1 flex-col items-center rounded-t-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
        aria-label={t("icon.card.view", { title: icon.title })}
      >
        <div
          className="icon-preview-bg relative mx-1.5 mt-1.5 flex w-[calc(100%-0.75rem)] flex-1 items-center justify-center rounded-xl px-4 py-7 ring-1 ring-black/[0.05] ring-inset sm:px-5 sm:py-8 dark:ring-white/[0.06]"
          data-preview={previewBackground}
          data-tone={tileTone}
        >
          <NewBadge slug={icon.slug} className="absolute top-2 left-2.5" />
          {needsThemeSwap && !forcedVariantSrc ? (
            <>
              <img
                src={lightSrc}
                alt=""
                className="h-11 w-11 object-contain transition-transform duration-200 group-hover:scale-110 dark:hidden sm:h-12 sm:w-12"
                loading="lazy"
                decoding="async"
              />
              <img
                src={darkSrc}
                alt=""
                className="hidden h-11 w-11 object-contain transition-transform duration-200 group-hover:scale-110 dark:block sm:h-12 sm:w-12"
                loading="lazy"
                decoding="async"
              />
            </>
          ) : (
            <img
              src={forcedVariantSrc ?? icon.variants.default}
              alt=""
              className="h-11 w-11 object-contain transition-transform duration-200 group-hover:scale-110 sm:h-12 sm:w-12"
              loading="lazy"
              decoding="async"
            />
          )}
        </div>

        {/* Info section */}
        <div className="flex w-full flex-col items-center gap-1 px-2 pt-2.5 pb-2 sm:px-3">
          <span className="w-full truncate text-center text-[13px] font-semibold text-foreground">
            {icon.title}
          </span>
          <span className="max-w-full truncate rounded-full bg-muted/60 px-2 py-0.5 text-[10px] font-medium text-muted-foreground dark:bg-white/[0.05]">
            {primaryCategory || icon.slug}
          </span>
        </div>
      </Link>

      {/* Action bar - real buttons, keyboard reachable */}
      <div className="flex w-full items-center justify-center gap-0.5 border-t border-border/30 px-1.5 py-1.5 sm:gap-1 sm:px-2 dark:border-white/[0.06]">
        <button
          type="button"
          onClick={handleCopy}
          disabled={isCopying}
          aria-label={copied ? t("icon.card.copiedAria", { title: icon.title, format: formatLabel }) : t("icon.card.copyAria", { title: icon.title, format: formatLabel })}
          className="flex h-8 flex-1 items-center justify-center gap-1.5 rounded-lg bg-foreground/[0.04] text-muted-foreground transition-colors hover:bg-orange-500/15 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:opacity-50"
        >
          {isCopying ? (
            <Busy className="h-3.5 w-3.5" />
          ) : copied ? (
            <Check className="h-3.5 w-3.5 text-green-500" />
          ) : (
            <Copy className="h-3.5 w-3.5" />
          )}
          <span className="hidden text-[11px] font-medium sm:inline">{t("icon.common.copy")}</span>
        </button>
        <Tooltip>
          <TooltipTrigger
            render={
              <button
                type="button"
                onClick={handleDownload}
                disabled={isDownloading}
                aria-label={t("icon.download.aria", { title: icon.title })}
                className="flex h-7 w-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:opacity-50"
              />
            }
          >
            {isDownloading ? (
              <Busy className="h-3.5 w-3.5" />
            ) : (
              <Download className="h-3.5 w-3.5" />
            )}
          </TooltipTrigger>
          <TooltipContent>{t("icon.card.downloadSvg")}</TooltipContent>
        </Tooltip>
        <Tooltip>
          <TooltipTrigger
            render={
              <button
                type="button"
                onClick={handlePreview}
                aria-label={t("icon.card.quickPreviewAria", { title: icon.title })}
                className="flex h-7 w-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
              />
            }
          >
            <Eye className="h-3.5 w-3.5" />
          </TooltipTrigger>
          <TooltipContent>{t("icon.card.quickPreview")}</TooltipContent>
        </Tooltip>
      </div>
    </article>
  );
});
