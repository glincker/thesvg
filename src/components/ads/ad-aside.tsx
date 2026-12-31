import type { ReactNode } from "react";
import { CarbonAd } from "@/components/ads/carbon-ad";
import { cn } from "@/lib/utils";

/** A content block with the ad card beside it, stacked under it on small screens. Sticky, never stretched: blocks can be very tall. */
export function AdAside({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn("flex flex-col gap-3 md:flex-row md:items-start", className)}>
      <div className="min-w-0 flex-1">{children}</div>
      <div className="empty:hidden md:sticky md:top-24 md:w-52 md:shrink-0">
        <CarbonAd variant="card" />
      </div>
    </div>
  );
}
