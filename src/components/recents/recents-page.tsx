"use client";

import Link from "next/link";
import { capture } from "@/lib/analytics";
import { useMemo, useState, useEffect, useCallback } from "react";
import {
  Activity,
  Check,
  Copy,
  Download,
  Eye,
  Search,
  Sparkles,
  Trash2,
} from "@/components/own-icons";
import type { IconEntry } from "@/lib/icons";
import { getIconsBySlugMap, loadIconsManifest } from "@/lib/icons-manifest";
import { useRecentsStore } from "@/lib/stores/recents-store";
import { cn } from "@/lib/utils";
import { logoImgClass, logoPlateClass } from "@/lib/logo-surface";
import { StatCard } from "./stat-card";
import { Section } from "./section";
import { IconGridSkeleton } from "@/components/skeletons";
import { useT } from "@/i18n/use-t";
import { CarbonAd } from "@/components/ads/carbon-ad";

type TimeWindow = "all" | "today" | "week" | "month";

const WINDOWS: { id: TimeWindow; labelKey: string; ms: number | null }[] = [
  { id: "all", labelKey: "home.recents.allTime", ms: null },
  { id: "today", labelKey: "home.recents.today", ms: 24 * 60 * 60 * 1000 },
  { id: "week", labelKey: "home.recents.thisWeek", ms: 7 * 24 * 60 * 60 * 1000 },
  { id: "month", labelKey: "home.recents.thisMonth", ms: 30 * 24 * 60 * 60 * 1000 },
];

function timeAgo(ts: number, t: (key: string, options?: { count: number }) => string): string {
  const seconds = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (seconds < 60) return t("home.recents.justNow");
  const mins = Math.floor(seconds / 60);
  if (mins < 60) return t("home.ago.minutes", { count: mins });
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return t("home.ago.hours", { count: hrs });
  const days = Math.floor(hrs / 24);
  if (days < 30) return t("home.ago.days", { count: days });
  const months = Math.floor(days / 30);
  return t("home.ago.months", { count: months });
}

function getWindowCutoff(win: TimeWindow): number | null {
  const def = WINDOWS.find((w) => w.id === win);
  if (!def || def.ms == null) return null;
  return Date.now() - def.ms;
}

export function RecentsPage() {
  const { t } = useT();
  const viewed = useRecentsStore((s) => s.viewed);
  const copied = useRecentsStore((s) => s.copied);
  const searched = useRecentsStore((s) => s.searched);
  const clearViewed = useRecentsStore((s) => s.clearViewed);
  const clearCopied = useRecentsStore((s) => s.clearCopied);
  const clearSearched = useRecentsStore((s) => s.clearSearched);
  const clearAll = useRecentsStore((s) => s.clearAll);
  const recordCopy = useRecentsStore((s) => s.recordCopy);

  const [hydrated, setHydrated] = useState(false);
  const [win, setWin] = useState<TimeWindow>("all");
  const [flash, setFlash] = useState<string | null>(null);

  // The page renders at most the ~20 slugs held in localStorage, so it fetches
  // the full manifest lazily (like every other client surface) instead of
  // shipping all entries down as a prop. Only viewed/copied need slug→entry
  // resolution; searches don't.
  const [iconsBySlug, setIconsBySlug] = useState<Map<string, IconEntry>>(
    () => new Map(),
  );
  const [manifestLoaded, setManifestLoaded] = useState(false);
  const [manifestError, setManifestError] = useState(false);
  const [reloadToken, setReloadToken] = useState(0);
  const hasSlugs = viewed.length > 0 || copied.length > 0;

  useEffect(() => setHydrated(true), []);

  useEffect(() => {
    if (!hasSlugs) return;
    let active = true;
    setManifestError(false);
    loadIconsManifest()
      .then(() => {
        if (!active) return;
        setIconsBySlug(getIconsBySlugMap());
        setManifestLoaded(true);
      })
      .catch(() => {
        if (active) setManifestError(true);
      });
    return () => {
      active = false;
    };
  }, [hasSlugs, reloadToken]);

  // Fade copy-confirmation pill.
  useEffect(() => {
    if (!flash) return;
    const timer = window.setTimeout(() => setFlash(null), 1400);
    return () => window.clearTimeout(timer);
  }, [flash]);

  // Computed once per render cycle and shared by the viewed/copied/searched
  // memos below, so the cutoff timestamp itself is never recomputed per list.
  const cutoff = useMemo(() => getWindowCutoff(win), [win]);

  const viewedIcons = useMemo(() => {
    // Single-pass for loop to avoid multiple allocations from chained .map().filter().filter()
    // and to perform the time cutoff check before the Map lookup for better performance.
    const result: { entry: IconEntry; ts: number }[] = [];
    for (let i = 0; i < viewed.length; i++) {
      const v = viewed[i];
      if (cutoff !== null && v.ts < cutoff) continue;
      const entry = iconsBySlug.get(v.slug);
      if (!entry) continue;
      result.push({ entry, ts: v.ts });
    }
    return result;
  }, [viewed, iconsBySlug, cutoff]);

  const copiedIcons = useMemo(() => {
    // Single-pass for loop to avoid multiple allocations from chained .map().filter().filter()
    // and to perform the time cutoff check before the Map lookup for better performance.
    const result: {
      entry: IconEntry;
      ts: number;
      format: (typeof copied)[number]["format"];
      count: number;
    }[] = [];
    for (let i = 0; i < copied.length; i++) {
      const c = copied[i];
      if (cutoff !== null && c.ts < cutoff) continue;
      const entry = iconsBySlug.get(c.slug);
      if (!entry) continue;
      result.push({
        entry,
        ts: c.ts,
        format: c.format,
        count: c.count,
      });
    }
    return result;
  }, [copied, iconsBySlug, cutoff]);

  const filteredSearches = useMemo(
    () => searched.filter((s) => cutoff === null || s.ts >= cutoff),
    [searched, cutoff],
  );

  const totalEntries =
    viewedIcons.length + copiedIcons.length + filteredSearches.length;
  // Still fetching the manifest for stored slugs; hold off the empty state so
  // it doesn't flash before the icons resolve.
  const resolving = hasSlugs && !manifestLoaded && !manifestError;
  const manifestFailed = hydrated && hasSlugs && manifestError;
  const isEmpty =
    hydrated && !resolving && !manifestFailed && totalEntries === 0;

  const handleCopyAgain = useCallback(
    async (entry: IconEntry, format: "svg" | "url") => {
      try {
        if (format === "svg") {
          const response = await fetch(entry.variants.default);
          if (!response.ok) throw new Error(`Could not load SVG (${response.status})`);
          const svg = await response.text();
          await navigator.clipboard.writeText(svg);
        } else {
          await navigator.clipboard.writeText(
            `https://thesvg.org${entry.variants.default}`,
          );
        }
        recordCopy(entry.slug, "svg");
        setFlash(t("home.recents.titleCopied", { name: entry.title }));
        capture("recents_recopy", {
          slug: entry.slug,
          format,
          source: "recents_page",
        });
      } catch {
        setFlash(t("home.recents.copyFailed"));
      }
    },
    [recordCopy, t],
  );

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-10">
      {/* Flash pill */}
      <div
        aria-live="polite"
        className={`pointer-events-none fixed top-20 left-1/2 z-50 -translate-x-1/2 transition-all duration-200 ${
          flash ? "opacity-100" : "translate-y-2 opacity-0"
        }`}
      >
        <div className="flex items-center gap-2 rounded-full border border-border/40 bg-background/90 px-4 py-2 text-sm font-medium text-foreground shadow-lg backdrop-blur-md">
          <Check className="h-4 w-4 text-emerald-500" />
          {flash}
        </div>
      </div>

      {/* Hero stats row */}
      <header className="mb-6">
        <div className="mb-1 flex items-center gap-2 text-xs text-muted-foreground">
          <Activity className="h-3.5 w-3.5" />
          <span>{t("home.recents.deviceOnly")}</span>
        </div>
        <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
          {t("home.recents.title")}
        </h1>

        {hydrated && (
          <div className="mt-5 grid grid-cols-3 gap-2 sm:max-w-md">
            <StatCard
              icon={<Eye className="h-4 w-4" />}
              count={viewed.length}
              label={t("home.recents.viewedLabel")}
              active={viewedIcons.length > 0}
            />
            <StatCard
              icon={<Copy className="h-4 w-4" />}
              count={copied.length}
              label={t("home.recents.copiedLabel")}
              active={copiedIcons.length > 0}
            />
            <StatCard
              icon={<Search className="h-4 w-4" />}
              count={searched.length}
              label={t("home.recents.searchedLabel")}
              active={filteredSearches.length > 0}
            />
          </div>
        )}

        {hydrated && totalEntries > 0 && (
          <div className="mt-5 flex flex-wrap items-center gap-2">
            {WINDOWS.map((w) => (
              <button
                key={w.id}
                type="button"
                onClick={() => setWin(w.id)}
                aria-pressed={win === w.id}
                className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background ${
                  win === w.id
                    ? "border-foreground/40 bg-foreground text-background"
                    : "border-border/50 bg-card/40 text-muted-foreground hover:border-foreground/20 hover:text-foreground dark:border-white/[0.06] dark:bg-white/[0.02]"
                }`}
              >
                {t(w.labelKey)}
              </button>
            ))}
            <button
              type="button"
              onClick={() => {
                if (window.confirm(t("home.recents.confirmClearAll"))) clearAll();
              }}
              className="ms-auto inline-flex items-center gap-1.5 rounded-full border border-border/50 px-3 py-1.5 text-xs text-muted-foreground transition-colors hover:border-destructive/40 hover:bg-destructive/10 hover:text-destructive focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-destructive focus-visible:ring-offset-2 focus-visible:ring-offset-background dark:border-white/[0.06]"
            >
              <Trash2 className="h-3.5 w-3.5" />
              {t("home.recents.clearEverything")}
            </button>
          </div>
        )}
      </header>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start">
        <div className="min-w-0 space-y-6">
          {(!hydrated || resolving) && (
            <div role="status" aria-label={t("home.recents.loading")}>
              <IconGridSkeleton count={12} className="py-4" />
            </div>
          )}

          {manifestFailed && (
            <div className="relative overflow-hidden rounded-3xl border border-dashed border-border/60 bg-gradient-to-br from-card/40 to-card/10 px-6 py-20 text-center dark:border-white/[0.08]">
              <h2 className="text-lg font-semibold text-foreground">
                {t("home.recents.loadFailedTitle")}
              </h2>
              <p className="mx-auto mt-1 max-w-sm text-sm text-muted-foreground">
                {t("home.recents.loadFailedBody")}
              </p>
              <button
                type="button"
                onClick={() => setReloadToken((t) => t + 1)}
                className="mt-6 inline-flex items-center gap-1.5 rounded-xl bg-foreground px-5 py-2.5 text-sm font-medium text-background transition-all hover:scale-[1.02] hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background active:scale-95"
              >
                {t("home.recents.retry")}
              </button>
            </div>
          )}

          {isEmpty && (
            <div className="relative overflow-hidden rounded-3xl border border-dashed border-border/60 bg-gradient-to-br from-card/40 to-card/10 px-6 py-20 text-center dark:border-white/[0.08]">
              <div className="absolute inset-0 -z-10 bg-[radial-gradient(circle_at_50%_0%,rgba(249,115,22,0.08),transparent_60%)]" />
              <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-orange-500/20 to-amber-500/10 ring-1 ring-inset ring-orange-500/20">
                <Sparkles className="h-6 w-6 text-orange-500" />
              </div>
              <h2 className="text-lg font-semibold text-foreground">
                {t("home.recents.emptyTitle")}
              </h2>
              <p className="mx-auto mt-1 max-w-sm text-sm text-muted-foreground">
                {t("home.recents.emptyBody")}
              </p>
              <Link
                href="/"
                className="mt-6 inline-flex items-center gap-1.5 rounded-xl bg-foreground px-5 py-2.5 text-sm font-medium text-background transition-all hover:scale-[1.02] hover:opacity-90 active:scale-95"
              >
                {t("home.recents.browseLibrary")}
              </Link>
            </div>
          )}

          {hydrated && totalEntries > 0 && (
            <>
              {viewedIcons.length > 0 && (
                <Section
                  title={t("home.recents.viewed")}
                  icon={<Eye className="h-3.5 w-3.5" />}
                  count={viewedIcons.length}
                  onClear={clearViewed}
                >
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                    {viewedIcons.map(({ entry, ts }) => (
                      <article
                        key={entry.slug}
                        className="group relative overflow-hidden rounded-2xl border border-border/40 bg-card/60 transition-all hover:-translate-y-0.5 hover:border-foreground/20 hover:shadow-lg dark:border-white/[0.06] dark:bg-white/[0.02] dark:hover:border-white/[0.15]"
                      >
                        <Link
                          href={`/icon/${entry.slug}`}
                          onClick={() =>
                            capture("recents_clicked", {
                              kind: "viewed",
                              slug: entry.slug,
                              source: "recents_page",
                            })
                          }
                          className="flex flex-col items-center gap-3 p-4"
                        >
                          <div
                            className={cn(
                              "flex h-16 w-16 items-center justify-center rounded-xl",
                              logoPlateClass(entry.slug),
                            )}
                          >
                            <img
                              src={entry.variants.default}
                              alt=""
                              className={cn(
                                "h-14 w-14 object-contain transition-transform duration-200 group-hover:scale-110",
                                logoImgClass(entry.slug),
                              )}
                              loading="lazy"
                            />
                          </div>
                          <div className="w-full text-center">
                            <p className="line-clamp-1 text-sm font-medium text-foreground">
                              {entry.title}
                            </p>
                            <p className="text-[11px] text-muted-foreground/70">
                              {timeAgo(ts, t)}
                            </p>
                          </div>
                        </Link>
                        <div className="absolute inset-x-2 bottom-2 flex translate-y-2 items-center justify-center gap-1.5 opacity-0 transition-all duration-200 group-hover:translate-y-0 group-hover:opacity-100">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.preventDefault();
                              handleCopyAgain(entry, "svg");
                            }}
                            aria-label={t("home.recents.copySvg")}
                            title={t("home.recents.copySvg")}
                            className="flex h-7 flex-1 items-center justify-center gap-1 rounded-lg bg-foreground/95 text-[11px] font-medium text-background backdrop-blur-sm transition-transform active:scale-95"
                          >
                            <Copy className="h-3.5 w-3.5" />
                            {t("home.recents.copy")}
                          </button>
                          <a
                            href={entry.variants.default}
                            download={`${entry.slug}.svg`}
                            onClick={(e) => e.stopPropagation()}
                            aria-label={t("home.recents.download")}
                            title={t("home.recents.download")}
                            className="flex h-7 w-7 items-center justify-center rounded-lg bg-card/95 text-foreground backdrop-blur-sm transition-transform hover:bg-accent active:scale-95"
                          >
                            <Download className="h-3.5 w-3.5" />
                          </a>
                        </div>
                      </article>
                    ))}
                  </div>
                </Section>
              )}
            </>
          )}
        </div>

        <aside className="space-y-6">
          <CarbonAd variant="strip" />
          {hydrated && totalEntries > 0 && (
            <>
            {copiedIcons.length > 0 && (
              <Section
                title={t("home.recents.copied")}
                icon={<Copy className="h-3.5 w-3.5" />}
                count={copiedIcons.length}
                onClear={clearCopied}
              >
                <ul className="overflow-hidden rounded-2xl border border-border/40 bg-card/40 dark:border-white/[0.06] dark:bg-white/[0.02]">
                  {copiedIcons.map(({ entry, ts, format, count }, idx) => (
                    <li
                      key={`${entry.slug}-${format}`}
                      className={
                        idx !== 0
                          ? "border-t border-border/30 dark:border-white/[0.04]"
                          : ""
                      }
                    >
                      <div className="group flex items-center gap-3 px-3 py-2.5 transition-colors hover:bg-accent/30">
                        <Link
                          href={`/icon/${entry.slug}`}
                          className="flex min-w-0 flex-1 items-center gap-3"
                        >
                          <img
                            src={entry.variants.default}
                            alt=""
                            className={cn(
                              "h-8 w-8 shrink-0 rounded-md object-contain",
                              logoImgClass(entry.slug),
                              logoPlateClass(entry.slug),
                            )}
                            loading="lazy"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-medium text-foreground">
                              {entry.title}
                            </p>
                            <p className="text-[11px] text-muted-foreground">
                              <span className="font-mono uppercase">
                                {format}
                              </span>
                              {count > 1 && <span> · {count}&times;</span>}
                              <span> · {timeAgo(ts, t)}</span>
                            </p>
                          </div>
                        </Link>
                        <button
                          type="button"
                          onClick={() => handleCopyAgain(entry, "svg")}
                          aria-label={t("home.recents.copyAgain", { name: entry.title })}
                          className="flex h-7 shrink-0 items-center gap-1 rounded-lg bg-foreground/90 px-2.5 text-[11px] font-medium text-background opacity-0 transition-all group-hover:opacity-100 active:scale-95"
                        >
                          <Copy className="h-3.5 w-3.5" />
                          {t("home.recents.recopy")}
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              </Section>
            )}

            {filteredSearches.length > 0 && (
              <Section
                title={t("home.recents.searches")}
                icon={<Search className="h-3.5 w-3.5" />}
                count={filteredSearches.length}
                onClear={clearSearched}
              >
                <div className="flex flex-wrap gap-2">
                  {filteredSearches.map((r) => (
                    <Link
                      key={r.query}
                      href={`/?q=${encodeURIComponent(r.query)}`}
                      onClick={() =>
                        capture("recents_clicked", {
                          kind: "searched",
                          query: r.query,
                          source: "recents_page",
                        })
                      }
                      className="group inline-flex items-center gap-1.5 rounded-full border border-border/40 bg-card/60 px-3 py-1.5 text-sm transition-all hover:-translate-y-0.5 hover:border-foreground/20 hover:bg-accent dark:border-white/[0.06] dark:bg-white/[0.02] dark:hover:border-white/[0.15]"
                    >
                      <Search className="h-3.5 w-3.5 text-muted-foreground transition-colors group-hover:text-foreground" />
                      <span className="text-foreground">{r.query}</span>
                      <span className="text-[10px] text-muted-foreground/60">
                        {timeAgo(r.ts, t)}
                      </span>
                    </Link>
                  ))}
                </div>
              </Section>
            )}
            </>
          )}
        </aside>
      </div>
    </div>
  );
}
