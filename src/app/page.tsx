import {
  getAllIcons,
  getCategoryCounts,
  getIconCount,
  getFormattedIconCount,
  getRecentlyAddedIcons,
  getCollections,
} from "@/lib/icons";
import { getHomeHeroData } from "@/lib/home-hero-data";
import { getMarkHexes } from "@/lib/mark-sample";
import { HomeContent } from "@/components/home-content";
import { JsonLd } from "@/components/json-ld";
import { BrowseSuspense } from "@/components/skeletons";

const count = getFormattedIconCount();

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      name: "theSVG",
      url: "https://thesvg.org",
      description: `Free, open-source library of ${count}+ brand SVG icons. Search, copy, and ship brand icons with npm packages, React components, CLI, CDN, and MCP server.`,
      potentialAction: {
        "@type": "SearchAction",
        target: {
          "@type": "EntryPoint",
          urlTemplate: "https://thesvg.org/?q={search_term_string}",
        },
        "query-input": "required name=search_term_string",
      },
    },
    {
      "@type": "SoftwareApplication",
      name: "theSVG",
      applicationCategory: "DeveloperApplication",
      operatingSystem: "Web",
      url: "https://thesvg.org",
      offers: {
        "@type": "Offer",
        price: "0",
        priceCurrency: "USD",
      },
      softwareVersion: "1.0",
      creator: {
        "@type": "Organization",
        name: "GLINCKER",
        url: "https://github.com/GLINCKER",
      },
    },
  ],
};

export default function Home() {
  const categoryCounts = getCategoryCounts();
  const iconCount = getIconCount();
  const collections = getCollections();

  return (
    <>
      <JsonLd data={jsonLd} />
      <BrowseSuspense>
        <HomeContent
          categoryCounts={categoryCounts}
          count={iconCount}
          heroData={getHomeHeroData(getAllIcons(), getRecentlyAddedIcons(12))}
          markHexes={getMarkHexes()}
          collections={collections}
        />
      </BrowseSuspense>
    </>
  );
}
