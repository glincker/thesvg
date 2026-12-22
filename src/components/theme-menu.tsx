"use client";

import { useSyncExternalStore } from "react";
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
import { cn } from "@/lib/utils";

const noop = (): (() => void) => () => {};

/** Light, dark or follow the device. New visitors follow the device until they pick one. */
export function ThemeMenu({ className }: Readonly<{ className?: string }>) {
  const { t } = useT();
  const { theme, setTheme } = useTheme();
  // The stored choice is unknown on the server, so show the system icon until mounted.
  const mounted = useSyncExternalStore(noop, () => true, () => false);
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
        render={<Button variant="ghost" size="icon" className={cn("h-9 w-9 shrink-0", className)} aria-label={`${t("header.toggleTheme")}: ${active.label}`} />}
      >
        {active.icon}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-40">
        <DropdownMenuRadioGroup value={current} onValueChange={(value) => setTheme(String(value))}>
          {options.map((option) => (
            <DropdownMenuRadioItem key={option.value} value={option.value} className="gap-2">
              {option.icon}
              {option.label}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
