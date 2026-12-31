"use client";

import { useRef, useSyncExternalStore } from "react";
import { useTheme } from "next-themes";
import { UiGlyph } from "@/components/ui-glyph";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useT } from "@/i18n/use-t";
import { revealTheme } from "@/lib/theme-reveal";
import { cn } from "@/lib/utils";

const noop = (): (() => void) => () => {};

/** Light, dark or follow the device. New visitors follow the device until they pick one. */
export function ThemeMenu({ className }: Readonly<{ className?: string }>) {
  const { t } = useT();
  const { theme, setTheme } = useTheme();
  // The stored choice is unknown on the server, so show the system icon until mounted.
  const mounted = useSyncExternalStore(noop, () => true, () => false);
  const trigger = useRef<HTMLButtonElement>(null);
  const current = mounted ? (theme ?? "system") : "system";
  const options = [
    { value: "light", label: t("header.themeLight"), icon: <UiGlyph name="sun" look="glass" className="size-[18px]" /> },
    { value: "dark", label: t("header.themeDark"), icon: <UiGlyph name="moon" look="glass" className="size-[18px]" /> },
    { value: "system", label: t("header.themeSystem"), icon: <UiGlyph name="monitor" look="glass" className="size-[18px]" /> },
  ];
  const active = options.find((o) => o.value === current) ?? options[2];

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={<Button ref={trigger} variant="ghost" size="icon" className={cn("h-9 w-9 shrink-0", className)} aria-label={`${t("header.toggleTheme")}: ${active.label}`} />}
      >
        {active.icon}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" sideOffset={8} className="w-auto rounded-2xl p-1.5">
        <DropdownMenuRadioGroup
          className="flex gap-1"
          value={current}
          onValueChange={(value) => revealTheme(trigger.current, () => setTheme(String(value)))}
        >
          {options.map((option) => (
            <DropdownMenuRadioItem
              key={option.value}
              value={option.value}
              showIndicator={false}
              className="min-w-16 flex-col justify-center gap-1.5 rounded-xl px-2 py-2.5 text-xs font-medium text-muted-foreground transition-colors data-checked:bg-muted data-checked:text-foreground"
            >
              <span className="[&_svg]:size-6">{option.icon}</span>
              {option.label}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
