/**
 * Hand-curated story for the 2026 recap. Every item carries its source and only
 * confirmed or clearly labelled reports are included.
 */

export type Confidence = "confirmed" | "reported";

export interface Chapter {
  id: string;
  title: string;
  date: string;
  before: string;
  after: string;
  note: string;
  source: { label: string; url: string };
  confidence: Confidence;
}

export interface Move {
  slug: string;
  /** Show this variant instead of the default mark, when the change was to that variant. */
  variant?: "wordmark";
  date: string;
  note: string;
  source: { label: string; url: string };
}

export type NewsTag = "Libraries" | "Tools" | "Web platform" | "Debate" | "Legal" | "Research";

export interface NewsItem {
  tag: NewsTag;
  date: string;
  title: string;
  takeaway: string;
  source: { label: string; url: string };
}

export interface Idea {
  heading: string;
  body: string;
  source: { label: string; url: string };
}

export const CHAPTERS: Chapter[] = [
  {
    id: "google-workspace",
    title: "Google Workspace",
    date: "May 2026",
    before: "gmail",
    after: "gmail-2026",
    note: "Gmail, Calendar, Drive and the rest of the suite moved to gradient icons so each app reads as its own product.",
    source: { label: "Google Workspace Updates", url: "https://workspaceupdates.googleblog.com/2026/05/introducing-fresh-visual-identity-for-Google-Workspace-app-icons.html" },
    confidence: "confirmed",
  },
  {
    id: "spacexai",
    title: "xAI becomes SpaceXAI",
    date: "July 2026",
    before: "xai",
    after: "spacexai",
    note: "After xAI merged into SpaceX it was renamed and given a combined mark. Critics called it a Frankenlogo.",
    source: { label: "Engadget", url: "https://www.engadget.com/2209300/xai-now-officially-spacexai/" },
    confidence: "confirmed",
  },
  {
    id: "docker",
    title: "Docker's Moby",
    date: "November 2026",
    before: "docker-legacy",
    after: "docker",
    note: "Docker redrew its whale with agency Motto. \"If Docker is evolving, Moby should too.\"",
    source: { label: "Docker blog", url: "https://www.docker.com/blog/meet-the-new-docker-built-to-run-on-trust/" },
    confidence: "confirmed",
  },
  {
    id: "netlify",
    title: "Netlify",
    date: "November 2026",
    before: "netlify-legacy",
    after: "netlify",
    note: "After eight years the teal gem gave way to a spark. Netlify's own repositories swapped the logo to the 2026 brand.",
    source: { label: "netlify/build PR 7320", url: "https://github.com/netlify/build/pull/7320" },
    confidence: "reported",
  },
  {
    id: "prisma",
    title: "Prisma",
    date: "Autumn 2026",
    before: "prisma-legacy",
    after: "prisma",
    note: "A new square mark of diagonal bands in cyan, red and yellow, reported by brand trackers.",
    source: { label: "Prisma redux write-up", url: "https://zstvns.design/resources/writing/prisma-redux" },
    confidence: "reported",
  },
  {
    id: "glinr",
    title: "GLINR Studios",
    date: "November 2026",
    before: "glincker-legacy",
    after: "glinr",
    note: "Our own studio changed its mark too. The angular emblem became a soft, hand-cut shape.",
    source: { label: "theSVG registry", url: "https://thesvg.org/icon/glinr" },
    confidence: "confirmed",
  },
];

export const MOVES: Move[] = [
  { slug: "xbox", date: "Apr 2026", note: "Flat sphere back to glossy green glass.", source: { label: "Pure Xbox", url: "https://www.purexbox.com/news/2026/04/xbox-unveils-new-logo-and-explains-how-to-make-it-your-series-xs-background" } },
  { slug: "apple-music", date: "Oct 2026", note: "A new identity, though the app icon did not follow.", source: { label: "Creative Bloq", url: "https://www.creativebloq.com/news/apple-musics-splashy-new-logo-is-gorgeous-so-why-isnt-the-app-icon" } },
  { slug: "stack-overflow", date: "2026", note: "One colour stack, custom Stack Sans, \"Always in Build\".", source: { label: "Koto", url: "https://koto.com/projects/stack-overflow" } },
  { slug: "instagram", variant: "wordmark", date: "Aug 2026", note: "First new wordmark in ten years. The camera stayed.", source: { label: "Dezeen", url: "https://dezeen.com/2026/08/14/instagram-rebrand-wordmark-script-2026/" } },
  { slug: "spotify", date: "May 2026", note: "A disco ball for the 20th birthday, gone within a week.", source: { label: "9to5Mac", url: "https://9to5mac.com/2026/05/17/spotify-confirms-disco-ball-app-icon-is-temporary-and-regular-logo-will-return/" } },
  { slug: "threads", date: "May 2026", note: "Custom letterforms to look less like Instagram.", source: { label: "Pixelbag roundup", url: "https://pixelbag.net/every-major-rebrand-of-2026-so-far/" } },
  { slug: "calendly", date: "Aug 2026", note: "A ripple C inside a squircle.", source: { label: "Smith & Diction", url: "https://medium.com/smith-diction/branding-calendly-d86116281a52" } },
  { slug: "intuit", date: "2026", note: "All caps wordmark and a standalone I.", source: { label: "Pixelbag roundup", url: "https://pixelbag.net/every-major-rebrand-of-2026-so-far/" } },
];

export const NEWS: NewsItem[] = [
  { tag: "Libraries", date: "Jun 2026", title: "Lucide reaches 1.0", takeaway: "Brand icons were removed and users pointed elsewhere. aria-hidden is now the default.", source: { label: "InfoQ", url: "https://www.infoq.com/news/2026/06/lucide-v1-icons/" } },
  { tag: "Libraries", date: "Feb to Jul 2026", title: "Font Awesome 7.2 to 7.3.1", takeaway: "New Pro+ packs, new brands, and a push toward agent tooling and platform licences.", source: { label: "Changelog", url: "https://fontawesome.com/changelog" } },
  { tag: "Tools", date: "Sep 2026", title: "Noun Studio", takeaway: "The Noun Project launched an AI icon editor where every edit starts from a licensed human-made icon and creators earn royalties.", source: { label: "Noun Project", url: "https://blog.thenounproject.com/introducing-noun-studio-icon-generator/" } },
  { tag: "Tools", date: "Jun 2026", title: "SF Symbols 8 and Icon Composer 2", takeaway: "Over 7,000 symbols, and an icon editor with refraction and specular highlights.", source: { label: "9to5Mac", url: "https://9to5mac.com/2026/06/12/icon-composer-2-and-sf-symbols-8-now-available-as-betas/" } },
  { tag: "Web platform", date: "Mar 2026", title: "CSS shape() is Baseline", takeaway: "Complex clip and motion paths in plain CSS with units and variables, no SVG path strings.", source: { label: "web.dev", url: "https://web.dev/blog/baseline-digest-feb-2026" } },
  { tag: "Web platform", date: "Oct 2026", title: "Icons as CSS tokens", takeaway: "Lea Verou argues for masked pseudo-elements and custom properties over inline SVG or icon fonts.", source: { label: "lea.verou.me", url: "https://lea.verou.me/blog/2026/icons/" } },
  { tag: "Web platform", date: "Mar 2026", title: "Theme-aware SVG favicons", takeaway: "A media query inside the SVG switches light and dark, but Safari still ignores it.", source: { label: "Paweł Grzybek", url: "https://pawelgrzybek.com/svg-favicons-that-respect-theme-preference/" } },
  { tag: "Tools", date: "2026", title: "SVGO hardens against scripts", takeaway: "Versions 4.0.2 and 4.1.0 tightened XML validation and closed script bypasses in removeScripts.", source: { label: "SVGO releases", url: "https://github.com/svg/svgo/releases" } },
  { tag: "Debate", date: "Aug 2026", title: "Instagram's new wordmark", takeaway: "Half script, half sans, three new typefaces. Designers split on legibility.", source: { label: "Creative Bloq", url: "https://www.creativebloq.com/design/branding/instagrams-new-brand-identity-is-more-than-just-a-wordmark" } },
  { tag: "Debate", date: "May 2026", title: "Spotify's disco ball", takeaway: "A temporary anniversary icon, mocked as discomorphism and reversed in about a week.", source: { label: "Creative Bloq", url: "https://www.creativebloq.com/design/logos-icons/we-won-the-new-spotify-logo-is-being-laid-to-rest" } },
  { tag: "Legal", date: "Jul 2026", title: "Anthropic v. Abnormal AI", takeaway: "Anthropic alleges a confusingly similar slash logo. Abnormal says its mark dates to 2021.", source: { label: "MediaPost", url: "https://www.mediapost.com/publications/article/416478/logo-war-anthropic-sues-abnormal-for-alleged-trad.html" } },
  { tag: "Research", date: "Mar 2026", title: "Users cannot find the chatbot", takeaway: "Nielsen Norman Group found chatbot icons small, unlabeled or mistaken for decoration.", source: { label: "NN/G", url: "https://www.nngroup.com/articles/site-ai-chatbot/" } },
];

export const IDEAS: Idea[] = [
  { heading: "Name the icon, or it is decoration", body: "Usability testing keeps finding unlabeled marks that people read as ornament. If an icon carries meaning, give it a label and test it.", source: { label: "NN/G, chatbot icons", url: "https://www.nngroup.com/articles/site-ai-chatbot/" } },
  { heading: "Beware the average brand", body: "Identities, taglines and names converged this year. A mark that is merely okay is the real risk, and distinctive ones now have room.", source: { label: "The Age of Average Brands", url: "https://brandingstrategyinsider.com/2026/07/the-age-of-average-brands/" } },
  { heading: "Treat icons as design tokens", body: "Icons wired through custom properties theme, recolour and swap without markup changes, which is how brand marks should travel too.", source: { label: "Lea Verou", url: "https://lea.verou.me/blog/2026/icons/" } },
  { heading: "A year of tweaks", body: "Creative Bloq called 2026 a cautious year of refinements with nothing to match earlier backlashes. Evolution beat revolution.", source: { label: "Creative Bloq", url: "https://creativebloq.com/news/why-was-2026-such-a-disappointing-year-for-rebrands" } },
];

export const WALL_SLUGS: string[] = [
  "google", "docker", "kubernetes", "react", "vue", "svelte", "typescript", "tailwindcss", "figma", "stripe", "slack", "discord",
  "spotify", "supabase", "postgresql", "mongodb", "github", "vercel", "netlify", "prisma", "openai", "anthropic", "notion", "linear",
  "cloudflare", "nextdotjs", "astro", "redis", "terraform", "grafana", "python", "rust",
];

/** Where theSVG goes from 2027: beyond logos into the wider world of design. */
export const NEXT_UP: { title: string; body: string }[] = [
  { title: "Visual CSS", body: "Shapes, gradients, patterns and effects as plain CSS you can copy and ship." },
  { title: "A design system of our own", body: "Tokens and components, including the squircle language from this page. Free to use." },
  { title: "AI readiness", body: "Making every icon easy for agents to find and use correctly. Details to be announced." },
  { title: "Our own AI model", body: "Research toward a model of our own for icons and logos. Coming soon, details to be announced." },
  { title: "Brand watch", body: "A version history for every logo, and an alert the day a brand you use changes it." },
  { title: "theSVG dots", body: "The dot engine behind this recap, as a small package for your own pages." },
];

/** Milestones to celebrate, in millions. Figures as supplied by the maintainer, so update them here if they change. */
export const MILESTONES: { value: number; suffix: string; label: string; sub: string; icon: string }[] = [
  { icon: "jsdelivr", value: 19, suffix: "M", label: "jsDelivr hits", sub: "Icons served straight from the CDN this year. Thank you for building with them." },
  { icon: "npm", value: 1, suffix: "M+", label: "npm downloads", sub: "Every theSVG package combined. A million installs in year one." },
];

/** Community numbers read from GitHub on 2026-12-15 (contributors, merged pull requests, closed icon requests). */
export const COMMUNITY_MILESTONES: { value: number; label: string; sub: string; icon: string }[] = [
  { icon: "github", value: 50, label: "contributors", sub: "People who shipped a fix, a feature or an icon into the library." },
  { icon: "github", value: 1143, label: "pull requests merged", sub: "Built in the open, one review at a time." },
  { icon: "github", value: 262, label: "icon requests answered", sub: "Every request got a reply. Most became icons." },
];

/** Project facts counted by hand on 2026-12-15 (the packages and extensions folders in the repo). */
export const PROJECT_FACTS = { packages: 19, extensions: 7 } as const;

/** The teaser line shown under the 2027 list, so the recap points at announcements still to come. */
export const COMING_SOON = "More announcements coming soon";
