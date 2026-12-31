import { CarbonAd } from "@/components/ads/carbon-ad";

/** A full-width row above a grid whose cards vary in height, where one ad cell would stretch its neighbours. */
export function AdBanner({ className = "mb-3" }: { className?: string }) {
  return (
    <div className={`${className} empty:hidden`}>
      <CarbonAd variant="strip" />
    </div>
  );
}
