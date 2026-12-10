"use client";

import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { UiGlyph } from "@/components/ui-glyph";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { setLocale } from "@/i18n/config";
import { LOCALES, matchLocale, type LocaleCode } from "@/i18n/locales";
import { useT } from "@/i18n/use-t";

function Flag({ slug, className, round = false }: Readonly<{ slug: string; className: string; round?: boolean }>) {
  // Round flags in the list read as badges; the trigger keeps the wide flag.
  return <img src={`/icons/${slug}/${round ? "circle" : "default"}.svg`} alt="" width={round ? 28 : 24} height={round ? 28 : 18} className={className} />;
}

/** Language picker: a two-column grid of flag cards, using the library's own country flags. */
export function LanguageSwitcher() {
  const { t, locale } = useT();
  const current = LOCALES.find((l) => l.code === (matchLocale(locale) ?? "en")) ?? LOCALES[0];

  return (
    <DropdownMenu>
      <Tooltip>
        <TooltipTrigger
          render={
            <DropdownMenuTrigger
              render={
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-9 w-9 sm:h-8 sm:w-8"
                  aria-label={`${t("language.label")}: ${current.label}`}
                />
              }
            />
          }
        >
          <Flag slug={current.flag} className="h-4 w-5 rounded-[3px] object-cover" />
        </TooltipTrigger>
        <TooltipContent side="bottom">{current.label}</TooltipContent>
      </Tooltip>
      <DropdownMenuContent align="end" sideOffset={12} className="w-[26rem] max-w-[calc(100vw-1.5rem)] overflow-hidden rounded-2xl p-0 shadow-xl">
        <div className="flex items-center gap-2.5 border-b border-border/40 bg-muted/20 px-4 py-3 dark:border-white/[0.06] dark:bg-white/[0.02]">
          <span className="flex size-8 items-center justify-center rounded-lg border border-border/50 bg-background dark:border-white/[0.08]">
            <UiGlyph name="globe" className="size-4 text-muted-foreground" />
          </span>
          <div className="min-w-0 flex-1">
            <h3 className="text-sm font-semibold leading-tight text-foreground">{t("language.label")}</h3>
            <p className="text-xs text-muted-foreground">
              {t("language.count", { count: LOCALES.length, defaultValue: `${LOCALES.length} languages` })}
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-border/50 py-0.5 pr-2.5 pl-1 text-xs font-medium text-foreground dark:border-white/[0.08]">
            <Flag slug={current.flag} round className="size-4 rounded-full object-cover" />
            {current.label}
          </span>
        </div>
        <DropdownMenuRadioGroup
          aria-label={t("language.label")}
          className="grid grid-cols-2 gap-1 p-2"
          value={current.code}
          onValueChange={(v) => void setLocale(v as LocaleCode)}
        >
          {LOCALES.map((l) => (
            <DropdownMenuRadioItem
              key={l.code}
              value={l.code}
              showIndicator={false}
              className="group relative flex cursor-pointer items-center gap-3 rounded-xl border border-transparent px-2.5 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted/70 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring data-checked:border-orange-500/50 data-checked:bg-orange-500/10 data-checked:text-foreground"
            >
              <Flag slug={l.flag} round className="size-7 shrink-0 rounded-full object-cover shadow-sm ring-1 ring-foreground/10 transition-transform group-hover:scale-105" />
              <span className="min-w-0 flex-1">
                <span className="block truncate leading-tight">{l.label}</span>
                <span className="block font-mono text-[0.6875rem] tracking-wide text-muted-foreground/70 uppercase">{l.code}</span>
              </span>
              <UiGlyph name="check" className="size-4 shrink-0 text-orange-500 opacity-0 group-data-checked:opacity-100" />
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
        <a
          href="https://github.com/glincker/thesvg/issues/new?title=Language%20request"
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center justify-center gap-1.5 border-t border-border/40 bg-muted/20 px-3 py-2.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground dark:border-white/[0.06] dark:bg-white/[0.02]"
        >
          {t("language.request", { defaultValue: "Missing your language? Ask for it" })}
          <UiGlyph name="arrow-right" className="size-3.5" />
        </a>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
