import type { MetadataRoute } from "next";
import { variantCdnUrl } from "@/lib/variant-url";
import { getAllCategories, getAllIcons } from "@/lib/icons";
import { slugifyCategory } from "@/lib/categories";
import { getFamilySlugs } from "@/lib/families";
import { DOCS_NAV } from "@/lib/docs-nav";
import { DOMAINS, GLYPHS, USED_DOMAINS } from "@/lib/ui-icons/glyphs";
import postsData from "@/data/posts.json";

export const dynamic = "force-static";

const BASE_URL = "https://thesvg.org";

// Single sitemap output at /sitemap.xml. We previously used generateSitemaps
// to shard by collection, but that path doesn't export cleanly with
// output: "export" on GitHub Pages (the sharded files end up at
// /sitemap/N.xml and the index is missing), so robots.txt-discovery breaks.
// One sitemap fits comfortably under the 50,000-URL and 50MB Google limits
// for our growing icon catalog + the static pages.
export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  const icons = getAllIcons();

  const staticPages: MetadataRoute.Sitemap = [
    { url: BASE_URL, lastModified: now, changeFrequency: "daily", priority: 1 },
    { url: `${BASE_URL}/categories`, lastModified: now, changeFrequency: "weekly", priority: 0.9 },
    ...DOCS_NAV.flatMap((group) => group.items).map((item) => ({
      url: `${BASE_URL}${item.href}`,
      lastModified: now,
      changeFrequency: "weekly" as const,
      priority: item.href === "/docs" ? 0.9 : 0.8,
    })),
    { url: `${BASE_URL}/ui`, lastModified: now, changeFrequency: "weekly", priority: 0.9 },
    { url: `${BASE_URL}/ui/docs`, lastModified: now, changeFrequency: "monthly", priority: 0.7 },
    { url: `${BASE_URL}/ui/extensions`, lastModified: now, changeFrequency: "monthly", priority: 0.7 },
    { url: `${BASE_URL}/ui/changelog`, lastModified: now, changeFrequency: "weekly", priority: 0.6 },
    { url: `${BASE_URL}/ui/categories`, lastModified: now, changeFrequency: "weekly", priority: 0.7 },
    ...USED_DOMAINS.map((d) => ({ url: `${BASE_URL}/ui/category/${d.id}`, lastModified: now, changeFrequency: "weekly" as const, priority: 0.6 })),
    { url: `${BASE_URL}/packages`, lastModified: now, changeFrequency: "monthly", priority: 0.7 },
    ...GLYPHS.filter((g) => g.released).map((g) => ({ url: `${BASE_URL}/ui/${g.slug}`, lastModified: now, changeFrequency: "monthly" as const, priority: 0.5 })),
    { url: `${BASE_URL}/viewer`, lastModified: now, changeFrequency: "monthly", priority: 0.8 },
    { url: `${BASE_URL}/compare`, lastModified: now, changeFrequency: "monthly", priority: 0.8 },
    { url: `${BASE_URL}/extensions`, lastModified: now, changeFrequency: "monthly", priority: 0.7 },
    { url: `${BASE_URL}/extensions/mentions`, lastModified: now, changeFrequency: "monthly", priority: 0.5 },
    { url: `${BASE_URL}/integrations/excalidraw`, lastModified: now, changeFrequency: "monthly", priority: 0.7 },
    { url: `${BASE_URL}/integrations/drawio`, lastModified: now, changeFrequency: "monthly", priority: 0.7 },
    { url: `${BASE_URL}/integrations/mermaid`, lastModified: now, changeFrequency: "monthly", priority: 0.7 },
    { url: `${BASE_URL}/submit`, lastModified: now, changeFrequency: "monthly", priority: 0.6 },
    { url: `${BASE_URL}/blog`, lastModified: now, changeFrequency: "weekly", priority: 0.8 },
    { url: `${BASE_URL}/recap/2026`, lastModified: now, changeFrequency: "monthly", priority: 0.8 },
    { url: `${BASE_URL}/legal`, lastModified: now, changeFrequency: "yearly", priority: 0.3 },
    { url: `${BASE_URL}/privacy`, lastModified: now, changeFrequency: "yearly", priority: 0.3 },
    { url: `${BASE_URL}/cookies`, lastModified: now, changeFrequency: "yearly", priority: 0.3 },
    { url: `${BASE_URL}/contact`, lastModified: now, changeFrequency: "yearly", priority: 0.3 },
  ];

  const collectionPages: MetadataRoute.Sitemap = [
    { url: `${BASE_URL}/collection/brands`, lastModified: now, changeFrequency: "weekly", priority: 0.9 },
    { url: `${BASE_URL}/collection/aws`, lastModified: now, changeFrequency: "monthly", priority: 0.9 },
    { url: `${BASE_URL}/collection/azure`, lastModified: now, changeFrequency: "monthly", priority: 0.9 },
    { url: `${BASE_URL}/collection/gcp`, lastModified: now, changeFrequency: "monthly", priority: 0.9 },
    { url: `${BASE_URL}/collection/k8s`, lastModified: now, changeFrequency: "monthly", priority: 0.9 },
    { url: `${BASE_URL}/collection/flags`, lastModified: now, changeFrequency: "monthly", priority: 0.9 },
    { url: `${BASE_URL}/collection/community`, lastModified: now, changeFrequency: "monthly", priority: 0.9 },
    { url: `${BASE_URL}/collection/auth-badges`, lastModified: now, changeFrequency: "monthly", priority: 0.9 },
  ];

  const categorySlugs = new Set<string>();
  for (const cat of getAllCategories()) {
    const slug = slugifyCategory(cat);
    if (slug) categorySlugs.add(slug);
  }
  const categoryPages: MetadataRoute.Sitemap = [...categorySlugs].map(
    (slug) => ({
      url: `${BASE_URL}/category/${slug}`,
      lastModified: now,
      changeFrequency: "weekly" as const,
      priority: slug === "google-2026" ? 0.95 : 0.7,
    }),
  );

  const familyIndexPage: MetadataRoute.Sitemap = [
    { url: `${BASE_URL}/families`, lastModified: now, changeFrequency: "weekly", priority: 0.85 },
  ];

  const familyPages: MetadataRoute.Sitemap = getFamilySlugs().map((slug) => ({
    url: `${BASE_URL}/family/${slug}`,
    lastModified: now,
    changeFrequency: "weekly" as const,
    priority: 0.8,
  }));

  const blogPages: MetadataRoute.Sitemap = (
    postsData as { slug: string; date: string }[]
  ).map((post) => ({
    url: `${BASE_URL}/blog/${post.slug}`,
    lastModified: new Date(post.date),
    changeFrequency: "monthly" as const,
    priority: 0.7,
  }));

  const iconPages: MetadataRoute.Sitemap = icons.map((icon) => ({
    url: `${BASE_URL}/icon/${icon.slug}`,
    lastModified: icon.dateAdded ? new Date(icon.dateAdded) : now,
    changeFrequency: "monthly" as const,
    // Boost discovery for the Google 2026 refresh series — these are
    // high-search-volume queries ("gmail new logo svg") where we want to
    // outrank simpleicons/svgl.
    priority: icon.categories.includes("Google 2026") ? 0.95 : 0.8,
    images: [variantCdnUrl(icon, "default")],
  }));

  return [
    ...staticPages,
    ...collectionPages,
    ...categoryPages,
    ...familyIndexPage,
    ...familyPages,
    ...blogPages,
    ...iconPages,
  ];
}
