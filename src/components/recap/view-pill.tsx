"use client";

import { useRecapViews } from "./use-recap-views";

/** A quiet count in the header: how many people have seen this recap. */
export function ViewPill() {
  const views = useRecapViews();
  return (
    <span className="hidden items-center gap-2 rounded-full border border-[var(--glass-line)] bg-[var(--glass)] px-3 py-1 text-xs text-[var(--ink)] backdrop-blur-xl sm:flex" aria-label={`${views.toLocaleString("en-US")} people have seen this recap`}>
      <span className="size-1.5 rounded-full bg-orange-500" />
      <span className="font-mono font-semibold tabular-nums">{views.toLocaleString("en-US")}</span>
      <span className="text-[var(--muted)]">seen</span>
    </span>
  );
}
