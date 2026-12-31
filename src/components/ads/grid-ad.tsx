import type { ReactNode } from "react";
import { CarbonAd } from "@/components/ads/carbon-ad";

// Second-to-last cell of a six-column row.
const GRID_AD_INDEX = 4;

/** The ad as one grid cell. A full row on phones, where a single cell is too narrow for it. */
export function GridAd() {
  return (
    <div key="ad" className="col-span-full min-w-0 empty:hidden sm:col-span-1">
      <CarbonAd variant="card" />
    </div>
  );
}

/** Inserted, not swapped in: every cell stays and the later ones shift along. The grid needs `grid-flow-dense`. */
export function withGridAd(cells: ReactNode[]): ReactNode[] {
  return [...cells.slice(0, GRID_AD_INDEX), <GridAd key="ad" />, ...cells.slice(GRID_AD_INDEX)];
}
