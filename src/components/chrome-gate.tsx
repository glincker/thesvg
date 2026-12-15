"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

/** Routes that render fullscreen with no navbar, sidebar, footer or floating prompts. */
const IMMERSIVE_PREFIXES = ["/recap"];

export function useIsImmersive(): boolean {
  const pathname = usePathname() ?? "";
  return IMMERSIVE_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
}

/** Renders its children (site chrome) everywhere except on immersive routes. */
export function ChromeGate({ children }: Readonly<{ children: ReactNode }>) {
  return useIsImmersive() ? null : <>{children}</>;
}
