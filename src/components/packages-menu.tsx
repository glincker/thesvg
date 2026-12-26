"use client";

import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { UiGlyph } from "@/components/ui-glyph";
import Link from "next/link";
import { useState } from "react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { GROUP_TITLES, PACKAGES, type PackageEntry, npmUrl } from "@/lib/packages-list";
import { useT } from "@/i18n/use-t";
import { cn } from "@/lib/utils";
import { SHOW } from "@/components/header-collapse";

const SHOWN: PackageEntry["group"][] = ["brand", "ui", "flags"];
const FEATURED = "thesvg";

const MANAGERS = ["npm", "pnpm", "yarn", "bun"] as const;
type Manager = (typeof MANAGERS)[number];
const MANAGER_KEY = "thesvg:pkg-manager";

const ADD: Record<Manager, string> = { npm: "npm install", pnpm: "pnpm add", yarn: "yarn add", bun: "bun add" };
const RUN: Record<Manager, string> = { npm: "npx", pnpm: "pnpm dlx", yarn: "yarn dlx", bun: "bunx" };

function readSavedManager(): Manager {
  if (typeof window === "undefined") return "npm";
  try {
    const saved = window.localStorage.getItem(MANAGER_KEY);
    return saved && (MANAGERS as readonly string[]).includes(saved) ? (saved as Manager) : "npm";
  } catch {
    return "npm";
  }
}

const commandFor = (name: string, pm: Manager): string => (name === "@thesvg/cli" ? `${RUN[pm]} ${name}` : `${ADD[pm]} ${name}`);

// English package labels mapped to locale keys; framework names stay as-is.
const LABEL_KEYS: Record<string, string> = {
  "Everything in one": "everything",
  "Raw SVG data": "rawData",
  "Plain JavaScript": "plainJs",
  "Raw SVG files for CDN": "cdnFiles",
  "Raw files and manifest": "rawManifest",
  "Country and region flags": "flags",
  "Command line": "cli",
  "MCP server": "mcp",
};

// Framework packages show that framework's own logo from the library; the rest get a glyph.
const FRAMEWORK_LOGO: Record<string, string> = {
  React: "react",
  Vue: "vue",
  Svelte: "svelte",
  "React Native": "react",
  Solid: "solidjs",
  Preact: "preact",
  Astro: "astro",
  "Plain JavaScript": "javascript",
  "Raw SVG files for CDN": "jsdelivr",
};

const GROUP_GLYPH: Record<PackageEntry["group"], "shapes" | "layout-grid" | "flag" | "layers"> = {
  brand: "shapes",
  ui: "layout-grid",
  flags: "flag",
  tools: "layers",
};

const size = (g: PackageEntry["group"]): number => PACKAGES.filter((p) => p.group === g).length;

/** Two columns with the lead group first in the first one; the other groups are placed to even out the heights. */
function splitColumns(lead: PackageEntry["group"]): PackageEntry["group"][][] {
  const rest = SHOWN.filter((g) => g !== lead);
  let best: PackageEntry["group"][][] = [[lead, ...rest], []];
  let bestGap = Infinity;
  for (let mask = 0; mask < 1 << rest.length; mask++) {
    const first = [lead, ...rest.filter((_, i) => mask & (1 << i))];
    const second = rest.filter((_, i) => !(mask & (1 << i)));
    const gap = Math.abs(first.reduce((n, g) => n + size(g), 0) - second.reduce((n, g) => n + size(g), 0));
    if (gap < bestGap && second.length > 0) {
      best = [first, second];
      bestGap = gap;
    }
  }
  return best;
}

function PackageMark({ pkg }: { pkg: PackageEntry }) {
  const logo = FRAMEWORK_LOGO[pkg.label];
  return (
    <span className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-border/50 bg-muted/40 dark:border-white/[0.06] dark:bg-white/[0.03]">
      {logo ? (
        <img src={`/icons/${logo}/default.svg`} alt="" width={18} height={18} className="size-[18px] object-contain" />
      ) : (
        <UiGlyph name={GROUP_GLYPH[pkg.group]} className="size-4 text-muted-foreground" />
      )}
    </span>
  );
}

/** Header menu for the npm packages. The group for the section you are in comes first; two columns keep it all in view. */
export function PackagesMenu({ lead }: { lead: PackageEntry["group"] }) {
  const { t } = useT();
  const [copied, setCopied] = useState<string | null>(null);
  // The dropdown body only mounts when opened, so reading storage here cannot cause a hydration mismatch.
  const [pm, setPm] = useState<Manager>(readSavedManager);
  const columns = splitColumns(lead);
  const featured = PACKAGES.find((p) => p.name === FEATURED);

  const choose = (next: Manager) => {
    setPm(next);
    try {
      window.localStorage.setItem(MANAGER_KEY, next);
    } catch {
      // Not persisting is harmless.
    }
  };

  const copy = async (name: string) => {
    try {
      await navigator.clipboard.writeText(commandFor(name, pm));
      setCopied(name);
      window.setTimeout(() => setCopied(null), 1400);
    } catch {
      setCopied(null);
    }
  };

  const labelOf = (p: PackageEntry): string => (LABEL_KEYS[p.label] ? t(`chrome.packages.label.${LABEL_KEYS[p.label]}`) : p.label);

  return (
    <DropdownMenu>
      <Tooltip>
        <TooltipTrigger
          render={
            <DropdownMenuTrigger
              render={
                <button
                  type="button"
                  aria-label={t("chrome.packages.aria")}
                  className={cn("h-8 items-center gap-1 rounded-lg border border-border/50 px-1.5 text-muted-foreground transition-all hover:border-[#cb3837]/30 hover:bg-[#cb3837]/5 hover:text-[#cb3837] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring dark:border-white/[0.06] dark:hover:border-[#cb3837]/30", SHOW.npm)}
                />
              }
            />
          }
        >
          <img src="/icons/npm/default.svg" alt="" width={18} height={18} className="h-[18px] w-[18px]" />
          <UiGlyph name="chevron-down" className="h-3.5 w-3.5 opacity-60" />
        </TooltipTrigger>
        <TooltipContent side="bottom">{t("chrome.packages.aria")}</TooltipContent>
      </Tooltip>
      <DropdownMenuContent align="end" sideOffset={8} className="w-[min(44rem,calc(100vw-2rem))] overflow-hidden p-0">
        {/* Header: what this is, and the package manager the copied commands use. */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/40 bg-muted/20 px-4 py-3 dark:border-white/[0.06] dark:bg-white/[0.02]">
          <div className="flex items-center gap-2.5">
            <span className="flex size-8 items-center justify-center rounded-lg bg-[#cb3837]/10">
              <img src="/icons/npm/default.svg" alt="" width={18} height={18} className="size-[18px]" />
            </span>
            <div>
              <p className="text-sm font-semibold leading-tight text-foreground">{t("chrome.packages.title", { defaultValue: "Install thesvg" })}</p>
              <p className="text-xs text-muted-foreground">{t("chrome.packages.subtitle", { defaultValue: "Pick a package, click to copy the command." })}</p>
            </div>
          </div>
          <div role="group" aria-label={t("chrome.packages.managerAria", { defaultValue: "Package manager" })} className="inline-flex rounded-lg border border-border/50 bg-background p-0.5 dark:border-white/[0.08]">
            {MANAGERS.map((m) => (
              <button
                key={m}
                type="button"
                aria-pressed={pm === m}
                onClick={() => choose(m)}
                className={cn(
                  "h-7 rounded-md px-2.5 font-mono text-xs transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  pm === m ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground",
                )}
              >
                {m}
              </button>
            ))}
          </div>
        </div>

        <div className="max-h-[70vh] overflow-y-auto">
          {/* Featured: the one-package install most people want. */}
          {featured && (
            <div className="px-3 pt-3">
              <button
                type="button"
                onClick={() => copy(featured.name)}
                aria-label={t("chrome.packages.copyAria", { name: featured.name })}
                className="group flex w-full items-center gap-3 rounded-xl border border-orange-500/25 bg-orange-500/[0.06] px-3 py-2.5 text-start transition-colors outline-none hover:border-orange-500/45 hover:bg-orange-500/10 focus-visible:ring-2 focus-visible:ring-ring"
              >
                <img src="/icon.svg" alt="" width={28} height={28} className="size-7 shrink-0 dark:hidden" />
                <img src="/icon-dark.svg" alt="" width={28} height={28} className="hidden size-7 shrink-0 dark:block" />
                <span className="min-w-0 flex-1">
                  <span className="block text-xs font-medium text-orange-600 dark:text-orange-400">{t("chrome.packages.recommended", { defaultValue: "Recommended" })}</span>
                  <code className="block truncate font-mono text-sm text-foreground">{commandFor(featured.name, pm)}</code>
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-md bg-background/70 px-2 py-1 text-xs font-medium text-foreground dark:bg-white/[0.06]">
                  {copied === featured.name ? (
                    <>
                      <UiGlyph name="check" className="size-3.5 text-emerald-500" />
                      {t("chrome.packages.copied", { defaultValue: "Copied" })}
                    </>
                  ) : (
                    <>
                      <UiGlyph name="copy" className="size-3.5" />
                      {t("chrome.packages.copy", { defaultValue: "Copy" })}
                    </>
                  )}
                </span>
              </button>
            </div>
          )}

          <div className="grid gap-x-3 p-3 sm:grid-cols-2">
            {columns.map((col, ci) => (
              <div key={ci} className="min-w-0">
                {col.map((g, gi) => (
                  <div key={g} className={cn(gi > 0 && "mt-4")}>
                    <div className="flex items-center gap-2 px-1.5 pb-1.5">
                      <UiGlyph name={GROUP_GLYPH[g]} className="size-3.5 text-muted-foreground/70" />
                      <p className="text-[0.75rem] font-semibold uppercase tracking-wider text-muted-foreground/80">
                        {t(`chrome.packages.group.${g}`, { defaultValue: GROUP_TITLES[g] })}
                      </p>
                      <span className="rounded-full bg-muted/60 px-1.5 text-[0.6875rem] tabular-nums text-muted-foreground dark:bg-white/[0.05]">{size(g)}</span>
                      <span className="h-px flex-1 bg-border/50 dark:bg-white/[0.06]" />
                    </div>
                    {PACKAGES.filter((p) => p.group === g && p.name !== FEATURED).map((p) => (
                      <div key={p.name} className="group flex items-center gap-1 rounded-lg transition-colors focus-within:bg-accent/60 hover:bg-accent/60">
                        <button
                          type="button"
                          onClick={() => copy(p.name)}
                          aria-label={t("chrome.packages.copyAria", { name: p.name })}
                          className="flex min-w-0 flex-1 items-center gap-2.5 rounded-lg px-1.5 py-1.5 text-start outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        >
                          <PackageMark pkg={p} />
                          <span className="min-w-0 flex-1">
                            <span className="block truncate font-mono text-xs text-foreground">{p.name}</span>
                            <span className="block truncate text-[0.75rem] text-muted-foreground">{labelOf(p)}</span>
                          </span>
                          {copied === p.name ? (
                            <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-500">
                              <UiGlyph name="check" className="size-4" />
                              {t("chrome.packages.copied", { defaultValue: "Copied" })}
                            </span>
                          ) : (
                            <UiGlyph name="copy" className="size-4 text-muted-foreground/60 transition-colors group-hover:text-foreground" />
                          )}
                        </button>
                        <a
                          href={npmUrl(p.name)}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={t("chrome.packages.openAria", { name: p.name })}
                          title={t("chrome.packages.openTitle")}
                          className="me-1 inline-flex size-8 shrink-0 items-center justify-center rounded-md text-muted-foreground/60 outline-none transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
                        >
                          <UiGlyph name="external-link" className="size-4" />
                        </a>
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>

        <p role="status" aria-live="polite" className="sr-only">
          {copied ? t("chrome.packages.copiedStatus", { name: copied }) : ""}
        </p>
        <Link
          href="/packages"
          className="flex items-center justify-center gap-1.5 border-t border-border/40 bg-muted/20 px-3 py-2.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground dark:border-white/[0.06] dark:bg-white/[0.02]"
        >
          {t("chrome.packages.all")}
          <UiGlyph name="arrow-right" className="size-3.5" />
        </Link>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
