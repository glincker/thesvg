import type { ReactNode } from "react";
import { CarbonAd } from "@/components/ads/carbon-ad";
import { cn } from "@/lib/utils";

/** A content block with the ad card beside it, stacked on small screens. Sticky, never stretched: blocks can be very tall.
 *  `adFirst` puts the card above the block on phones, in the DOM too so keyboard order matches what is on screen. */
export function AdAside({ children, className, adFirst = false }: { children: ReactNode; className?: string; adFirst?: boolean }) {
  // `order` only moves it to the right on wide screens; the DOM stays ad-first for phones.
  const card = (
    <div className={cn("empty:hidden md:sticky md:top-24 md:w-52 md:shrink-0", adFirst && "md:order-last")}>
      <CarbonAd variant="card" />
    </div>
  );
  return (
    <div className={cn("flex flex-col gap-3 md:flex-row md:items-start", className)}>
      {adFirst && card}
      <div className="min-w-0 md:flex-1">{children}</div>
      {!adFirst && card}
    </div>
  );
}
