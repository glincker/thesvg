"use client";

import { useMemo, useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { capture } from "@/lib/analytics";
import { ArrowDownAZ, ArrowDownZA, ArrowUpDown, Clock, Flame, Grid3X3, LayoutGrid, X } from "@/components/own-icons";
import { compareDateDesc } from "@/lib/icon-dates";
import type { HomeHeroData } from "@/lib/home-hero-data";
import type { Collection, IconEntry } from "@/lib/icons";
import { getPopularSlugs, getAllPopularSlugs } from "@/lib/popular-icons";
import { loadIconsManifest } from "@/lib/icons-manifest";
import { Sidebar } from "@/components/layout/sidebar";
import { IconGrid } from "@/components/icons/icon-grid";
import { HomeHero } from "@/components/home-hero";
import { OnboardingHint } from "@/components/onboarding-hint";
import { HelpFab } from "@/components/help-fab";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { useFavoritesStore } from "@/lib/stores/favorites-store";
import { useSidebarStore } from "@/lib/stores/sidebar-store";
import { useSearchStore } from "@/lib/stores/search-store";
import { hasCategoryLanding, slugifyCategory } from "@/lib/categories";
import { MobileRecentsRow } from "@/components/mobile/mobile-recents-row";
import { cn } from "@/lib/utils";
import { useT } from "@/i18n/use-t";
import { IconGridSkeleton } from "@/components/skeletons";

const SORT_OPTIONS = ["default", "recent", "popular", "az", "za"] as const;

// labelKey resolves through useT so the sort label follows the active language.
const SORT_META: Record<typeof SORT_OPTIONS[number], { icon: typeof ArrowUpDown; labelKey: string }> = {
  default: { icon: ArrowUpDown, labelKey: "home.sort.default" },
  az: { icon: ArrowDownAZ, labelKey: "home.sort.az" },
  za: { icon: ArrowDownZA, labelKey: "home.sort.za" },
  recent: { icon: Clock, labelKey: "home.sort.recent" },
  popular: { icon: Flame, labelKey: "home.sort.popular" },
};

/**
 * Whether an icon matches the active category-name filter and/or category
 * search text. Pulled out of searchBase's useMemo so that hook stays a
 * simple loop-and-collect, keeping its cognitive complexity low.
 */
/** Filters icons down to the curated popular list (scoped to a collection
 * if one is active, otherwise every collection's list combined) and orders
 * them by that curation, not alphabetically or by date. */
function sortByPopular(icons: IconEntry[], collection: Collection | null): IconEntry[] {
  const popularSlugs = collection ? getPopularSlugs(collection) : getAllPopularSlugs();
  // ⚡ Bolt: Use a single-pass loop instead of `new Map(array.map(...))` to
  // avoid allocating an intermediate array of tuples, preventing unnecessary
  // GC pauses when sorting thousands of icons.
  const order = new Map<string, number>();
  for (let i = 0; i < popularSlugs.length; i++) {
    order.set(popularSlugs[i], i);
  }
  return icons
    .filter((icon) => order.has(icon.slug))
    .sort((a, b) => order.get(a.slug)! - order.get(b.slug)!);
}

function matchesCategoryFilters(
  icon: IconEntry,
  lowerCatParam: string | null,
  lowerCatSearch: string | null,
): boolean {
  let matchCat = !lowerCatParam;
  let matchSearch = !lowerCatSearch;
  if (matchCat && matchSearch) return true;

  const cats = icon.categories;
  for (let j = 0; j < cats.length; j++) {
    const c = cats[j].toLowerCase();
    if (!matchCat && c === lowerCatParam) matchCat = true;
    if (!matchSearch && c.includes(lowerCatSearch!)) matchSearch = true;
    if (matchCat && matchSearch) break;
  }
  return matchCat && matchSearch;
}

interface HomeContentProps {
  categoryCounts: { name: string; count: number }[];
  count: number;
  heroData?: HomeHeroData;
  markHexes?: string;
  collections: { name: Collection; count: number }[];
  defaultCollection?: Collection;
  defaultCategory?: string;
  defaultCategorySlug?: string;
  /** A collection with its own browser (Flags) passes it here and keeps the sidebar and shell. */
  children?: React.ReactNode;
}

export function HomeContent({ categoryCounts, count, heroData, markHexes, collections, defaultCollection, defaultCategory, defaultCategorySlug, children }: HomeContentProps) {
  const { t } = useT();
  const router = useRouter();
  const searchParams = useSearchParams();

  const sidebarOpen = useSidebarStore((s) => s.open);
  const setSidebarOpen = useSidebarStore((s) => s.setOpen);
  const collapsed = useSidebarStore((s) => s.collapsed);
  const toggleCollapsed = useSidebarStore((s) => s.toggleCollapsed);
  const favorites = useFavoritesStore((s) => s.favorites);
  // const addFavorites = useFavoritesStore((s) => s.addFavorites);
  const globalQuery = useSearchStore((s) => s.query);
  const setGlobalQuery = useSearchStore((s) => s.setQuery);

  // Read URL params
  const queryParam = searchParams.get("q") || "";
  const categoryParam = searchParams.get("category") || defaultCategory || null;

  // Bookmarks/external links may still point to `/?category=Google%202026`.
  // Redirect to the dedicated landing so the personalized page is the
  // canonical surface for any category with one. Skip when a dedicated route
  // already rendered us with `defaultCategory` set — we'd loop otherwise.
  useEffect(() => {
    if (defaultCategory) return;
    const cat = searchParams.get("category");
    if (cat && hasCategoryLanding(cat)) {
      router.replace(`/category/${slugifyCategory(cat)}`);
    }
  }, [searchParams, defaultCategory, router]);
  const sortParam = searchParams.get("sort");
  const { icon: SortIcon, labelKey: sortLabelKey } = SORT_META[(sortParam as typeof SORT_OPTIONS[number]) || "default"] ?? SORT_META.default;
  const sortLabel = t(sortLabelKey);
  const viewParam = (searchParams.get("view") || "comfortable") as "compact" | "comfortable";
  const favoritesParam = searchParams.get("favorites") === "true";
  const collectionParam = (searchParams.get("collection") || defaultCollection || null) as Collection | null;
  const catSearchParam = searchParams.get("catSearch") || "";

  const query = globalQuery;
  const debounceRef = useRef<ReturnType<typeof setTimeout>>(null);
  const isDefaultView = !query.trim() && !categoryParam && !sortParam && !favoritesParam && (!collectionParam || !!defaultCollection);
  const hero = isDefaultView ? heroData : undefined;

  // Lazy-loaded full icons manifest. null = not yet loaded; [] = loading/empty.
  const [allIcons, setAllIcons] = useState<IconEntry[] | null>(null);
  const [manifestError, setManifestError] = useState(false);

  // Only the browse grid needs the full catalog. Custom browsers supply their own data.
  useEffect(() => {
    if (!hero && !children && allIcons === null && !manifestError) {
      loadIconsManifest()
        .then((icons) => setAllIcons(icons))
        .catch(() => setManifestError(true));
    }
  }, [hero, children, allIcons, manifestError]);

  // Sync global store from URL (e.g. shared link)
  useEffect(() => {
    setGlobalQuery(queryParam);
  }, [queryParam, setGlobalQuery]);

  const updateUrl = useCallback(
    (updates: Record<string, string | null>) => {
      const params = new URLSearchParams(searchParams.toString());
      for (const [key, value] of Object.entries(updates)) {
        if (value === null || value === "") {
          params.delete(key);
        } else {
          params.set(key, value);
        }
      }
      // On /collection/[name] and /category/[slug] pages, keep the base path
      // and append query params so updates don't navigate away from the landing.
      const basePath = defaultCategorySlug
        ? `/category/${defaultCategorySlug}`
        : defaultCollection
        ? `/collection/${defaultCollection}`
        : "/";
      const qs = params.toString();
      if (qs === searchParams.toString()) return;
      router.replace(qs ? `${basePath}?${qs}` : basePath, { scroll: false });
    },
    [router, searchParams, defaultCollection, defaultCategorySlug]
  );

  // Sync global search store changes to URL with debounce
  useEffect(() => {
    // Skip if query already matches URL to avoid loops
    const currentUrlQuery = searchParams.get("q") || "";
    if (globalQuery === currentUrlQuery) return;

    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      updateUrl({ q: globalQuery || null });
    }, 400);
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [globalQuery, updateUrl, searchParams]);

  const handleCategorySelect = useCallback(
    (category: string | null) => {
      setSidebarOpen(false);
      // Custom content (the flags browser) ignores these filters, so go to the main grid where they apply.
      if (children) {
        router.push(category ? `/?category=${encodeURIComponent(category)}` : "/");
        return;
      }
      updateUrl({ category, favorites: null });
    },
    [updateUrl, setSidebarOpen, children, router]
  );

  // Navigate to the home grid while keeping every other URL-backed filter
  // (search, sort, favorites, view) intact. Only the route-derived
  // category/collection segment is dropped, since that's the one filter
  // being cleared.
  const navigateHomeKeepingParams = useCallback(() => {
    const qs = searchParams.toString();
    router.push(qs ? `/?${qs}` : "/");
  }, [searchParams, router]);

  // Clear the active category. On /category/[slug] the category comes from the
  // route segment, not a query param, so editing params can't remove it - the
  // page must navigate to the home grid. When the category is a query param,
  // drop it in place and keep the current base path.
  const handleClearCategory = useCallback(() => {
    if (defaultCategory) {
      navigateHomeKeepingParams();
    } else {
      updateUrl({ category: null });
    }
  }, [defaultCategory, navigateHomeKeepingParams, updateUrl]);

  const handleCollectionSelect = useCallback(
    (collection: Collection | null) => {
      setSidebarOpen(false);
      capture("collection_switched", { collection: collection ?? "all" });
      if (collection) {
        router.push(`/collection/${collection}`);
      } else {
        navigateHomeKeepingParams();
      }
    },
    [router, setSidebarOpen, navigateHomeKeepingParams]
  );

  const handleToggleFavorites = useCallback(() => {
    setSidebarOpen(false);
    if (children) {
      router.push("/?favorites=true");
      return;
    }
    updateUrl({
      favorites: favoritesParam ? null : "true",
      category: null,
    });
  }, [updateUrl, favoritesParam, setSidebarOpen, children, router]);

  // Already debounced (400ms) by Sidebar itself before this fires.
  const handleCategorySearchChange = useCallback(
    (value: string) => {
      updateUrl({ catSearch: value || null });
    },
    [updateUrl]
  );

  const handleSortCycle = useCallback(() => {
    const current = sortParam || "default";
    const idx = SORT_OPTIONS.indexOf(current as typeof SORT_OPTIONS[number]);
    const next = SORT_OPTIONS[(idx + 1) % SORT_OPTIONS.length];
    updateUrl({ sort: next === "default" ? null : next });
  }, [updateUrl, sortParam]);

  const handleViewToggle = useCallback(() => {
    updateUrl({ view: viewParam === "compact" ? null : "compact" });
  }, [updateUrl, viewParam]);

  // Filter icons by collection first, then apply other filters.
  // allIcons is null until manifest is fetched.
  const collectionIcons = useMemo(() => {
    if (!allIcons) return null;
    if (!collectionParam) return allIcons;
    return allIcons.filter((icon) => icon.collection === collectionParam);
  }, [allIcons, collectionParam]);

  // Compute categories for the active collection
  const activeCategoryCounts = useMemo(() => {
    if (!collectionIcons || !collectionParam) return categoryCounts;
    const counts = new Map<string, number>();
    for (const icon of collectionIcons) {
      for (const c of icon.categories) {
        counts.set(c, (counts.get(c) || 0) + 1);
      }
    }
    // ⚡ Bolt: Use Array.from with mapping function instead of [...counts.entries()].map()
    // to prevent intermediate tuple array allocations.
    return Array.from(counts, ([name, count]) => ({ name, count }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [collectionParam, collectionIcons, categoryCounts]);

  const [filtered, setFiltered] = useState<IconEntry[]>([]);
  const filterKey = `${query}|${categoryParam ?? ""}|${sortParam ?? ""}|${favoritesParam}|${collectionParam ?? ""}|${catSearchParam}`;

  // Apply favorites + category filters here so the array identity only changes
  // when those filters change (not on every keystroke). This lets the Fuse
  // search index reuse its cached instance instead of re-indexing per keystroke.
  const searchBase = useMemo(() => {
    const r = collectionIcons ?? [];
    const hasCatSearch = catSearchParam.trim() !== "";
    if (!favoritesParam && !categoryParam && !hasCatSearch) {
      return r;
    }

    const favoritesSet = favoritesParam ? new Set(favorites) : null;
    const lowerCatParam = categoryParam ? categoryParam.toLowerCase() : null;
    const lowerCatSearch = hasCatSearch ? catSearchParam.trim().toLowerCase() : null;

    const out = [];
    for (let i = 0; i < r.length; i++) {
      const icon = r[i];
      if (favoritesSet && !favoritesSet.has(icon.slug)) continue;
      if (matchesCategoryFilters(icon, lowerCatParam, lowerCatSearch)) {
        out.push(icon);
      }
    }
    return out;
  }, [collectionIcons, favoritesParam, favorites, categoryParam, catSearchParam]);

  // Clear a prior manifest load failure when filters change so the load effect
  // above can re-attempt the fetch (recovers from a transient network error
  // without a full page reload). setState to the same value is a no-op.
  useEffect(() => {
    setManifestError(false);
  }, [filterKey]);

  useEffect(() => {
    if (!collectionIcons) return;

    let active = true;
    let result = searchBase;

    // Lazy-load Fuse.js only when there is a real (>= 2 char) search query,
    // matching Fuse's minMatchCharLength so a single character does not blank
    // the grid. Clear stale results immediately so the previous query's matches
    // don't linger while Fuse downloads / runs.
    if (query.trim().length >= 2) {
      setFiltered([]);
      import("@/lib/search").then(({ searchIcons }) => {
        if (!active) return;
        let searched = searchIcons(result, query);
        if (sortParam === "az") {
          searched = [...searched].sort((a, b) => a.title.localeCompare(b.title));
        } else if (sortParam === "za") {
          searched = [...searched].sort((a, b) => b.title.localeCompare(a.title));
        } else if (sortParam === "recent") {
          searched = [...searched].sort((a, b) => compareDateDesc(a.dateAdded, b.dateAdded));
        } else if (sortParam === "popular") {
          searched = sortByPopular(searched, collectionParam);
        }
        setFiltered(searched);
      }).catch((err: unknown) => {
        if (active) console.error("[HomeContent] Failed to load search module:", err);
      });
      return () => { active = false; };
    }

    // Sort
    if (sortParam === "az") {
      result = [...result].sort((a, b) => a.title.localeCompare(b.title));
    } else if (sortParam === "za") {
      result = [...result].sort((a, b) => b.title.localeCompare(a.title));
    } else if (sortParam === "recent") {
      result = [...result].sort((a, b) => compareDateDesc(a.dateAdded, b.dateAdded));
    } else if (sortParam === "popular") {
      result = sortByPopular(result, collectionParam);
    }

    setFiltered(result);
    return () => { active = false; };
  // filterKey captures all search/sort deps; searchBase carries the favorites +
  // category filtering; collectionIcons is retained for the early-return guard.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchBase, collectionIcons, filterKey]);

  const activeCount = collectionParam && collectionIcons
    ? collectionIcons.length
    : count;

  // Stable key for IconGrid so it remounts naturally when filters change,
  // resetting internal visibleCount without a secondary useEffect setState loop.
  const gridKey = filterKey;

  const sidebarContent = (
    <Sidebar
      categories={activeCategoryCounts}
      selectedCategory={categoryParam}
      onCategorySelect={handleCategorySelect}
      favoriteCount={favorites.length}
      showFavorites={favoritesParam}
      onToggleFavorites={handleToggleFavorites}
      collections={collections}
      selectedCollection={collectionParam}
      onCollectionSelect={handleCollectionSelect}
      onCategorySearchChange={handleCategorySearchChange}
      initialCategorySearch={catSearchParam}
      collapsed={collapsed}
      onToggleCollapsed={toggleCollapsed}
    />
  );

  return (
    <>
      {/* Desktop sidebar */}
      {sidebarContent}

      {/* Mobile sidebar Sheet */}
      <Sheet open={sidebarOpen} onOpenChange={setSidebarOpen}>
        <SheetContent side="left" className="w-64 p-0">
          <SheetTitle className="sr-only">{t("home.navigation")}</SheetTitle>
          <Sidebar
            mobile
            categories={activeCategoryCounts}
            selectedCategory={categoryParam}
            onCategorySelect={handleCategorySelect}
            favoriteCount={favorites.length}
            showFavorites={favoritesParam}
            onToggleFavorites={handleToggleFavorites}
            collections={collections}
            selectedCollection={collectionParam}
            onCollectionSelect={handleCollectionSelect}
            onCategorySearchChange={handleCategorySearchChange}
            initialCategorySearch={catSearchParam}
          />
        </SheetContent>
      </Sheet>

      {/* Main content area */}
      <div className={cn("transition-[padding] duration-200 ease-in-out", collapsed ? "md:ps-21" : "md:ps-59")}>
        {children ? (
          <div className="mx-auto max-w-7xl px-3 py-4 sm:px-4">{children}</div>
        ) : hero ? (
          /* Hero landing */
          <div className="mx-auto max-w-7xl px-3 py-4 sm:px-4">
            <HomeHero
              data={hero}
              markHexes={markHexes}
              count={count}
              collections={collections}
              defaultCollection={defaultCollection}
              onCategorySelect={(cat) => updateUrl({ category: cat })}
              onCollectionSelect={(col) => router.push(`/collection/${col}`)}
            />
          </div>
        ) : (
          /* Filtered view */
          <>
            {/* Mobile-only pinned recents row above the toolbar. Hides
                automatically when there are no recents. */}
            <div className="mx-auto max-w-7xl pt-2 lg:hidden">
              <MobileRecentsRow />
            </div>

            {/* Sticky toolbar - count + controls. Header is taller on
                mobile because the search occupies its own row, so the
                sticky offset bumps up at <sm. */}
            <div className="sticky top-12 z-20 border-b border-border/30 bg-background/98 lg:top-[3.75rem]">
              <div className="mx-auto flex max-w-7xl items-center gap-1.5 px-3 py-1.5 sm:gap-2 sm:px-4">
                {/* Count label */}
                <p className="flex-1 text-sm text-muted-foreground">
                  {manifestError ? (
                    <span className="text-destructive">{t("home.failedToLoad")}</span>
                  ) : !allIcons ? (
                    <span className="animate-pulse">{t("home.loading")}</span>
                  ) : favoritesParam
                    ? t("home.favCount", { count: filtered.length })
                    : filtered.length === activeCount
                      ? `${activeCount.toLocaleString()}`
                      : `${filtered.length.toLocaleString()}/${activeCount.toLocaleString()}`}
                  {categoryParam && (
                    <span className="ms-1 font-medium text-foreground">{categoryParam}</span>
                  )}
                </p>

                {/* View + Sort controls */}
                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    onClick={handleViewToggle}
                    className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                    aria-label={viewParam === "compact" ? t("home.comfortableView") : t("home.compactView")}
                  >
                    {viewParam === "compact" ? (
                      <Grid3X3 className="h-4 w-4" />
                    ) : (
                      <LayoutGrid className="h-4 w-4" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={handleSortCycle}
                    aria-label={t("home.sortBy", { label: sortLabel.toLowerCase() })}
                    className="flex h-8 items-center gap-1.5 rounded-lg px-2 text-xs font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                  >
                    <SortIcon className="h-4 w-4" aria-hidden="true" />
                    <span className="hidden sm:inline">{sortLabel}</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Active filter chips */}
            {(collectionParam || categoryParam || favoritesParam || query.trim()) && (
              <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-1.5 px-3 pt-2 sm:px-4">
                {collectionParam && (
                  <button
                    type="button"
                    onClick={() => (searchParams.get("collection") ? updateUrl({ collection: null }) : handleCollectionSelect(null))}
                    className="inline-flex items-center gap-1 rounded-full border border-orange-200/50 bg-orange-50/50 px-2.5 py-0.5 text-xs font-medium text-orange-600 transition-colors hover:bg-orange-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 dark:border-orange-500/20 dark:bg-orange-500/10 dark:text-orange-400"
                    aria-label={t("home.removeCollectionFilter")}
                  >
                    {collectionParam === "aws" ? "AWS" : collectionParam === "brands" ? t("home.brandsOnly") : collectionParam}
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                )}
                {categoryParam && (
                  <button
                    type="button"
                    onClick={handleClearCategory}
                    className="inline-flex items-center gap-1 rounded-full border border-border/40 bg-accent/50 px-2.5 py-0.5 text-xs font-medium text-foreground transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 dark:border-white/[0.06] dark:bg-white/[0.06]"
                    aria-label={t("home.removeCategoryFilter")}
                  >
                    {categoryParam}
                    <X className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
                  </button>
                )}
                {favoritesParam && (
                  <button
                    type="button"
                    onClick={handleToggleFavorites}
                    className="inline-flex items-center gap-1 rounded-full border border-red-200/50 bg-red-50/50 px-2.5 py-0.5 text-xs font-medium text-red-600 transition-colors hover:bg-red-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 dark:border-red-500/20 dark:bg-red-500/10 dark:text-red-400"
                    aria-label={t("home.removeFavoritesFilter")}
                  >
                    {t("home.favorites")}
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                )}
                {query.trim() && (
                  <button
                    type="button"
                    onClick={() => setGlobalQuery("")}
                    className="inline-flex items-center gap-1 rounded-full border border-border/40 bg-accent/50 px-2.5 py-0.5 text-xs font-medium text-foreground transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 dark:border-white/[0.06] dark:bg-white/[0.06]"
                    aria-label={t("home.removeSearchFilter")}
                  >
                    &ldquo;{query.trim()}&rdquo;
                    <X className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
                  </button>
                )}
                {query.trim() && !collectionParam && (
                  <button
                    type="button"
                    onClick={() => updateUrl({ collection: "brands" })}
                    className="inline-flex items-center rounded-full border border-dashed border-border px-2.5 py-0.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                  >
                    {t("home.brandsOnly")}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    // Route-derived collection/category filters can't be dropped
                    // by editing params, so navigate to the home grid. Keep the
                    // view preference, which is a display choice, not a filter.
                    setGlobalQuery("");
                    const view = searchParams.get("view");
                    router.push(view ? `/?view=${view}` : "/");
                  }}
                  className="rounded-sm text-[10px] text-muted-foreground/60 transition-colors hover:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                >
                  {t("home.clearAll")}
                </button>
              </div>
            )}

            {/* Featured callout — only on /category/google */}
            {defaultCategorySlug === "google" && (
              <div className="mx-auto mt-3 max-w-7xl px-3 sm:px-4">
                <Link
                  href="/category/google-2026"
                  className="group flex items-center justify-between gap-3 rounded-2xl border border-fuchsia-300/30 bg-gradient-to-r from-fuchsia-500/[0.06] via-orange-500/[0.05] to-amber-400/[0.06] p-4 transition-all hover:border-fuchsia-300/50 hover:from-fuchsia-500/[0.1] hover:via-orange-500/[0.08] hover:to-amber-400/[0.1] dark:border-fuchsia-500/[0.15] dark:from-fuchsia-500/[0.05] dark:via-orange-500/[0.04] dark:to-amber-400/[0.05] dark:hover:border-fuchsia-500/[0.3]"
                >
                  <div className="flex items-center gap-3">
                    <span className="rounded-full bg-gradient-to-r from-fuchsia-500/90 via-orange-500/90 to-amber-400/90 px-2 py-0.5 font-mono text-[10px] font-semibold uppercase leading-none tracking-wider text-white shadow-sm shadow-black/20">
                      {t("home.googleBanner.badge")}
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-foreground">
                        {t("home.googleBanner.title")}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {t("home.googleBanner.body")}
                      </p>
                    </div>
                  </div>
                  <span className="hidden shrink-0 items-center gap-1 rounded-full bg-foreground px-3 py-1.5 text-xs font-medium text-background transition-opacity group-hover:opacity-90 sm:inline-flex">
                    {t("home.googleBanner.cta")}
                    <ArrowDownAZ className="h-3.5 w-3.5 rotate-90" />
                  </span>
                </Link>
              </div>
            )}

            {/* Grid */}
            <div className="mx-auto max-w-7xl px-3 py-2 sm:px-4">
              {manifestError ? (
                <p className="py-24 text-center text-sm text-muted-foreground">
                  {t("home.failedToLoadRefresh")}
                </p>
              ) : !allIcons ? (
                <IconGridSkeleton count={24} className="py-4" />
              ) : (
                <IconGrid key={gridKey} icons={filtered} view={viewParam} />
              )}
            </div>
          </>
        )}
      </div>

      {/* First-visit onboarding hint */}
      <OnboardingHint />

      {/* Persistent help button */}
      <HelpFab iconCount={`${count.toLocaleString()}+`} />
    </>
  );
}
