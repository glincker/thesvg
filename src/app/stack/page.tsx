import type { Metadata } from "next";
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
    <div className="md:pl-58">
      <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6">
        <div className="mb-8">
          <h1 className="mb-2 text-2xl font-bold tracking-tight">{TITLE}</h1>
          <p className="text-sm leading-relaxed text-muted-foreground">{DESCRIPTION}</p>
        </div>
        <StackFinder />
      </div>
    </div>
  );
}
