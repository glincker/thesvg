"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { capture } from "@/lib/analytics";
import { Copy, Download, ExternalLink } from "@/components/own-icons";
import { BottomSheet } from "./bottom-sheet";
import { useMobileShellStore } from "@/lib/stores/mobile-shell-store";
import { useT } from "@/i18n/use-t";
import { useRecentsStore } from "@/lib/stores/recents-store";
import { getIconBySlugFromManifest, loadIconsManifest } from "@/lib/icons-manifest";
import type { IconEntry } from "@/lib/icons";

/**
 * Long-press action sheet. Triggered by a >500ms hold on an icon tile
 * via the `useLongPress` hook in `mobile-shell.tsx`. Mirrors the desktop
 * right-click context menu — copy, download, open detail — without
 * navigating away from the grid.
 */
export function MobileActionSheet() {
  const { t } = useT();
  const sheet = useMobileShellStore((s) => s.sheet);
  const slug = useMobileShellStore((s) => s.actionSlug);
  const openIcon = useMobileShellStore((s) => s.openIcon);
  const closeSheet = useMobileShellStore((s) => s.closeSheet);
  const recordCopy = useRecentsStore((s) => s.recordCopy);

  const [loadedIcon, setLoadedIcon] = useState<IconEntry | null>(null);
  const open = sheet === "action";
  const icon = open && loadedIcon?.slug === slug ? loadedIcon : null;

  useEffect(() => {
    if (!open || !slug) {
      setLoadedIcon(null);
      return;
    }
    let active = true;
    loadIconsManifest()
      .then(() => {
        if (active) setLoadedIcon(getIconBySlugFromManifest(slug));
      })
      .catch(() => {
        if (active) setLoadedIcon(null);
      });
    return () => {
      active = false;
    };
  }, [open, slug]);

  const handleCopySvg = useCallback(async () => {
    if (!icon) return;
    try {
      const res = await fetch(icon.variants.default);
      const svg = await res.text();
      await navigator.clipboard.writeText(svg);
      recordCopy(icon.slug, "svg");
      capture("icon_copied", {
        icon_slug: icon.slug,
        icon_title: icon.title,
        format: "svg",
        source: "mobile_action_sheet",
      });
      closeSheet();
    } catch {
      closeSheet();
    }
  }, [icon, recordCopy, closeSheet]);

  const handleDownload = useCallback(async () => {
    if (!icon) return;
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
    }
    closeSheet();
  }, [icon, closeSheet]);

  const handleOpenDetail = useCallback(() => {
    if (!icon) return;
    closeSheet();
    openIcon(icon.slug);
  }, [icon, closeSheet, openIcon]);

  return (
    <BottomSheet
      open={open}
      onClose={closeSheet}
      fixedSnap="peek"
      label={icon?.title ?? t("mobile.action.title")}
    >
      <div className="px-4 pb-4">
        <ul className="divide-y divide-border/40">
          <li>
            <button
              type="button"
              onClick={handleCopySvg}
              disabled={!icon}
              className="flex w-full items-center gap-3 py-3 text-start disabled:opacity-50"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-muted/60 text-muted-foreground">
                <Copy className="h-4 w-4" />
              </span>
              <span className="text-sm font-medium text-foreground">
                {t("mobile.action.copySvg")}
              </span>
            </button>
          </li>
          <li>
            <button
              type="button"
              onClick={handleDownload}
              disabled={!icon}
              className="flex w-full items-center gap-3 py-3 text-start disabled:opacity-50"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-muted/60 text-muted-foreground">
                <Download className="h-4 w-4" />
              </span>
              <span className="text-sm font-medium text-foreground">
                {t("mobile.action.downloadSvg")}
              </span>
            </button>
          </li>
          <li>
            <button
              type="button"
              onClick={handleOpenDetail}
              disabled={!icon}
              className="flex w-full items-center gap-3 py-3 text-start disabled:opacity-50"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-muted/60 text-muted-foreground">
                <ExternalLink className="h-4 w-4" />
              </span>
              <span className="text-sm font-medium text-foreground">
                {t("mobile.action.openQuickView")}
              </span>
            </button>
          </li>
          {slug && (
            <li>
              <Link
                href={`/icon/${slug}`}
                prefetch={false}
                onClick={closeSheet}
                className="flex w-full items-center gap-3 py-3 text-start"
              >
                <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-muted/60 text-muted-foreground">
                  <ExternalLink className="h-4 w-4" />
                </span>
                <span className="text-sm font-medium text-foreground">
                  {t("mobile.action.openFullPage")}
                </span>
              </Link>
            </li>
          )}
        </ul>
      </div>
    </BottomSheet>
  );
}
