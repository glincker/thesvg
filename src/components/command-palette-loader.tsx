"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { useCommandPaletteStore } from "@/lib/stores/command-palette-store";

const CommandPalette = dynamic(() => import("@/components/command-palette").then((m) => m.CommandPalette), { ssr: false });

/** Owns the shortcut so the palette and its libraries download only when someone first opens it. */
export function CommandPaletteLoader() {
  const pathname = usePathname();
  const open = useCommandPaletteStore((s) => s.open);
  const setOpen = useCommandPaletteStore((s) => s.setOpen);
  const toggle = useCommandPaletteStore((s) => s.toggle);
  const [wanted, setWanted] = useState(false);
  // Set during render so the palette stays mounted after closing and can animate out.
  if (open && !wanted) setWanted(true);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        // The header search bar owns Cmd+K whenever it is on screen; the palette is the fallback for pages without one.
        const headerSearch = document.querySelector<HTMLInputElement>("input[data-global-search]");
        if (headerSearch && headerSearch.offsetParent !== null) return;
        e.preventDefault();
        toggle();
      }
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [toggle]);

  // Close on any route change so the dialog never lingers over the next page.
  useEffect(() => {
    setOpen(false);
  }, [pathname, setOpen]);

  return wanted ? <CommandPalette /> : null;
}
