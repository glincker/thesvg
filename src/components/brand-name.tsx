import type { ReactNode } from "react";

/** Renders "theSVG" the way the logo does: SVG in brand orange, always capitalised. */
export function BrandName() {
  return (
    <>
      the<span className="text-orange-500">SVG</span>
    </>
  );
}

/** Replaces every "theSVG" in a string with the orange-SVG version. */
export function withBrand(text: string): ReactNode {
  const parts = text.split("theSVG");
  return parts.flatMap((part, i) => (i === 0 ? [part] : [<BrandName key={i} />, part]));
}
