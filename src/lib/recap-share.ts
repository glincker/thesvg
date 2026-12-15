import type { ShareFacts } from "@/components/recap/share-card";
import { fetchRepoStars } from "@/lib/github-stars";
import { getIconBySlug } from "@/lib/icons";
import { getCalendar, getLibraryFacts, getRecap2026, getUiFacts } from "@/lib/recap-2026";

const SHARE_TOOLS = ["react", "typescript", "docker", "kubernetes", "tailwindcss", "figma", "github", "vercel", "netlify", "prisma", "supabase", "postgresql", "openai", "stripe", "spotify"];
const DEFAULT_TOOLS = ["react", "typescript", "docker", "figma", "github", "vercel", "supabase", "stripe"];
const RECAP_URL = "https://thesvg.org/recap/2026";

/** Everything the share card draws, computed from the registry at build time. */
export async function getShareFacts(): Promise<ShareFacts> {
  const recap = getRecap2026();
  const cal = getCalendar();
  const ui = getUiFacts();
  const facts = getLibraryFacts();
  const stars = await fetchRepoStars().catch(() => null);
  const tools = SHARE_TOOLS.flatMap((slug) => {
    const icon = getIconBySlug(slug);
    return icon ? [{ slug, title: icon.title, src: icon.variants.default }] : [];
  });
  return {
    total: recap.total,
    variants: recap.variants,
    uiTotal: ui.total,
    refreshed: recap.rebrands.length,
    activeDays: cal.activeDays,
    collections: facts.collections,
    stars,
    launchLabel: new Date(recap.launchDate).toLocaleDateString("en-US", { month: "long", day: "numeric", timeZone: "UTC" }),
    hueSample: facts.hueSample,
    tools,
    defaultTools: DEFAULT_TOOLS,
    url: RECAP_URL,
  };
}
