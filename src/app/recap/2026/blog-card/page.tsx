import type { Metadata } from "next";
import { BlogCard, type BlogCardPair } from "@/components/recap/blog-card";
import { tileFor } from "@/components/recap/logo-tile";
import { getIconBySlug } from "@/lib/icons";

export const metadata: Metadata = {
  title: "Blog social card",
  robots: { index: false, follow: false },
};

/** Before and after marks for the blog post image. Instagram compares wordmark to wordmark. */
const PAIRS: { title: string; before: string; after: string; afterVariant?: "wordmark" }[] = [
  { title: "Docker", before: "docker-legacy", after: "docker" },
  { title: "Netlify", before: "netlify-legacy", after: "netlify" },
  { title: "xAI to SpaceXAI", before: "xai", after: "spacexai" },
  { title: "Google Workspace", before: "gmail", after: "gmail-2026" },
  { title: "Prisma", before: "prisma-legacy", after: "prisma" },
  { title: "Instagram", before: "instagram-legacy", after: "instagram", afterVariant: "wordmark" },
];

export default function RecapBlogCardPage() {
  const pairs = PAIRS.flatMap((p): BlogCardPair[] => {
    const before = getIconBySlug(p.before);
    const after = getIconBySlug(p.after);
    if (!before || !after) return [];
    const afterSrc = (p.afterVariant && after.variants[p.afterVariant]) || after.variants.default;
    const side = (src: string) => ({ src, onLight: tileFor(src).includes("bg-white") });
    return [{ title: p.title, before: side(before.variants.default), after: side(afterSrc) }];
  });
  return <BlogCard pairs={pairs} />;
}
