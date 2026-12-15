"use client";

import type { ReactNode } from "react";
import { useIsImmersive } from "@/components/chrome-gate";
import { MobileShell } from "@/components/mobile/mobile-shell";

interface ShellSwitchProps {
  footer: ReactNode;
  children: ReactNode;
}

/** Wraps pages in the app shell and footer, or passes them through untouched on immersive routes. */
export function ShellSwitch({ footer, children }: Readonly<ShellSwitchProps>) {
  if (useIsImmersive()) return <main>{children}</main>;
  return (
    <MobileShell footer={footer}>
      <main className="min-h-[calc(100dvh-3rem)] lg:min-h-[calc(100dvh-3.75rem)]">{children}</main>
    </MobileShell>
  );
}
