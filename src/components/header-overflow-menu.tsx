"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { UiGlyph } from "@/components/ui-glyph";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useT } from "@/i18n/use-t";
import { COLLAPSE_AT, SHOW } from "@/components/header-collapse";
import { formatStarCountExact } from "@/lib/github-stars";
import { withUtm } from "@/lib/external-link";
import { trackStarCta } from "@/lib/track-star-cta";

const subscribe = (cb: () => void) => {
  window.addEventListener("resize", cb);
  return () => window.removeEventListener("resize", cb);
};

interface HeaderOverflowMenuProps {
  stars: number | null;
  showFigmaBadge: boolean;
}

/** Holds whatever the navbar has no room for at the current width, in the same order it collapses. */
export function HeaderOverflowMenu({ stars, showFigmaBadge }: Readonly<HeaderOverflowMenuProps>) {
  const { t } = useT();
  const label = t("header.moreAria", { defaultValue: "More links" });
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <button
            type="button"
            aria-label={label}
            title={label}
            className={`${SHOW.overflowTrigger} h-8 w-8 items-center justify-center rounded-lg border border-border/50 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring dark:border-white/[0.06]`}
          />
        }
      >
        <UiGlyph name="ellipsis" className="h-4 w-4" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" sideOffset={8} className="min-w-52">
        <OverflowItems stars={stars} showFigmaBadge={showFigmaBadge} />
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

// Mounts only while the menu is open, so reading the width here cannot cause a hydration mismatch.
function OverflowItems({ stars, showFigmaBadge }: Readonly<HeaderOverflowMenuProps>) {
  const { t } = useT();
  const width = useSyncExternalStore(subscribe, () => window.innerWidth, () => 0);
  const external = { target: "_blank", rel: "noopener noreferrer" } as const;
  const brandImg = (slug: string) => <img src={`/icons/${slug}/default.svg`} alt="" width={16} height={16} className="size-4" />;
  return (
    <>
      {width < COLLAPSE_AT.docs && (
        <DropdownMenuItem render={<Link href="/docs" aria-label={t("header.docsAria", { defaultValue: "Documentation" })} />}>
          <UiGlyph name="book-open" className="size-4" />
          {t("header.docs", { defaultValue: "Docs" })}
        </DropdownMenuItem>
      )}
      {width < COLLAPSE_AT.npm && (
        <DropdownMenuItem render={<Link href="/packages" aria-label={t("chrome.packages.aria")} />}>
          {brandImg("npm")}
          {t("header.packages", { defaultValue: "npm packages" })}
        </DropdownMenuItem>
      )}
      {width < COLLAPSE_AT.extensions && (
        <>
          <DropdownMenuItem render={<a href={withUtm("https://www.raycast.com/thegdsks/thesvg", "header")} {...external} aria-label="View on Raycast" />}>
            {brandImg("raycast")}
            Raycast
          </DropdownMenuItem>
          <DropdownMenuItem render={<a href={withUtm("https://www.figma.com/community/plugin/1612997159050367763", "header")} {...external} aria-label={showFigmaBadge ? "Open the Figma plugin (new)" : "Open the Figma plugin"} />}>
            {brandImg("figma")}
            Figma
            {showFigmaBadge && <span aria-hidden="true" className="ml-auto size-2 rounded-full bg-orange-500" />}
          </DropdownMenuItem>
          <DropdownMenuItem render={<a href={withUtm("https://marketplace.visualstudio.com/items?itemName=glincker.thesvg", "header")} {...external} aria-label="Install the VS Code extension" />}>
            {brandImg("visual-studio-code")}
            VS Code
          </DropdownMenuItem>
        </>
      )}
      {width < COLLAPSE_AT.star && (
        <DropdownMenuItem
          render={
            <a
              href={withUtm("https://github.com/GLINCKER/thesvg", "header")}
              {...external}
              onClick={() => trackStarCta("header", "clicked", stars)}
              aria-label={stars !== null ? `Star thesvg on GitHub, ${formatStarCountExact(stars)} stars` : "Star thesvg on GitHub"}
            />
          }
        >
          <img src="/icons/github/default.svg" alt="" width={16} height={16} className="size-4 dark:invert" />
          {t("header.star", { defaultValue: "Star" })}
          {stars !== null && (
            <span className="ml-auto inline-flex items-center gap-1 tabular-nums text-amber-600 dark:text-amber-300">
              <UiGlyph name="star" className="size-3.5 fill-current text-amber-500" aria-hidden="true" />
              {formatStarCountExact(stars)}
            </span>
          )}
        </DropdownMenuItem>
      )}
    </>
  );
}
