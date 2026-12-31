import { isValidElement, type ReactNode } from "react";
import { withGridAd } from "@/components/ads/grid-ad";

/** `withGridAd` for lists: the ad gets a `display: contents` item so the list stays valid. */
export function withListGridAd(cells: ReactNode[], item: "li" | "div" = "li"): ReactNode[] {
  const Item = item;
  return withGridAd(cells).map((cell) =>
    isValidElement(cell) && cell.key === "ad" ? (
      <Item key="ad" role={item === "div" ? "listitem" : undefined} className="contents">
        {cell}
      </Item>
    ) : (
      cell
    ),
  );
}
