"use client";

import { useCallback, useEffect, useId, useMemo, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useT } from "@/i18n/use-t";
import { LanguageSwitcher } from "@/components/language-switcher";
import { capture } from "@/lib/analytics";
import { usePathname, useRouter } from "next/navigation";
import { UiGlyph } from "@/components/ui-glyph";
import { LayoutGrid } from "@/components/own-icons";
import { BrandLockup } from "@/components/brand-lockup";
import { LogoMorph, ModeSwitch } from "@/components/ui-icons/mode-switch";
import { PackagesMenu } from "@/components/packages-menu";
import { SearchGroups } from "@/components/search/search-groups";
import { NavFlagsPill } from "@/components/nav-flags-pill";
import { SHOW } from "@/components/header-collapse";
import { HeaderOverflowMenu } from "@/components/header-overflow-menu";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import type { Glyph } from "@/lib/ui-icons/glyphs";
import { rankTiered } from "@/lib/ui-icons/search";
import { searchableOf } from "@/lib/ui-icons/searchable";
import { formatStarCount, formatStarCountExact } from "@/lib/github-stars";
import { useGithubStars } from "@/lib/hooks/use-github-stars";
import { trackStarCta } from "@/lib/track-star-cta";
import { useTheme } from "next-themes";
import { DisplayMenu } from "@/components/display-menu";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { useSidebarStore } from "@/lib/stores/sidebar-store";
import { useSearchStore } from "@/lib/stores/search-store";
import { useRecentsStore } from "@/lib/stores/recents-store";
import type { Collection, IconEntry } from "@/lib/icons";
import { COLLECTIONS_LIST, COLLECTIONS_META } from "@/lib/collections-meta";
import { getIconsBySlugMap, loadIconsManifest } from "@/lib/icons-manifest";
import { useIconSearch } from "@/lib/hooks/use-icon-search";
import { searchDocs } from "@/lib/docs-search-index";
import { cn } from "@/lib/utils";
import { withUtm } from "@/lib/external-link";

// Collections whose chip icon is the real brand logo, so it keeps its own colors.
const LOGO_SCOPES: ReadonlySet<string> = new Set(["aws", "azure", "gcp", "k8s", "flags"]);

const PLACEHOLDER_BRANDS = ["GitHub", "Stripe", "Figma", "Docker", "AWS Lambda", "Azure Functions", "BigQuery", "Vercel", "React", "Tailwind CSS"];

function SubmitButton() {
  const { t } = useT();
  return (
    <Link href="/submit" className="group/submit relative" aria-label={t("header.submitAria")}>
      <span className="relative inline-flex h-9 items-center gap-1.5 overflow-hidden rounded-lg bg-gradient-to-b from-orange-400 to-orange-600 px-3 text-xs font-semibold text-white shadow-[0_1px_3px_rgba(0,0,0,0.2),inset_0_1px_0_rgba(255,255,255,0.2)] transition-all duration-200 hover:from-orange-400 hover:to-orange-500 hover:shadow-[0_3px_12px_rgba(249,115,22,0.4),inset_0_1px_0_rgba(255,255,255,0.25)] active:scale-[0.97] active:shadow-[0_0px_1px_rgba(0,0,0,0.3),inset_0_2px_4px_rgba(0,0,0,0.1)] sm:h-8 sm:px-2.5 min-[1055px]:px-3.5">
        {/* Shimmer */}
        <span className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/15 to-transparent transition-transform duration-700 group-hover/submit:translate-x-full" />
        <UiGlyph name="plus" className="relative h-5 w-5 transition-transform duration-200 group-hover/submit:rotate-90 sm:h-4 sm:w-4" />
        <span className="relative hidden min-[1055px]:inline">{t("nav.submitIcon")}</span>
      </span>
    </Link>
  );
}

const FIGMA_BADGE_EXPIRES_AT = Date.UTC(2026, 5, 3);

interface HeaderProps {
  /**
   * Per-collection icon counts, computed server-side in layout.tsx (source
   * of truth: icons.json). Passed in as a prop so this client component
   * never needs a runtime import of the full icon dataset.
   */
  collectionCounts: { name: Collection; count: number }[];
  /** Repo star count fetched at build time; refreshed in the browser. */
  githubStars?: number | null;
}

export function Header({ collectionCounts, githubStars = null }: HeaderProps) {
  const { t } = useT();
  const stars = useGithubStars(githubStars);
  useEffect(() => {
    trackStarCta("header", "viewed", stars);
    // Once per session; the first render already has the build-time count.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const { theme, setTheme } = useTheme();
  const showFigmaBadge = useSyncExternalStore(
    () => () => {},
    () => Date.now() < FIGMA_BADGE_EXPIRES_AT,
    // Server renders it off so an expired badge never flashes in the static HTML.
    () => false,
  );
  const toggleSidebar = useSidebarStore((s) => s.toggle);
  const query = useSearchStore((s) => s.query);
  const setQuery = useSearchStore((s) => s.setQuery);
  const recentSearches = useRecentsStore((s) => s.searched);
  const recentViewed = useRecentsStore((s) => s.viewed);
  const clearViewed = useRecentsStore((s) => s.clearViewed);
  const clearSearched = useRecentsStore((s) => s.clearSearched);
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  const inputRef = useRef<HTMLInputElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  // React useId gives us SSR-safe, collision-free ARIA ids. Hardcoded
  // strings break if the Header ever renders twice (e.g. a mobile sheet
  // mirror) and confuse screen readers when ids overlap.
  const listboxId = useId();
  const activeOptionId = useId();
  const isMac = useSyncExternalStore(
    () => () => {},
    () => navigator.userAgent.includes("Mac"),
    () => false,
  );
  const prefersReducedMotion = useSyncExternalStore(
    (cb) => {
      const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
      mq.addEventListener("change", cb);
      return () => mq.removeEventListener("change", cb);
    },
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    () => false,
  );
  const [focused, setFocused] = useState(false);
  const [selectedIdx, setSelectedIdx] = useState(-1);

  // ⚡ Bolt: Pre-compute a Map for collection counts to replace O(N*M) array.find calls
  // inside the render loop with O(1) map.get lookups.
  const collectionCountMap = useMemo(() => {
    const map = new Map<string, number>();
    for (let i = 0; i < collectionCounts.length; i++) {
      map.set(collectionCounts[i].name, collectionCounts[i].count);
    }
    return map;
  }, [collectionCounts]);

  const activeCollection =
    searchParams.get("collection") ||
    (pathname.startsWith("/collection/") ? pathname.split("/")[2] : null);
  // Only a known collection narrows the search; anything else in the URL is ignored.
  const scope = activeCollection && activeCollection in COLLECTIONS_META ? activeCollection : null;

  // Narrow (or widen) the search to one collection. Lives in the `collection` URL param, which the
  // home grid already filters on, so the dropdown and the page always agree.
  function changeScope(next: string | null) {
    const params = new URLSearchParams(searchParams.toString());
    if (next) params.set("collection", next);
    else params.delete("collection");
    if (query.trim()) params.set("q", query.trim());
    const qs = params.toString();
    router.push(qs ? `/?${qs}` : "/", { scroll: false });
  }

  // Typewriter placeholder. Writes straight to the input so each keystroke
  // does not re-render the whole header (it ticks every 40-80ms).
  const animatePlaceholder = !(query || focused || prefersReducedMotion || pathname.startsWith("/ui"));
  useEffect(() => {
    const input = inputRef.current;
    if (!animatePlaceholder || !input) return;
    let brandIdx = 0;
    let chars = 0;
    let deleting = false;
    let timer: ReturnType<typeof setTimeout>;
    const tick = () => {
      const brand = PLACEHOLDER_BRANDS[brandIdx];
      let delay = deleting ? 40 : 80;
      if (!deleting && chars < brand.length) {
        chars += 1;
      } else if (!deleting) {
        deleting = true;
        delay = 1500;
      } else if (chars > 0) {
        chars -= 1;
      } else {
        deleting = false;
        brandIdx = (brandIdx + 1) % PLACEHOLDER_BRANDS.length;
      }
      input.placeholder = t("header.searchPlaceholder", { brand: PLACEHOLDER_BRANDS[brandIdx].slice(0, chars) });
      timer = setTimeout(tick, delay);
    };
    timer = setTimeout(tick, 80);
    return () => clearTimeout(timer);
  }, [animatePlaceholder, t]);

  const dynamicPlaceholder = pathname.startsWith("/ui") ? "Search UI icons..." : query || focused
    ? "Search icons..."
    : t("header.searchPlaceholder", { brand: PLACEHOLDER_BRANDS[0] });

  const isHome = pathname === "/";
  const isUi = pathname.startsWith("/ui");
  const isFlags = pathname.startsWith("/collection/flags") || pathname.startsWith("/icon/flag-") || pathname.startsWith("/docs/flags");

  // Shared search hook (also used by the mobile sheet) so ranking, debounce,
  // and analytics stay in one place. `isLoading` gates the empty state below
  // so the dropdown never claims "No icons match" while a search is still in
  // flight (manifest fetch + Fuse build).
  const {
    results: suggestions,
    total: totalMatches,
    flags: flagHits,
    flagTotal,
    isLoading: searchLoading,
    error: searchError,
  } = useIconSearch({ query, source: "header", limit: pathname.startsWith("/ui") ? 4 : 7, splitFlags: true, flagLimit: 4, collection: scope });
  const [recentViewedIcons, setRecentViewedIcons] = useState<IconEntry[]>([]);
  const hasQuery = query.trim().length >= 2;
  const docsMatches = useMemo(() => searchDocs(query), [query]);
  // The page lists every result, so on the UI pages the modal is a jump list of the best few. Elsewhere it shows a few more and links to all.
  // UI glyphs are not part of any brand collection, so a collection scope hides them.
  const uiActive = hasQuery && !scope;
  // The glyph registry is large, so it loads on the first search that needs it instead of with every page.
  const [glyphs, setGlyphs] = useState<Glyph[] | null>(null);
  useEffect(() => {
    if (!uiActive || glyphs) return;
    let live = true;
    void import("@/lib/ui-icons/glyphs").then((m) => { if (live) setGlyphs(m.GLYPHS); });
    return () => { live = false; };
  }, [uiActive, glyphs]);
  const uiRanked = useMemo(() => (uiActive && glyphs ? rankTiered(query.trim().toLowerCase(), glyphs, searchableOf) : { best: [], related: [] }), [uiActive, glyphs, query]);
  const uiAll = useMemo(() => [...uiRanked.best, ...uiRanked.related], [uiRanked]);
  const uiShown = (uiRanked.best.length > 0 ? uiRanked.best : uiAll).slice(0, pathname.startsWith("/ui") ? 4 : 3);
  // One flat list in on-screen order (current section first) so the arrow keys walk both groups.
  const flat = useMemo(() => {
    const b = suggestions.map((icon) => ({ kind: "brand" as const, slug: icon.slug }));
    const u = uiShown.map((g) => ({ kind: "ui" as const, slug: g.slug }));
    // Flags always come last, so they never move brand icons down the arrow-key order.
    const f = flagHits.map((icon) => ({ kind: "brand" as const, slug: icon.slug }));
    return pathname.startsWith("/ui") ? [...u, ...b, ...f] : [...b, ...u, ...f];
  }, [suggestions, uiShown, flagHits, pathname]);
  const showDropdown = focused;

  // Keep the dropdown mounted briefly after showDropdown flips false so it
  // can fade/scale out instead of vanishing instantly. Cheap (one timeout,
  // opacity/transform only), not a real unmount-animation library. Mounting
  // is adjusted directly during render (React's documented pattern for
  // syncing derived state without an extra effect-triggered render);
  // unmounting is the only part that needs a real effect, since it must
  // wait out a timer.
  const [dropdownMounted, setDropdownMounted] = useState(showDropdown);
  const [prevShowDropdown, setPrevShowDropdown] = useState(showDropdown);
  if (showDropdown !== prevShowDropdown) {
    setPrevShowDropdown(showDropdown);
    if (showDropdown) setDropdownMounted(true);
  }
  useEffect(() => {
    if (showDropdown) return;
    const id = window.setTimeout(() => setDropdownMounted(false), 150);
    return () => window.clearTimeout(id);
  }, [showDropdown]);

  // Resolve recently viewed slugs to IconEntry on first focus so we can
  // render thumbnails in the dropdown. Manifest is the same one loaded
  // when typing, so a returning visitor often gets it from cache.
  useEffect(() => {
    if (!focused || recentViewed.length === 0) return;
    let active = true;
    loadIconsManifest()
      .then(() => {
        if (!active) return;
        const bySlug = getIconsBySlugMap();
        const resolved = recentViewed
          .map((r) => bySlug.get(r.slug))
          .filter((i): i is IconEntry => Boolean(i));
        setRecentViewedIcons(resolved);
      })
      .catch(() => {
        // Manifest failure is non-fatal — recents simply won't render
      });
    return () => {
      active = false;
    };
  }, [focused, recentViewed]);

  const hasRecents = recentViewedIcons.length > 0 || recentSearches.length > 0;

  // Close dropdown on click outside
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(e.target as Node) &&
        inputRef.current &&
        !inputRef.current.contains(e.target as Node)
      ) {
        setFocused(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      // Cmd or Ctrl+K focuses this search box, the one the shortcut hint sits in; the palette is only the fallback.
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k" && inputRef.current && inputRef.current.offsetParent !== null) {
        e.preventDefault();
        inputRef.current.focus();
        inputRef.current.select();
        setFocused(true);
        return;
      }
      if (e.key === "Escape") {
        inputRef.current?.blur();
        setFocused(false);
        if (isHome) setQuery("");
      }
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isHome, setQuery]);

  const navigateToIcon = useCallback(
    (slug: string) => {
      setFocused(false);
      inputRef.current?.blur();
      router.push(`/icon/${slug}`);
    },
    [router]
  );

  const navigateToUi = useCallback(
    (slug: string) => {
      setFocused(false);
      inputRef.current?.blur();
      router.push(`/ui/${slug}`);
    },
    [router],
  );

  function handleSearchChange(value: string) {
    setQuery(value);
    // Drop any keyboard highlight so a stale index can't point past the new
    // result set once it resolves.
    setSelectedIdx(-1);
    // In the UI section the same query filters UI icons in place, so typing never leaves it.
    if (!isHome && !pathname.startsWith("/ui")) {
      router.push(`/?q=${encodeURIComponent(value)}`);
    }
  }

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (showDropdown && hasQuery && selectedIdx >= 0 && selectedIdx < flat.length) {
      const hit = flat[selectedIdx];
      if (hit.kind === "ui") navigateToUi(hit.slug);
      else navigateToIcon(hit.slug);
      return;
    }
    setFocused(false);
    if (!isHome && !pathname.startsWith("/ui") && query) {
      router.push(`/?q=${encodeURIComponent(query)}`);
    }
  }

  function handleKeyNav(e: React.KeyboardEvent) {
    if (!showDropdown) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setSelectedIdx((prev) => (prev < flat.length - 1 ? prev + 1 : 0));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setSelectedIdx((prev) => (prev > 0 ? prev - 1 : flat.length - 1));
    }
  }

  return (
    <header
      className="sticky top-[var(--banner-h,0px)] z-50 hidden w-full px-2 pt-2 pb-0 sm:px-3 sm:pt-2.5 md:block"
      style={{ paddingTop: "max(0.5rem, env(safe-area-inset-top))" }}
    >
      <div className="mx-auto max-w-[1800px] transform-gpu rounded-2xl border border-black/[0.06] bg-background/97 shadow-[0_4px_24px_-4px_rgba(0,0,0,0.08),0_0_0_1px_rgba(0,0,0,0.03)] dark:border-white/[0.08] dark:bg-black/90 dark:shadow-[0_4px_24px_-4px_rgba(0,0,0,0.5),0_0_0_1px_rgba(255,255,255,0.05)]">
        {/* On mobile (<sm) the row wraps and the search drops to a second
            row using `order-last`, so phones like Realme/iPhone SE get a
            true full-width input instead of being squeezed between Submit
            and the icon cluster. On sm+ the layout returns to one row with
            the search as `flex-1`. */}
        <div className="flex flex-wrap items-center gap-2 px-2.5 py-2 sm:h-12 sm:flex-nowrap sm:gap-3 sm:py-0 sm:px-4">
          {/* Left: menu + logo */}
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <Button
              variant="ghost"
              size="icon"
              className="h-11 w-11 md:hidden"
              onClick={toggleSidebar}
              aria-label={t("header.toggleMenu")}
            >
              <UiGlyph name="menu" className="h-6 w-6" />
            </Button>

            <BrandLockup
              size="md"
              homeLabel={t("header.home")}
              utmSource="header"
              textClassName="hidden sm:flex"
              bylineClassName={SHOW.byline}
              mark={<LogoMorph mode={isUi ? "ui" : "brand"} className="h-9 w-9 rounded-lg transition-transform duration-200 group-hover/logo:scale-105" />}
            />
            <ModeSwitch mode={isUi ? "ui" : "brand"} labelClassName={SHOW.labels} className="ml-1 hidden sm:grid" onChange={(m) => router.push(m === "ui" ? "/ui" : "/")} />
          </div>

          {/* Collection switcher. "brands" is excluded - the logo already
              links home to the all-brands view. Lower-traffic collections
              (community, auth-badges) move into the "More" dropdown instead
              of their own pills, so the row doesn't get crowded. */}
          <nav className={cn("hidden shrink-0 items-center gap-0.5", isUi ? "" : "md:flex")} aria-label="Icon collections">
            {COLLECTIONS_LIST.filter(
              (meta) => !["brands", "community", "auth-badges"].includes(meta.id)
            ).map((meta) => {
              const href = `/collection/${meta.id}`;
              const isActive = activeCollection === meta.id;
              const Icon = meta.icon;
              if (meta.id === "flags") return <NavFlagsPill key={meta.id} active={isActive} label={meta.shortLabel} labelClassName={SHOW.labels} />;
              return (
                <Link
                  key={meta.id}
                  href={href}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 max-[1999px]:hidden",
                    isActive
                      ? "bg-foreground text-background shadow-sm"
                      : "text-muted-foreground hover:bg-accent hover:text-foreground"
                  )}
                  aria-current={isActive ? "page" : undefined}
                >
                  <Icon className={cn("h-3.5 w-3.5", isActive ? meta.color : "opacity-60")} />
                  {meta.shortLabel}
                </Link>
              );
            })}

            <DropdownMenu>
              <DropdownMenuTrigger className="inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-medium text-muted-foreground transition-all hover:bg-accent hover:text-foreground max-[1999px]:hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2">
                More
                <UiGlyph name="chevron-down" className="h-3.5 w-3.5 opacity-60" />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start">
                <DropdownMenuGroup>
                  {COLLECTIONS_LIST.filter((meta) => ["community", "auth-badges"].includes(meta.id)).map(
                    (meta) => {
                      const Icon = meta.icon;
                      return (
                        <DropdownMenuItem
                          key={meta.id}
                          render={<Link href={`/collection/${meta.id}`} />}
                        >
                          <Icon className={cn("h-3.5 w-3.5", meta.color)} />
                          {meta.shortLabel}
                        </DropdownMenuItem>
                      );
                    }
                  )}
                </DropdownMenuGroup>
              </DropdownMenuContent>
            </DropdownMenu>
          </nav>

          {/* Center: search with dropdown. On mobile the form takes the
              full row (`order-last w-full`) so the input is never narrower
              than ~310px on a 360px device. On sm+ it reverts to `flex-1`
              with the historical `max-w-xl` centering. */}
          <form
            onSubmit={handleSearchSubmit}
            className="relative order-last w-full basis-full sm:order-none sm:w-auto sm:min-w-0 sm:flex-1 sm:basis-auto md:min-w-[160px] xl:min-w-[260px]"
          >
            <div className="relative w-full sm:mx-auto sm:max-w-2xl">
              <UiGlyph name="search" className="absolute top-1/2 left-3 h-4.5 w-4.5 -translate-y-1/2 text-muted-foreground" />
              <input
                ref={inputRef}
                data-global-search
                type="text"
                value={query}
                onChange={(e) => handleSearchChange(e.target.value)}
                onFocus={() => setFocused(true)}
                onKeyDown={handleKeyNav}
                placeholder={dynamicPlaceholder}
                /* text-base (16px) on mobile prevents iOS auto-zoom on
                   focus; sm+ keeps the historical 14px. */
                className={cn(
                  "h-11 w-full rounded-xl border border-border bg-muted/40 pr-12 pl-9 text-base shadow-sm outline-none transition-all placeholder:text-muted-foreground/50 focus:border-primary/40 focus:bg-background focus:shadow-[0_2px_12px_-2px_rgba(0,0,0,0.08)] focus:ring-1 focus:ring-ring/30 sm:h-9 sm:pr-16 sm:text-sm dark:border-white/[0.08] dark:bg-white/[0.04] dark:focus:border-white/[0.15] dark:focus:bg-white/[0.06] dark:focus:shadow-[0_2px_12px_-2px_rgba(0,0,0,0.3)]",
                  scope && "2xl:pr-56",
                )}
                aria-label={t("header.searchIcons")}
                role="combobox"
                aria-expanded={showDropdown}
                aria-controls={listboxId}
                aria-autocomplete="list"
                aria-activedescendant={
                  hasQuery && selectedIdx >= 0
                    ? `${activeOptionId}-${selectedIdx}`
                    : undefined
                }
                maxLength={100}
              />
              <div className="absolute top-1/2 right-2.5 flex -translate-y-1/2 items-center gap-1">
                {scope && (
                  <button
                    type="button"
                    onClick={() => changeScope(null)}
                    className="hidden max-w-[11rem] items-center gap-1 rounded-lg bg-orange-500/15 px-2 py-1 text-[11px] font-medium text-foreground ring-1 ring-orange-500/40 transition-colors hover:bg-orange-500/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring 2xl:inline-flex"
                    aria-label={`Searching in ${COLLECTIONS_META[scope as keyof typeof COLLECTIONS_META].label}. Clear collection filter`}
                  >
                    <span className="truncate">in {COLLECTIONS_META[scope as keyof typeof COLLECTIONS_META].heroLabel}</span>
                    <UiGlyph name="x" className="h-3 w-3 shrink-0" />
                  </button>
                )}
                {query && (
                  <button
                    type="button"
                    onClick={() => { setQuery(""); setFocused(false); }}
                    className="flex h-5 w-5 items-center justify-center rounded text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                    aria-label={t("header.clearSearch")}
                  >
                    <UiGlyph name="x" className="h-3.5 w-3.5" />
                  </button>
                )}
                <kbd className="hidden rounded border border-border/40 bg-muted/50 px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground/50 sm:inline-block dark:border-white/[0.06]">
                  {isMac ? "\u2318K" : "^K"}
                </kbd>
              </div>
            </div>

            {/* Search dropdown - spans the input on mobile, wider than the
                input itself on sm+ for a more spacious, lifted panel.
                Stays mounted ~150ms past showDropdown=false so it can fade
                out instead of vanishing instantly. */}
            {dropdownMounted && (
              <div
                ref={dropdownRef}
                id={listboxId}
                className={`fixed inset-x-0 top-[calc(var(--banner-h,0px)+4.25rem)] z-50 mx-auto w-[980px] max-w-[calc(100vw-1.5rem)] origin-top overflow-hidden rounded-2xl border border-border/60 bg-background shadow-[0_24px_64px_-16px_rgba(0,0,0,0.3),0_8px_24px_-8px_rgba(0,0,0,0.15)] transition-all duration-150 dark:border-white/[0.12] dark:bg-[#0f0f10] dark:shadow-[0_24px_64px_-16px_rgba(0,0,0,0.75),0_8px_24px_-8px_rgba(0,0,0,0.5)] ${
                  showDropdown ? "animate-dropdown-in" : "translate-y-1 scale-[0.98] opacity-0"
                }`}
                role="listbox"
              >
                <div
                  role="presentation"
                  className="flex flex-wrap items-center gap-1.5 border-b border-border/30 px-3 py-2.5 dark:border-white/[0.06]"
                  onMouseDown={(e) => e.preventDefault()}
                >
                  <span className="mr-1 text-[11px] font-medium text-muted-foreground">{t("header.searchIn")}</span>
                  {[{ id: null, label: t("header.all"), Icon: LayoutGrid, color: "text-orange-500", logo: false }, ...COLLECTIONS_LIST.map((m) => ({ id: m.id as string, label: m.heroLabel, Icon: m.icon, color: m.color, logo: LOGO_SCOPES.has(m.id) }))].map((chip) => {
                    const on = (scope ?? null) === chip.id;
                    return (
                      <button
                        key={chip.id ?? "all"}
                        type="button"
                        aria-pressed={on}
                        onClick={() => changeScope(chip.id)}
                        className={cn(
                          "inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                          on
                            ? "border-orange-500/40 bg-orange-500/15 text-foreground"
                            : "border-transparent text-muted-foreground hover:bg-accent hover:text-foreground dark:hover:bg-white/[0.06]",
                        )}
                      >
                        <chip.Icon className={cn("h-4 w-4 shrink-0", !chip.logo && (on ? chip.color : "text-muted-foreground"))} />
                        {chip.label}
                      </button>
                    );
                  })}
                </div>
                {hasQuery ? (
                  <>
                  <SearchGroups
                    primary={isUi ? "ui" : "brand"}
                    brands={suggestions}
                    brandTotal={totalMatches}
                    brandTitle={scope ? COLLECTIONS_META[scope as keyof typeof COLLECTIONS_META].heroLabel : undefined}
                    scope={scope}
                    flags={flagHits}
                    flagTotal={flagTotal}
                    uiGlyphs={uiShown}
                    uiTotal={uiAll.length}
                    query={query}
                    loading={searchLoading}
                    error={Boolean(searchError)}
                    selectedIdx={selectedIdx}
                    optionId={activeOptionId}
                    onHover={setSelectedIdx}
                    onPickBrand={navigateToIcon}
                    onPickUi={navigateToUi}
                    onClose={() => setFocused(false)}
                  />
                  {docsMatches.length > 0 && (
                    <div className="mx-2 mb-2 mt-1 rounded-2xl border border-border/40 bg-muted/25 p-1.5 dark:border-white/[0.07] dark:bg-white/[0.025]">
                      <p className="px-2 py-1 text-[0.75rem] font-medium uppercase tracking-wider text-muted-foreground/60">
                        Docs
                      </p>
                      {docsMatches.slice(0, 3).map((entry) => (
                        <Link
                          key={entry.url}
                          href={entry.url}
                          onClick={() => setFocused(false)}
                          className="flex items-center gap-2.5 rounded-lg px-2 py-2 text-left transition-all duration-150 hover:translate-x-0.5 hover:bg-accent/50"
                        >
                          <UiGlyph name="book-open" className="h-5 w-5 shrink-0 text-muted-foreground/60" />
                          <span className="min-w-0 flex-1 truncate text-sm text-foreground">{entry.title}</span>
                          <UiGlyph name="arrow-right" className="h-3.5 w-3.5 shrink-0 text-muted-foreground/30" />
                        </Link>
                      ))}
                    </div>
                  )}
                  </>
                ) : (
                  /* Quick links when focused with no query */
                  <div className="px-2 py-2">
                    {hasRecents && (
                      <>
                        <div className="flex items-center justify-between px-2 py-1">
                          <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground/50">
                            Recent
                          </p>
                          <button
                            type="button"
                            onMouseDown={(e) => {
                              e.preventDefault();
                              clearViewed();
                              clearSearched();
                              setRecentViewedIcons([]);
                            }}
                            className="text-[10px] text-muted-foreground/40 transition-colors hover:text-muted-foreground"
                          >
                            Clear
                          </button>
                        </div>
                        {recentViewedIcons.length > 0 && (
                          <div className="flex flex-wrap gap-1.5 px-2 pb-1.5">
                            {recentViewedIcons.slice(0, 8).map((icon) => (
                              <button
                                key={icon.slug}
                                type="button"
                                onMouseDown={(e) => {
                                  e.preventDefault();
                                  capture("recents_clicked", {
                                    kind: "viewed",
                                    slug: icon.slug,
                                    source: "header_dropdown",
                                  });
                                  navigateToIcon(icon.slug);
                                }}
                                className="group/recent flex items-center gap-1.5 rounded-md border border-border/40 bg-muted/30 px-1.5 py-1 transition-all hover:border-foreground/20 hover:bg-accent dark:border-white/[0.06] dark:bg-white/[0.03] dark:hover:border-white/[0.15]"
                                title={icon.title}
                                aria-label={`Open ${icon.title}`}
                              >
                                <img
                                  src={icon.variants.default}
                                  alt=""
                                  className="h-4 w-4 shrink-0 object-contain"
                                />
                                <span className="max-w-[88px] truncate text-[11px] text-muted-foreground transition-colors group-hover/recent:text-foreground">
                                  {icon.title}
                                </span>
                              </button>
                            ))}
                          </div>
                        )}
                        {recentSearches.length > 0 && (
                          <div className="flex flex-wrap gap-1 px-2 pb-1.5">
                            {recentSearches.slice(0, 5).map((r) => (
                              <button
                                key={r.query}
                                type="button"
                                onMouseDown={(e) => {
                                  // mousedown so it fires before the input blur
                                  e.preventDefault();
                                  capture("recents_clicked", {
                                    kind: "searched",
                                    query: r.query,
                                    source: "header_dropdown",
                                  });
                                  setQuery(r.query);
                                  inputRef.current?.focus();
                                }}
                                className="inline-flex items-center gap-1 rounded-full border border-border/30 bg-muted/30 px-2 py-0.5 text-[11px] text-muted-foreground transition-colors hover:border-foreground/20 hover:bg-accent hover:text-foreground dark:border-white/[0.06] dark:bg-white/[0.03] dark:hover:border-white/[0.15]"
                              >
                                <UiGlyph name="search" className="h-3 w-3" />
                                {r.query}
                              </button>
                            ))}
                          </div>
                        )}
                        <div className="my-1.5 h-px bg-border/30 dark:bg-white/[0.04]" />
                      </>
                    )}
                    <p className="px-2 py-1 text-[10px] font-medium uppercase tracking-wider text-muted-foreground/50">
                      Quick access
                    </p>
                    {COLLECTIONS_LIST.map((meta) => {
                      const count = collectionCountMap.get(meta.id) ?? 0;
                      return (
                        <Link
                          key={meta.id}
                          href={`/collection/${meta.id}`}
                          onClick={() => setFocused(false)}
                          className="group flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left transition-all duration-150 hover:translate-x-0.5 hover:bg-accent/50"
                        >
                          <meta.icon className={`h-4 w-4 shrink-0 ${meta.color}`} />
                          <span className="flex-1 text-sm font-medium text-foreground">{meta.label}</span>
                          <span className="text-[10px] text-muted-foreground/50">{count.toLocaleString()}</span>
                          <UiGlyph name="arrow-right" className="h-3.5 w-3.5 text-muted-foreground/30" />
                        </Link>
                      );
                    })}

                    <div className="my-1.5 h-px bg-border/30 dark:bg-white/[0.04]" />

                    <p className="px-2 py-1 text-[10px] font-medium uppercase tracking-wider text-muted-foreground/50">
                      Pages
                    </p>
                    {[
                      { href: "/docs", icon: "book-open", label: t("header.docsGuides") },
                      { href: "/extensions", icon: "package", label: t("header.extensionsIntegrations") },
                      { href: "/blog", icon: "file-text", label: t("header.blogUpdates") },
                      { href: "/submit", icon: "sparkles", label: t("header.submitAnIcon") },
                    ].map((item) => (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={() => setFocused(false)}
                        className="group flex w-full items-center gap-3 rounded-lg px-2 py-1.5 text-left transition-all duration-150 hover:translate-x-0.5 hover:bg-accent/50"
                      >
                        <UiGlyph name={item.icon} className="h-4 w-4 text-muted-foreground/60" />
                        <span className="flex-1 text-xs text-muted-foreground hover:text-foreground">{item.label}</span>
                        <UiGlyph name="arrow-right" className="h-3.5 w-3.5 text-muted-foreground/20" />
                      </Link>
                    ))}

                    <div className="my-1.5 h-px bg-border/30 dark:bg-white/[0.04]" />

                    <p className="px-2 py-1 text-[10px] text-muted-foreground/40">
                      Try: &ldquo;lambda&rdquo; &ldquo;stripe&rdquo; &ldquo;compute&rdquo; &ldquo;react&rdquo;
                    </p>
                  </div>
                )}
                <div className="hidden border-t border-border/30 px-3 py-1.5 sm:block dark:border-white/[0.04]">
                  <p className="text-[10px] text-muted-foreground/50">
                    <kbd className="rounded border border-border/30 px-1 font-mono dark:border-white/[0.06]">&uarr;&darr;</kbd>{" "}
                    navigate{" "}
                    <kbd className="rounded border border-border/30 px-1 font-mono dark:border-white/[0.06]">&crarr;</kbd>{" "}
                    select{" "}
                    <kbd className="rounded border border-border/30 px-1 font-mono dark:border-white/[0.06]">esc</kbd>{" "}
                    close
                  </p>
                </div>
              </div>
            )}
          </form>

          {/* Right: actions. On mobile we keep only Submit + GitHub +
              theme toggle so the top row stays slim and the search row
              below can claim the full width. */}
          <div className="ml-auto flex shrink-0 items-center gap-0.5 rounded-xl border bg-background/50 px-1.5 py-1 sm:ml-0 sm:gap-1">
            <Link
              href="/docs"
              className={cn(
                "h-8 items-center gap-1.5 rounded-lg border border-border/50 px-2.5 text-xs font-medium text-muted-foreground transition-all duration-200 hover:border-foreground/20 hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring dark:border-white/[0.08] dark:hover:border-white/20 dark:hover:bg-white/[0.06]",
                pathname.startsWith("/docs") && "border-foreground/20 bg-accent text-foreground dark:border-white/20 dark:bg-white/[0.06]",
                SHOW.docs,
              )}
            >
              <UiGlyph name="book-open" className="h-4 w-4" />
              {t("header.docs", { defaultValue: "Docs" })}
            </Link>

            <SubmitButton />

            <div className="ml-1 flex items-center gap-0.5 border-l border-border/60 pl-2 sm:gap-1">
              <HeaderOverflowMenu stars={stars} showFigmaBadge={showFigmaBadge} />
              <PackagesMenu lead={isUi ? "ui" : isFlags ? "flags" : "brand"} />
              <Tooltip>
                <TooltipTrigger
                  render={
                    <a
                      href={withUtm("https://www.raycast.com/thegdsks/thesvg", "header")}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label="View on Raycast"
                      className="hidden h-8 w-8 items-center justify-center rounded-lg border border-border/50 text-muted-foreground transition-all hover:border-[#FF6363]/30 hover:bg-[#FF6363]/5 hover:text-[#FF6363] min-[1390px]:inline-flex dark:border-white/[0.06] dark:hover:border-[#FF6363]/30"
                    />
                  }
                >
                  <img
                    src="/icons/raycast/default.svg"
                    alt=""
                    width={16}
                    height={16}
                    className="h-4 w-4"
                  />
                </TooltipTrigger>
                <TooltipContent side="bottom">Raycast extension</TooltipContent>
              </Tooltip>
              <Tooltip>
                <TooltipTrigger
                  render={
                    <a
                      href={withUtm("https://www.figma.com/community/plugin/1612997159050367763", "header")}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={showFigmaBadge ? "Open the Figma plugin (new)" : "Open the Figma plugin"}
                      className="relative hidden h-8 w-8 items-center justify-center rounded-lg border border-border/50 text-muted-foreground transition-all hover:border-[#F24E1E]/40 hover:bg-[#F24E1E]/5 hover:text-[#F24E1E] min-[1390px]:inline-flex dark:border-white/[0.06] dark:hover:border-[#F24E1E]/40"
                    />
                  }
                >
                  <img
                    src="/icons/figma/default.svg"
                    alt=""
                    width={16}
                    height={16}
                    className="h-4 w-4"
                  />
                  {showFigmaBadge && (
                    <span
                      aria-hidden="true"
                      className="absolute -top-0.5 -right-0.5 flex h-2 w-2"
                    >
                      <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-orange-500/60 opacity-75" />
                      <span className="relative inline-flex h-2 w-2 rounded-full bg-orange-500" />
                    </span>
                  )}
                </TooltipTrigger>
                <TooltipContent side="bottom">{showFigmaBadge ? "Figma plugin (new)" : "Figma plugin"}</TooltipContent>
              </Tooltip>
              <Tooltip>
                <TooltipTrigger
                  render={
                    <a
                      href={withUtm("https://marketplace.visualstudio.com/items?itemName=glincker.thesvg", "header")}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label="Install the VS Code extension"
                      className="hidden h-8 w-8 items-center justify-center rounded-lg border border-border/50 text-muted-foreground transition-all hover:border-[#007ACC]/30 hover:bg-[#007ACC]/5 hover:text-[#007ACC] min-[1390px]:inline-flex dark:border-white/[0.06] dark:hover:border-[#007ACC]/30"
                    />
                  }
                >
                  <img
                    src="/icons/visual-studio-code/default.svg"
                    alt=""
                    width={16}
                    height={16}
                    className="h-4 w-4"
                  />
                </TooltipTrigger>
                <TooltipContent side="bottom">VS Code extension</TooltipContent>
              </Tooltip>
              <Tooltip>
                <TooltipTrigger
                  render={
                    <a
                      href={withUtm("https://github.com/GLINCKER/thesvg", "header")}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => trackStarCta("header", "clicked", stars)}
                      aria-label={stars !== null ? `Star thesvg on GitHub, ${stars} stars` : "Star thesvg on GitHub"}
                      className={cn(
                      "group/star h-9 items-center overflow-hidden rounded-lg border border-amber-500/40 bg-amber-500/[0.07] text-xs font-semibold text-foreground shadow-sm shadow-amber-500/10 transition-[transform,opacity,border-color,background-color] duration-200 hover:-translate-y-px hover:border-amber-500/80 hover:bg-amber-500/[0.14] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background active:translate-y-0 motion-reduce:transition-none motion-reduce:hover:translate-y-0 dark:border-amber-400/35 dark:bg-amber-400/[0.08] dark:hover:border-amber-400/70 dark:hover:bg-amber-400/[0.14]",
                      SHOW.star,
                      )}
                    />
                  }
                >
                  <span className="inline-flex h-full items-center gap-1.5 px-2.5">
                    <img
                      src="/icons/github/default.svg"
                      alt=""
                      width={16}
                      height={16}
                      className="h-4 w-4 dark:invert"
                    />
                    {t("header.star", { defaultValue: "Star" })}
                  </span>
                  {stars !== null && (
                    <span className={cn("h-full items-center gap-1 border-l border-amber-500/30 bg-amber-500/[0.14] px-2 tabular-nums text-amber-700 dark:border-amber-400/25 dark:bg-amber-400/[0.12] dark:text-amber-300", SHOW.starCount)}>
                      <UiGlyph name="star" className="h-3.5 w-3.5 fill-current text-amber-500 transition-transform duration-200 group-hover/star:scale-125 group-focus-visible/star:scale-125 motion-reduce:transition-none motion-reduce:group-hover/star:scale-100" aria-hidden="true" />
                      {formatStarCount(stars)}
                    </span>
                  )}
                </TooltipTrigger>
                <TooltipContent side="bottom">
                  {stars !== null
                    ? t("header.starsTooltip", { value: formatStarCountExact(stars), defaultValue: "{{value}} stars on GitHub" })
                    : "Star thesvg on GitHub"}
                </TooltipContent>
              </Tooltip>
              <DisplayMenu />
              <LanguageSwitcher />
              <Tooltip>
                <TooltipTrigger
                  render={
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-9 w-9 text-muted-foreground hover:text-foreground sm:h-8 sm:w-8"
                      onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
                      aria-label={t("header.toggleTheme")}
                    />
                  }
                >
                  <UiGlyph name="sun" look="outline" className="h-[18px] w-[18px] scale-100 rotate-0 text-current transition-transform dark:scale-0 dark:-rotate-90" />
                  <UiGlyph name="moon" look="outline" className="absolute h-[18px] w-[18px] scale-0 rotate-90 text-current transition-transform dark:scale-100 dark:rotate-0" />
                </TooltipTrigger>
                <TooltipContent side="bottom">
                  {theme === "dark" ? t("header.switchToLight", { defaultValue: "Switch to light mode" }) : t("header.switchToDark", { defaultValue: "Switch to dark mode" })}
                </TooltipContent>
              </Tooltip>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
