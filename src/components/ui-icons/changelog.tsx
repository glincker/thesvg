"use client";

import { CarbonAd } from "@/components/ads/carbon-ad";
import { UiGlyph } from "@/components/ui-glyph";
import Link from "next/link";
import { GLYPHS, VIEW_SETS } from "@/lib/ui-icons/glyphs";
import { Glyph } from "./glyph";
import { useT } from "@/i18n/use-t";
import { useUi } from "./ui-state";

/** Every drop, newest first. The list is exactly what is out, so the numbers are always true. */
export function Changelog() {
  const ui = useUi();
  const { t } = useT();
  const released = VIEW_SETS.filter((s) => s.released).sort((a, b) => (b.releaseDate ?? "").localeCompare(a.releaseDate ?? ""));
  const total = released.reduce((n, s) => n + s.count, 0);
  const upcoming = VIEW_SETS.filter((s) => !s.released && s.releaseDate && s.id !== "backlog");
  return (
    // From lg the ad has its own sticky column; below that it follows the intro.
    <div className="mx-auto grid w-full max-w-[1000px] grid-cols-[minmax(0,1fr)] content-start gap-6 lg:max-w-[1256px] lg:grid-cols-[minmax(0,1fr)_14rem] lg:gap-x-8">
      <header className="min-w-0 lg:col-start-1">
        <h1 className="text-3xl font-bold tracking-tight">{t("uikit.nav.whatIsNew")}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{t("uikit.changelog.intro", { count: total })}</p>
      </header>
      <aside className="empty:hidden lg:sticky lg:top-20 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:self-start">
        <CarbonAd />
      </aside>
      <div className="flex min-w-0 flex-col gap-6 lg:col-start-1">
      {released.map((s) => {
        const items = GLYPHS.filter((g) => g.setId === s.id);
        return (
          <section key={s.id} className="rounded-3xl border bg-card/50 p-5">
            <div className="mb-3 flex flex-wrap items-center gap-3">
              <h2 className="text-lg font-semibold">{s.name}</h2>
              <span className="rounded-full border px-2.5 py-0.5 text-[0.75rem] text-muted-foreground">{t("uikit.category.count", { count: s.count })}</span>
              <span className="ms-auto inline-flex items-center gap-1.5 text-xs text-muted-foreground"><UiGlyph name="calendar" className="size-4" />{s.releaseDate}</span>
            </div>
            <div className="grid grid-cols-5 gap-2 sm:grid-cols-8 xl:grid-cols-10">
              {items.map((g) => (
                <Link key={g.slug} href={`/ui/${g.slug}`} title={g.slug} className="flex flex-col items-center gap-1.5 rounded-2xl border bg-background/40 p-2.5 transition-colors hover:border-foreground/25">
                  <Glyph nodes={g.nodes} variant={ui.variant} size={30} accent={ui.accent} className="text-foreground" />
                  <span className="w-full truncate text-center text-[0.75rem] text-muted-foreground">{g.slug}</span>
                </Link>
              ))}
            </div>
          </section>
        );
      })}
      {upcoming.length > 0 && (
        <p className="text-xs text-muted-foreground">{t("uikit.changelog.upcoming", { drops: upcoming.length, icons: upcoming.reduce((n, s) => n + s.count, 0) })}</p>
      )}
      </div>
    </div>
  );
}
