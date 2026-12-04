import { Suspense } from "react";
import type { Metadata, Viewport } from "next";
import Script from "next/script";
import { Inter } from "next/font/google";
import { ThemeProvider } from "@/components/theme-provider";
import { I18nProvider } from "@/i18n/provider";
import { Header } from "@/components/header";
import { fetchRepoStars } from "@/lib/github-stars";
import { Footer } from "@/components/footer";
import { ScrollToTop } from "@/components/scroll-to-top";
import { MobileShell } from "@/components/mobile/mobile-shell";
import { NotificationToasts } from "@/components/notification-toasts";
import { CommandPaletteLoader } from "@/components/command-palette-loader";
import { StarPrompt } from "@/components/star-prompt";
import { TooltipProvider } from "@/components/ui/tooltip";
import { StoreHydration } from "@/components/store-hydration";
import { InterfaceSizeSync } from "@/components/interface-size-sync";
import { INTERFACE_SIZE_SCRIPT } from "@/lib/interface-size";
import { HeaderSkeleton, MobileHeaderSkeleton, ContentSkeleton } from "@/components/skeletons";
import { getFormattedIconCount, getCollections } from "@/lib/icons";
import postsData from "@/data/posts.json";
import { ConsentBanner } from "@/components/consent/consent-banner";
import { CONSENT_DEFAULT_SCRIPT } from "@/lib/consent";
import "./globals.css";

interface Post {
  slug: string;
  title: string;
  date: string;
}

const latestPost = (postsData as Post[]).sort(
  (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
)[0];

const inter = Inter({
  variable: "--font-sans",
  subsets: ["latin"],
});

const count = getFormattedIconCount();
const collectionCounts = getCollections();
// Keep under 155 characters so search snippets do not truncate it.
const DESCRIPTION = `Search, copy, and ship ${count}+ brand SVG icons. Open source, with npm, React, Vue, Svelte, CLI, CDN and MCP support. Used in Lume and HyperFrames.`;

export const metadata: Metadata = {
  title: {
    default: `theSVG - ${count}+ Free Brand SVG Icons for Developers and Designers`,
    template: "%s | theSVG",
  },
  description: DESCRIPTION,
  keywords: [
    "svg",
    "brand icons",
    "logo",
    "svg library",
    "open source",
    "brand assets",
    "svg icons",
    "brand logos",
    "icon library",
    "free icons",
    "svg download",
    "brand svg",
    "official brand icons",
    "brand logo svg download",
    "svg brand library",
    "free svg icons",
    "company logo svg",
    "tech brand icons",
    "simple icons alternative",
    "svg logo collection",
  ],
  metadataBase: new URL("https://thesvg.org"),
  openGraph: {
    title: `theSVG - ${count}+ Free Brand SVG Icons for Developers and Designers`,
    description: DESCRIPTION,
    url: "https://thesvg.org",
    siteName: "theSVG",
    type: "website",
    locale: "en_US",
    images: [
      {
        url: "/og-image.png",
        width: 1200,
        height: 630,
        alt: `theSVG - ${count}+ brand SVG icons for developers`,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: `theSVG - ${count}+ Free Brand SVG Icons for Developers and Designers`,
    description: DESCRIPTION,
    images: ["/og-image.png"],
  },
  icons: {
    icon: [
      { url: "/icon.svg?v=2", type: "image/svg+xml" },
      { url: "/icon-dark.svg?v=2", type: "image/svg+xml", media: "(prefers-color-scheme: dark)" },
      { url: "/favicon-16.png?v=2", sizes: "16x16", type: "image/png" },
      { url: "/favicon-32.png?v=2", sizes: "32x32", type: "image/png" },
    ],
    shortcut: "/favicon.ico?v=2",
    apple: "/apple-touch-icon.png?v=2",
  },
  category: "technology",
  creator: "GLINCKER",
  publisher: "theSVG",
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
    },
  },
  alternates: {
    types: {
      "application/rss+xml": "https://thesvg.org/feed.xml",
    },
  },
  appleWebApp: {
    capable: true,
    title: "theSVG",
    statusBarStyle: "black-translucent",
  },
};

// Mobile-friendly viewport so the layout uses the full notched area,
// scales correctly at common phone widths (360 - 430), and still allows
// the user to zoom for accessibility (no maximum-scale lockdown).
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#0a0a0a" },
  ],
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const githubStars = await fetchRepoStars();
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: INTERFACE_SIZE_SCRIPT }} />
        <script dangerouslySetInnerHTML={{ __html: CONSENT_DEFAULT_SCRIPT }} />
        <link rel="search" type="application/opensearchdescription+xml" title="theSVG" href="/opensearch.xml" />
        <Script
          src="https://www.googletagmanager.com/gtag/js?id=G-1VSDVTDKDR"
          strategy="afterInteractive"
        />
        <Script id="gtag-init" strategy="afterInteractive">
          {`
            window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}
            gtag('js', new Date());
            gtag('config', 'G-1VSDVTDKDR');
          `}
        </Script>
      </head>
      <body className={`${inter.variable} font-sans antialiased`}>
        <ThemeProvider
          attribute="class"
          defaultTheme="dark"
          storageKey="thesvg-theme"
          disableTransitionOnChange
        >
          <I18nProvider>
          <TooltipProvider delay={300}>
          <StoreHydration />
          <InterfaceSizeSync />
          <ScrollToTop />
          {/* Desktop header, `md:` and above. Rendered as a body-level
              sibling (not wrapped) so position: sticky keeps a containing
              block tall enough for it to stick against the viewport.
              Below `md` the MobileShell renders its own top bar and bottom
              dock to deliver an app-like feel. */}
          <Suspense fallback={<HeaderSkeleton />}>
            <Header collectionCounts={collectionCounts} githubStars={githubStars} />
          </Suspense>
          <Suspense
            fallback={
              <>
                <MobileHeaderSkeleton />
                <ContentSkeleton />
              </>
            }
          >
            <MobileShell>
              <main className="min-h-[calc(100dvh-3rem)] lg:min-h-[calc(100dvh-3.75rem)]">
                {children}
              </main>
              <Footer />
            </MobileShell>
          </Suspense>
          <NotificationToasts post={latestPost} />
          <CommandPaletteLoader />
          <StarPrompt />
          <ConsentBanner />
          </TooltipProvider>
          </I18nProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
