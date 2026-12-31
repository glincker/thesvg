import type { Metadata } from "next";
import { CarbonAd } from "@/components/ads/carbon-ad";
import { StackFinder } from "./stack-finder";

const TITLE = "Paste your stack";
const DESCRIPTION =
  "Paste a package.json or a list of tools and get every matching brand logo, ready to copy as markdown, HTML or React imports.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  openGraph: {
    title: `${TITLE} | theSVG`,
    description: DESCRIPTION,
    url: "https://thesvg.org/stack",
    siteName: "theSVG",
    images: [{ url: "/og-image.png", width: 1200, height: 630, alt: "theSVG - The Open SVG Brand Library" }],
  },
  twitter: { card: "summary_large_image", title: `${TITLE} | theSVG`, description: DESCRIPTION, images: ["/og-image.png"] },
  alternates: { canonical: "https://thesvg.org/stack" },
};

export default function StackPage() {
  return (
    <div className="md:ps-58">
      <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6">
        <div className="mb-8">
          <h1 className="mb-2 text-2xl font-bold tracking-tight">{TITLE}</h1>
          <p className="text-sm leading-relaxed text-muted-foreground">{DESCRIPTION}</p>
        </div>
        <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
          <div className="min-w-0 flex-1">
            <StackFinder />
          </div>
          <aside className="w-full max-w-sm empty:hidden lg:sticky lg:top-20 lg:w-56 lg:shrink-0">
            <CarbonAd variant="card" />
          </aside>
        </div>
      </div>
    </div>
  );
}
