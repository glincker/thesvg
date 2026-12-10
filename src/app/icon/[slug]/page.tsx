import { Suspense } from "react";
import { variantCdnUrl } from "@/lib/variant-url";
import { JsonLd } from "@/components/json-ld";
import { notFound } from "next/navigation";
import { getAllIcons, getIconBySlug, getIconsByCategory, getCategoryCounts } from "@/lib/icons";
import { IconPageClient } from "@/components/icons/icon-page-client";
import { categoryUrl } from "@/lib/categories";
import { getFamilyMembers, getFamilySlugFor, pickFamilySiblings } from "@/lib/families";
import type { Metadata } from "next";
import IconLoading from "./loading";
import { ProvenancePanel } from "@/components/icons/detail/provenance-panel";
import { FlagFacts } from "@/components/flags/flag-facts";
import { FlagPalette } from "@/components/flags/flag-palette";
import { flagSeo, getFlagBySlug } from "@/lib/flag-seo";

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateStaticParams() {
  const icons = getAllIcons();
  return icons.map((icon) => ({ slug: icon.slug }));
}

export const dynamicParams = false;


// Map our string licenses to canonical URLs so structured data passes
// Google's "Invalid URL in field 'license'" check.
const LICENSE_URLS: Record<string, string> = {
  "CC0-1.0": "https://creativecommons.org/publicdomain/zero/1.0/",
  "MIT": "https://spdx.org/licenses/MIT.html",
  "CC-BY-ND-2.0": "https://creativecommons.org/licenses/by-nd/2.0/",
  "CC-BY-ND-4.0": "https://creativecommons.org/licenses/by-nd/4.0/",
  "CC-BY-4.0": "https://creativecommons.org/licenses/by/4.0/",
  "CC-BY-3.0": "https://creativecommons.org/licenses/by/3.0/",
  "CC-BY-2.5": "https://creativecommons.org/licenses/by/2.5/",
  "CC-BY-SA-4.0": "https://creativecommons.org/licenses/by-sa/4.0/",
  "CC-BY-SA-3.0": "https://creativecommons.org/licenses/by-sa/3.0/",
  "CC-BY-SA-2.5": "https://creativecommons.org/licenses/by-sa/2.5/",
  "CC-BY-SA-2.0": "https://creativecommons.org/licenses/by-sa/2.0/",
  "CC-BY-NC-4.0": "https://creativecommons.org/licenses/by-nc/4.0/",
  "CC-BY-NC-SA-4.0": "https://creativecommons.org/licenses/by-nc-sa/4.0/",
  "CC-BY-NC-SA-3.0": "https://creativecommons.org/licenses/by-nc-sa/3.0/",
  "CC-BY-NC-ND-4.0": "https://creativecommons.org/licenses/by-nc-nd/4.0/",
  "Apache-2.0": "https://spdx.org/licenses/Apache-2.0.html",
  "GPL-2.0": "https://spdx.org/licenses/GPL-2.0-only.html",
  "GPL-2.0-only": "https://spdx.org/licenses/GPL-2.0-only.html",
  "GPL-2.0-or-later": "https://spdx.org/licenses/GPL-2.0-or-later.html",
  "GPL-3.0": "https://spdx.org/licenses/GPL-3.0-only.html",
  "GPL-3.0-only": "https://spdx.org/licenses/GPL-3.0-only.html",
  "GPL-3.0-or-later": "https://spdx.org/licenses/GPL-3.0-or-later.html",
  "LGPL-2.1": "https://spdx.org/licenses/LGPL-2.1-only.html",
  "LGPL-3.0": "https://spdx.org/licenses/LGPL-3.0-only.html",
  "AGPL-3.0": "https://spdx.org/licenses/AGPL-3.0-only.html",
  "AGPL-3.0-only": "https://spdx.org/licenses/AGPL-3.0-only.html",
  "AGPL-3.0-or-later": "https://spdx.org/licenses/AGPL-3.0-or-later.html",
  "MPL-2.0": "https://spdx.org/licenses/MPL-2.0.html",
  "BSD-2-Clause": "https://spdx.org/licenses/BSD-2-Clause.html",
  "BSD-3-Clause": "https://spdx.org/licenses/BSD-3-Clause.html",
  "Unlicense": "https://spdx.org/licenses/Unlicense.html",
  "PD": "https://creativecommons.org/publicdomain/mark/1.0/",
  "brand-use": "https://thesvg.org/legal#trademark",
  "Fair Use": "https://thesvg.org/legal#fair-use",
  "Fair use": "https://thesvg.org/legal#fair-use",
  "Custom": "https://thesvg.org/legal",
  "Proprietary": "https://thesvg.org/legal#trademark",
  "Trademark": "https://thesvg.org/legal#trademark",
  "Unknown": "https://thesvg.org/legal",
  "TODO": "https://thesvg.org/legal",
};

function licenseToUrl(license: string | undefined): string {
  if (!license) return "https://thesvg.org/legal";
  return LICENSE_URLS[license] || "https://thesvg.org/legal";
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const icon = getIconBySlug(slug);
  if (!icon) return {};
  const flag = icon.collection === "flags" ? getFlagBySlug(slug) : undefined;

  const variantCount = Object.values(icon.variants).filter(Boolean).length;
  const variantNames = Object.keys(icon.variants)
    .filter((k) => icon.variants[k as keyof typeof icon.variants])
    .map((k) => k === "default" ? "color" : k);
  const categoryList = icon.categories.join(", ");

  const collectionText =
    icon.collection === "aws"
      ? " Part of the AWS Architecture icon collection."
      : icon.collection === "azure"
        ? " Part of the Azure Services icon collection."
        : icon.collection === "gcp"
          ? " Part of the Google Cloud icon collection."
          : "";

  const description =
    `Download the official ${icon.title} SVG icon for free. ` +
    `${variantCount} variant${variantCount !== 1 ? "s" : ""} (${variantNames.join(", ")})` +
    (categoryList ? ` in ${categoryList}` : "") +
    ". Copy as SVG, JSX, Vue, CDN link, or Data URI. Export PNG at 32-512px. " +
    `Use the ${icon.title} logo in React, Vue, or via jsDelivr CDN. Open-source brand icon library.` +
    collectionText;

  const seo = flag ? flagSeo(flag) : null;
  const title = seo?.title ?? `${icon.title} SVG Icon - Free Download | Official Logo SVG | theSVG`;

  // One shared card: a rendered image per icon pushed the export past the Pages size limit.
  const previewImage = { url: "/og-icon.png", width: 1200, height: 630, alt: "theSVG, free brand SVG icons" };

  return {
    title,
    description: seo?.description ?? description,
    keywords: seo ? seo.keywords : [
      icon.title,
      icon.slug,
      ...icon.aliases,
      ...icon.categories,
      `${icon.title} SVG`,
      `${icon.title} icon`,
      `${icon.title} logo`,
      `${icon.title} logo SVG`,
      `${icon.title} SVG download`,
      `${icon.title} brand icon`,
      `${icon.title} icon free`,
      "SVG icon",
      "brand icon",
      "free SVG",
      "logo SVG",
      "brand logo download",
      "official icon SVG",
      "open source icons",
    ],
    openGraph: {
      title,
      description: seo?.description ?? description,
      url: `https://thesvg.org/icon/${slug}`,
      type: "website",
      siteName: "theSVG",
      images: [previewImage],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description: seo?.description ?? description,
      images: [previewImage],
    },
    alternates: {
      canonical: `https://thesvg.org/icon/${slug}`,
    },
  };
}

/**
 * Resolve everything IconPageClient/IconDetailPage need up front, server-side,
 * so the client only ever receives plain props instead of re-importing the
 * full icons dataset to recompute this per navigation (that recomputation
 * used to run client-side across 7,600+ statically generated icon pages).
 */
function resolveIconPageData(icon: NonNullable<ReturnType<typeof getIconBySlug>>) {
  const categoryCounts = getCategoryCounts();

  const familySlug = getFamilySlugFor(icon);
  const familyParent = familySlug ? getIconBySlug(familySlug) : undefined;
  const family =
    familySlug && familyParent
      ? {
          slug: familySlug,
          title: familyParent.title,
          members: pickFamilySiblings(getFamilyMembers(familySlug), icon),
          total: getFamilyMembers(familySlug).length,
        }
      : null;

  const primaryCategory = icon.categories[0] ?? null;
  const relatedIcons = primaryCategory
    ? getIconsByCategory(primaryCategory)
        .filter((rel) => rel.slug !== icon.slug)
        .slice(0, 8)
    : [];

  let versionCounterpartSlug: string | null = null;
  let versionCounterpartYear: string | null = null;
  let versionCounterpartIsNewer = false;

  const yearMatch = /^(.+)-(\d{4})$/.exec(icon.slug);
  if (yearMatch) {
    const originalSlug = yearMatch[1];
    if (getIconBySlug(originalSlug)) {
      versionCounterpartSlug = originalSlug;
      versionCounterpartYear = yearMatch[2];
      versionCounterpartIsNewer = false;
    }
  } else {
    // Scan the full icon list for any slug-YYYY counterpart rather than
    // assuming a fixed year window, so newly-bundled refresh icons are
    // always picked up regardless of the build year. Iterates the icons
    // array directly (no intermediate Set of slugs) and checks the year
    // string's length before running the regex, to avoid the allocation
    // and CPU overhead of doing this per-icon-page-view at scale.
    const allIcons = getAllIcons();
    const prefix = `${icon.slug}-`;
    let latest: { slug: string; year: number } | null = null;
    for (const i of allIcons) {
      const s = i.slug;
      if (!s.startsWith(prefix)) continue;
      const yearStr = s.slice(prefix.length);
      if (yearStr.length === 4 && /^\d{4}$/.test(yearStr)) {
        const year = parseInt(yearStr, 10);
        if (!latest || year > latest.year) latest = { slug: s, year };
      }
    }
    if (latest) {
      versionCounterpartSlug = latest.slug;
      versionCounterpartYear = String(latest.year);
      versionCounterpartIsNewer = true;
    }
  }

  const lineageSlug = icon.supersededBy ?? icon.supersedes ?? null;
  const lineageIcon = lineageSlug ? getIconBySlug(lineageSlug) ?? null : null;

  const isBadge = icon.collection === "auth-badges";
  const badgeCounterpartSlug = isBadge
    ? icon.slug.replace(/-badge$/, "")
    : `${icon.slug}-badge`;
  const badgeCounterpart =
    badgeCounterpartSlug !== icon.slug
      ? getIconBySlug(badgeCounterpartSlug) ?? null
      : null;

  return {
    family,
    categoryCounts,
    relatedIcons,
    versionCounterpartSlug,
    versionCounterpartYear,
    versionCounterpartIsNewer,
    lineageIcon,
    badgeCounterpart,
  };
}

export default async function IconPage({ params }: PageProps) {
  const { slug } = await params;
  const icon = getIconBySlug(slug);
  if (!icon) notFound();

  const variantCount = Object.values(icon.variants).filter(Boolean).length;
  const categoryList = icon.categories.join(", ");
  const allKeywords = [
    icon.title,
    `${icon.title} SVG`,
    `${icon.title} icon`,
    `${icon.title} logo`,
    ...icon.aliases,
    ...icon.categories,
    "SVG",
    "icon",
    "logo",
    "brand",
    "free download",
    "open source",
  ];
  const licenseUrl = licenseToUrl(icon.license);
  const year = new Date().getFullYear();
  const familySlug = getFamilySlugFor(icon);
  const familyTitle = familySlug ? getIconBySlug(familySlug)?.title : undefined;
  const familyUrl = familySlug ? `https://thesvg.org/family/${familySlug}` : null;
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "ImageObject",
        "@id": `https://thesvg.org/icon/${slug}#image`,
        name: `${icon.title} SVG Icon`,
        description: `Free ${icon.title} SVG brand icon. ${variantCount} variants available. Download as SVG, JSX, Vue, CDN URL, or Data URI. Export PNG at multiple sizes.`,
        contentUrl: variantCdnUrl(icon, "default"),
        thumbnailUrl: variantCdnUrl(icon, "default"),
        url: `https://thesvg.org/icon/${slug}`,
        encodingFormat: "image/svg+xml",
        license: licenseUrl,
        acquireLicensePage: "https://thesvg.org/legal",
        copyrightNotice: `${icon.title} logo © ${year} ${icon.title}. Distributed under ${icon.license}.`,
        creditText: icon.title,
        width: "512",
        height: "512",
        isAccessibleForFree: true,
        representativeOfPage: true,
        ...(icon.url ? { sameAs: [icon.url] } : {}),
        keywords: allKeywords.join(", "),
        // Expose each additional variant (mono, dark, color, wordmark, ...) as
        // its own ImageObject so search engines can surface them individually.
        ...(() => {
          const extraVariants = Object.keys(icon.variants).filter(
            (v) => v !== "default",
          );
          return extraVariants.length > 0
            ? {
                associatedMedia: extraVariants.map((v) => ({
                  "@type": "ImageObject",
                  name: `${icon.title} ${v} SVG icon`,
                  contentUrl: variantCdnUrl(icon, v),
                  encodingFormat: "image/svg+xml",
                  license: licenseUrl,
                  isAccessibleForFree: true,
                })),
              }
            : {};
        })(),
        creator: {
          "@type": "Organization",
          name: "theSVG",
          url: "https://thesvg.org",
        },
        copyrightHolder: {
          "@type": "Organization",
          name: icon.title,
          ...(icon.url ? { url: icon.url } : {}),
          // The owning brand, so crawlers can tie sibling products together.
          ...(familyUrl && familyTitle && familySlug !== slug
            ? {
                parentOrganization: {
                  "@type": "Organization",
                  name: familyTitle,
                  url: familyUrl,
                },
              }
            : {}),
        },
      },
      {
        "@type": "WebPage",
        "@id": `https://thesvg.org/icon/${slug}`,
        name: `${icon.title} SVG Icon - Free Download`,
        description: `Download the official ${icon.title} SVG icon for free. ${variantCount} variants${categoryList ? ` in ${categoryList}` : ""}. Open-source brand icon library.`,
        url: `https://thesvg.org/icon/${slug}`,
        primaryImageOfPage: {
          "@id": `https://thesvg.org/icon/${slug}#image`,
        },
        isPartOf: [
          {
            "@type": "WebSite",
            name: "theSVG",
            url: "https://thesvg.org",
          },
          ...(familyUrl && familyTitle
            ? [
                {
                  "@type": "CollectionPage",
                  name: `${familyTitle} family SVG logos`,
                  url: familyUrl,
                },
              ]
            : []),
        ],
        breadcrumb: {
          "@type": "BreadcrumbList",
          itemListElement: [
            {
              "@type": "ListItem",
              position: 1,
              name: "Home",
              item: "https://thesvg.org",
            },
            {
              "@type": "ListItem",
              position: 2,
              name: icon.categories[0] ?? "Icons",
              item: icon.categories[0]
                ? `https://thesvg.org${categoryUrl(icon.categories[0])}`
                : "https://thesvg.org",
            },
            {
              "@type": "ListItem",
              position: 3,
              name: `${icon.title} SVG Icon`,
              item: `https://thesvg.org/icon/${slug}`,
            },
          ],
        },
      },
    ],
  };

  const {
    family,
    categoryCounts,
    relatedIcons,
    versionCounterpartSlug,
    versionCounterpartYear,
    versionCounterpartIsNewer,
    lineageIcon,
    badgeCounterpart,
  } = resolveIconPageData(icon);

  return (
    <>
      <JsonLd data={jsonLd} />
      <Suspense fallback={<IconLoading />}>
        <IconPageClient
          icon={icon}
          categoryCounts={categoryCounts}
          relatedIcons={relatedIcons}
          family={family}
          versionCounterpartSlug={versionCounterpartSlug}
          versionCounterpartYear={versionCounterpartYear}
          versionCounterpartIsNewer={versionCounterpartIsNewer}
          lineageIcon={lineageIcon}
          badgeCounterpart={badgeCounterpart}
          headerExtra={icon.collection === "flags" && getFlagBySlug(slug) ? <FlagPalette colors={getFlagBySlug(slug)!.colors} name={icon.title} /> : undefined}
          footer={<ProvenancePanel icon={icon} />}
        />
        {icon.collection === "flags" && getFlagBySlug(slug) ? <FlagFacts flag={getFlagBySlug(slug)!} /> : null}
      </Suspense>
    </>
  );
}
