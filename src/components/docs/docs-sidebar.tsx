"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { DOCS_NAV, docsNavGroupKey, docsNavItemKey } from "@/lib/docs-nav";
import { useT } from "@/i18n/use-t";
import { CarbonAd } from "@/components/ads/carbon-ad";
import { DocsBrandIcon } from "@/components/docs/docs-nav-icon";
import { cn } from "@/lib/utils";

export function DocsSidebar() {
  const pathname = usePathname();
  const { t } = useT();

  return (
    <div
      // Precise offset clears the desktop header, which switches on at the
      // same md: breakpoint (see fix/tablet-foldable-breakpoint) - keep
      // these in sync if that breakpoint ever changes again.
      className="flex w-full shrink-0 flex-col gap-3 md:sticky md:top-[calc(4.25rem+var(--banner-h,0px)+1rem)] md:max-h-[calc(100vh-8rem-var(--banner-h,0px))] md:w-52 md:self-start"
    >
      <nav
        aria-label={t("docs.ui.navLabel", { defaultValue: "Docs navigation" })}
        className="hidden min-h-0 space-y-6 overflow-y-auto pe-2 pb-2 md:block"
      >
        {DOCS_NAV.map((group) => (
          <div key={group.title}>
            <p className="mb-1.5 px-2 text-[10px] font-semibold tracking-widest text-muted-foreground/60 uppercase">
              {t(docsNavGroupKey(group.title), { defaultValue: group.title })}
            </p>
            <div className="flex flex-col gap-0.5">
              {group.items.map((item) => {
                const isActive = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={cn(
                      "flex items-center gap-2.5 rounded-lg px-2 py-1.5 text-sm transition-colors",
                      isActive
                        ? "bg-accent font-medium text-accent-foreground dark:bg-white/[0.06]"
                        : "text-muted-foreground hover:bg-accent/60 hover:text-accent-foreground dark:hover:bg-white/[0.04]"
                    )}
                  >
                    {item.icon.kind === "brand" ? (
                      <DocsBrandIcon slug={item.icon.slug} className="h-4 w-4 shrink-0 opacity-80" />
                    ) : (
                      <item.icon.Icon className="h-4 w-4 shrink-0 opacity-80" aria-hidden="true" />
                    )}
                    <span className="truncate">{t(docsNavItemKey(item.href), { defaultValue: item.label })}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>
      {/* One instance for every width: pinned under the nav on desktop, above the page on mobile. */}
      <div className="mx-auto w-full max-w-xs shrink-0 empty:hidden md:max-w-none">
        <CarbonAd key={pathname} variant="card" />
      </div>
    </div>
  );
}
