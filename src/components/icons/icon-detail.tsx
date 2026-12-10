"use client";

import { UiGlyph } from "@/components/ui-glyph";
import { useCallback, useEffect, useRef, useState } from "react";
import { capture } from "@/lib/analytics";
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  Code,
  Copy,
  Download,
  FileCode2,
  Globe,
  Heart,
  Link2,
  Terminal,
} from "@/components/own-icons";
import Link from "next/link";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import type { IconEntry } from "@/lib/icons";
import type { CopyFormat } from "@/lib/copy-formats";
import { formatSvg } from "@/lib/copy-formats";
import { useFavoritesStore } from "@/lib/stores/favorites-store";
import { useRecentsStore } from "@/lib/stores/recents-store";
import { cn } from "@/lib/utils";
import { FORMAT_BUTTONS, FORMAT_LABELS } from "@/components/icons/shared/icon-constants";
import { withUtm } from "@/lib/external-link";
import { IconLinksRow } from "@/components/icons/detail/icon-links-row";
import { useT } from "@/i18n/use-t";

interface IconDetailProps {
  icon: IconEntry | null;
  onClose: () => void;
}

const FORMAT_ICONS: Record<string, React.ReactNode> = {
  svg: <Copy className="h-3.5 w-3.5" />,
  jsx: <Code className="h-3.5 w-3.5" />,
  vue: <FileCode2 className="h-3.5 w-3.5" />,
  cdn: <Link2 className="h-3.5 w-3.5" />,
  "data-uri": <Globe className="h-3.5 w-3.5" />,
};

export function IconDetail({ icon, onClose }: IconDetailProps) {
  const { t } = useT();
  const [activeVariant, setActiveVariant] = useState("default");
  const recordCopy = useRecentsStore((s) => s.recordCopy);
  const [copiedFormat, setCopiedFormat] = useState<string | null>(null);
  const [svgContent, setSvgContent] = useState<string>("");
  const toggleFavorite = useFavoritesStore((s) => s.toggleFavorite);
  const isFavorite = useFavoritesStore((s) =>
    icon ? s.favorites.includes(icon.slug) : false
  );

  const variants = icon
    ? Object.entries(icon.variants).filter(
        ([, v]) => v !== undefined && v !== ""
      )
    : [];

  useEffect(() => {
    if (!icon) return;
    const variantPath =
      icon.variants[activeVariant as keyof typeof icon.variants] ||
      icon.variants.default;
    if (!variantPath) return;

    fetch(variantPath)
      .then((r) => r.text())
      .then(setSvgContent)
      .catch(() => setSvgContent(""));
  }, [icon, activeVariant]);

  const prevSlugRef = useRef<string | null>(null);
  useEffect(() => {
    if (!icon || icon.slug === prevSlugRef.current) return;
    prevSlugRef.current = icon.slug;
    setActiveVariant("default");
    capture("icon_viewed", {
      icon_slug: icon.slug,
      icon_title: icon.title,
      categories: icon.categories,
      variant_count: Object.values(icon.variants).filter(Boolean).length,
      source: "quick_preview",
    });
  }, [icon]);

  const handleCopy = useCallback(
    async (format: CopyFormat) => {
      if (!icon || !svgContent) return;
      const text = formatSvg(svgContent, format, icon.slug, activeVariant, icon.variants);
      await navigator.clipboard.writeText(text);
      recordCopy(icon.slug, format);
      setCopiedFormat(format);
      setTimeout(() => setCopiedFormat(null), 1500);
      capture("icon_format_copied", {
        icon_slug: icon.slug,
        icon_title: icon.title,
        format,
        variant: activeVariant,
        categories: icon.categories,
        source: "quick_preview",
      });
    },
    [icon, svgContent, activeVariant, recordCopy]
  );

  const handleDownload = useCallback(async () => {
    if (!icon) return;
    const variantPath =
      icon.variants[activeVariant as keyof typeof icon.variants] ||
      icon.variants.default;
    if (!variantPath) return;
    try {
      const res = await fetch(variantPath);
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      const variantSuffix = activeVariant !== "default"
        ? `-${activeVariant.replace(/([a-z])([A-Z])/g, "$1-$2").toLowerCase()}`
        : "";
      a.download = `${icon.slug}${variantSuffix}.svg`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch {
      window.open(variantPath, "_blank", "noopener,noreferrer");
    }
    capture("icon_svg_downloaded", {
      icon_slug: icon.slug,
      icon_title: icon.title,
      variant: activeVariant,
      categories: icon.categories,
      source: "quick_preview",
    });
  }, [icon, activeVariant]);

  const handleCopyCli = useCallback(async () => {
    if (!icon) return;
    const cmd = `npx @thesvg/cli add ${icon.slug}`;
    await navigator.clipboard.writeText(cmd);
    setCopiedFormat("cli");
    setTimeout(() => setCopiedFormat(null), 1500);
  }, [icon]);

  if (!icon) return null;

  const currentPath =
    icon.variants[activeVariant as keyof typeof icon.variants] ||
    icon.variants.default;

  return (
    <Dialog open={!!icon} onOpenChange={() => onClose()}>
      {/* On mobile the modal uses a slim margin (max-w-[calc(100%-1rem)])
          so the content reaches near both edges and never causes a
          horizontal scroll, with safe-area-inset padding for notched
          devices. sm+ caps the width at lg as before. */}
      <DialogContent className="max-h-[90vh] max-w-[calc(100%-1rem)] gap-0 overflow-hidden rounded-2xl border-border/30 bg-background/95 p-0 shadow-2xl backdrop-blur-2xl sm:max-h-[85vh] sm:max-w-lg">
        <DialogTitle className="sr-only">{icon.title}</DialogTitle>

        <div
          className="max-h-[90vh] overflow-y-auto sm:max-h-[85vh]"
          style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
        >
          {/* Preview area */}
          <div className="icon-preview-bg relative flex items-center justify-center px-8 py-10">
            <img
              src={currentPath}
              alt={icon.title}
              className="h-24 w-24 object-contain sm:h-28 sm:w-28"
            />

            {/* Hex color */}
            {icon.hex && icon.hex !== "000000" && (
              <div className="absolute top-3 right-3 flex items-center gap-1.5 rounded-full bg-background/60 px-2 py-0.5 backdrop-blur-sm">
                <div
                  className="h-2.5 w-2.5 rounded-full ring-1 ring-border/20"
                  style={{ backgroundColor: `#${icon.hex}` }}
                />
                <span className="font-mono text-[9px] text-muted-foreground">
                  #{icon.hex}
                </span>
              </div>
            )}

            {/* Favorite */}
            <button
              type="button"
              onClick={() => {
                toggleFavorite(icon.slug);
                capture("icon_favorited", {
                  icon_slug: icon.slug,
                  icon_title: icon.title,
                  action: isFavorite ? "removed" : "added",
                  categories: icon.categories,
                });
              }}
              className={cn(
                "absolute top-3 left-3 flex h-7 w-7 items-center justify-center rounded-full bg-background/60 backdrop-blur-sm transition-colors",
                isFavorite
                  ? "text-red-500"
                  : "text-muted-foreground hover:text-red-500"
              )}
              aria-label={
                isFavorite ? t("icon.detail.removeFavorite") : t("icon.detail.addFavorite")
              }
              aria-pressed={isFavorite}
            >
              <Heart
                className={cn("h-3.5 w-3.5", isFavorite && "fill-current")}
              />
            </button>
          </div>

          {/* Content */}
          <div className="space-y-4 p-4 sm:p-5">
            {/* Title + slug + categories */}
            <div className="space-y-2">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="truncate text-lg font-semibold">{icon.title}</h2>
                  <p className="font-mono text-xs text-muted-foreground">{icon.slug}</p>
                </div>
                <Tooltip>
                  <TooltipTrigger
                    render={
                      <button
                        type="button"
                        onClick={handleDownload}
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-border bg-card text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground"
                        aria-label={t("icon.card.downloadSvg")}
                      />
                    }
                  >
                    <Download className="h-3.5 w-3.5" />
                  </TooltipTrigger>
                  <TooltipContent>{t("icon.card.downloadSvg")}</TooltipContent>
                </Tooltip>
              </div>
              {icon.categories.length > 0 && (
                <div className="flex flex-wrap gap-1">
                  {icon.categories.slice(0, 3).map((cat) => (
                    <Badge
                      key={cat}
                      variant="secondary"
                      className="rounded-md px-2 py-0.5 text-[10px]"
                    >
                      {cat}
                    </Badge>
                  ))}
                  {icon.categories.length > 3 && (
                    <span className="self-center text-[10px] text-muted-foreground">
                      +{icon.categories.length - 3}
                    </span>
                  )}
                </div>
              )}
            </div>

            {/* Variant pills */}
            {variants.length > 1 && (
              <div className="flex flex-wrap gap-1">
                {variants.map(([key]) => (
                  <button
                    key={key}
                    type="button"
                    aria-pressed={activeVariant === key}
                    onClick={() => {
                      setActiveVariant(key);
                      if (key !== activeVariant) {
                        capture("icon_variant_switched", {
                          icon_slug: icon.slug,
                          icon_title: icon.title,
                          from_variant: activeVariant,
                          to_variant: key,
                        });
                      }
                    }}
                    className={cn(
                      "shrink-0 rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors",
                      activeVariant === key
                        ? "bg-foreground text-background"
                        : "bg-muted text-muted-foreground hover:bg-accent hover:text-accent-foreground"
                    )}
                  >
                    {t(`icon.variant.${key}`, { defaultValue: key })}
                  </button>
                ))}
              </div>
            )}

            {/* Copy format buttons */}
            <div className="flex flex-wrap gap-1.5">
              {FORMAT_BUTTONS.map((fmt) => (
                <button
                  key={fmt.value}
                  type="button"
                  className={cn(
                    "flex h-8 items-center gap-1.5 rounded-lg border px-3 text-[11px] font-medium transition-all duration-150",
                    copiedFormat === fmt.value
                      ? "scale-[1.02] border-green-500/30 bg-green-500/10 text-green-600 shadow-sm dark:text-green-400"
                      : "border-border bg-card text-muted-foreground hover:bg-accent hover:text-accent-foreground"
                  )}
                  onClick={() => handleCopy(fmt.value)}
                >
                  {copiedFormat === fmt.value ? (
                    <Check className="h-3.5 w-3.5" />
                  ) : (
                    FORMAT_ICONS[fmt.value]
                  )}
                  {fmt.label}
                </button>
              ))}
            </div>

            {/* CLI quick command */}
            <button
              type="button"
              onClick={handleCopyCli}
              className={cn(
                "flex w-full items-center gap-2 rounded-lg border px-3 py-2 transition-all duration-150",
                copiedFormat === "cli"
                  ? "border-green-500/30 bg-green-500/5"
                  : "border-border bg-card hover:bg-accent/50"
              )}
            >
              <Terminal className="h-3.5 w-3.5 shrink-0 text-orange-500/70" />
              <code className="flex-1 truncate text-left font-mono text-[11px] text-muted-foreground">
                npx @thesvg/cli add {icon.slug}
              </code>
              {copiedFormat === "cli" ? (
                <Check className="h-3.5 w-3.5 shrink-0 text-green-500" />
              ) : (
                <Copy className="h-3.5 w-3.5 shrink-0 text-muted-foreground/40" />
              )}
            </button>

            {/* Links row */}
            {(icon.url || icon.guidelines || icon.links) && (
              <div className="flex flex-wrap gap-1.5">
                {icon.url && (
                  <a
                    href={withUtm(icon.url, "icon_quick_view")}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-border/50 px-2.5 py-1.5 text-[11px] text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground"
                  >
                    <img
                      src={`https://www.google.com/s2/favicons?domain=${new URL(icon.url).hostname}&sz=32`}
                      alt=""
                      width={12}
                      height={12}
                      className="h-3 w-3 rounded-sm"
                    />
                    <span className="max-w-[100px] truncate">
                      {new URL(icon.url).hostname.replace(/^www\./, "")}
                    </span>
                    <ArrowUpRight className="h-2.5 w-2.5 opacity-40" />
                  </a>
                )}
                {icon.guidelines && (
                  <a
                    href={withUtm(icon.guidelines, "icon_quick_view")}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-violet-500/25 bg-violet-500/[0.06] px-2.5 py-1.5 text-[11px] text-violet-600 transition-colors hover:bg-violet-500/[0.12] dark:text-violet-400"
                  >
                    <UiGlyph name="book-open-text" look="fill" className="h-3 w-3 opacity-70" />
                    {t("icon.modal.guidelines")}
                    <ArrowUpRight className="h-2.5 w-2.5 opacity-40" />
                  </a>
                )}
                <IconLinksRow links={icon.links} source="icon_quick_view" />
              </div>
            )}
          </div>

          {/* Footer: Full page CTA */}
          <div className="border-t border-border/30 p-3 sm:p-4">
            <div className="sr-only" role="status" aria-live="polite">
              {copiedFormat
                ? t("icon.modal.copiedStatus", { what: copiedFormat === "cli" ? t("icon.modal.cliCommand") : FORMAT_LABELS.get(copiedFormat) })
                : ""}
            </div>
            <Link
              href={`/icon/${icon.slug}`}
              prefetch={false}
              onClick={onClose}
              className="group/cta flex w-full items-center justify-center gap-2 rounded-xl bg-foreground py-2.5 text-sm font-semibold text-background transition-all hover:opacity-90 active:scale-[0.99]"
            >
              {t("icon.modal.viewFull")}
              <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover/cta:translate-x-0.5" />
            </Link>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
