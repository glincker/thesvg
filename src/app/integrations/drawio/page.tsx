import { Suspense } from "react";
import { Download, FolderTree, ListChecks } from "@/components/own-icons";
import type { Metadata } from "next";
import { getCategoryCounts } from "@/lib/icons";
import { DRAWIO_LIBRARIES, type DrawioLibraryDef } from "@/lib/drawio-libraries";
import { AdAside } from "@/components/ads/ad-aside";
import { SidebarShell } from "@/components/layout/sidebar-shell";
import libraryCounts from "@/data/drawio-library-counts.json";
import { T } from "@/components/t";

export const metadata: Metadata = {
  title: "draw.io / diagrams.net Shape Libraries - Free Brand Icons",
  description:
    "Download free custom shape libraries of brand and dev-tool logos for draw.io / diagrams.net, grouped by category. Drop them into architecture and software diagrams alongside the built-in AWS, Azure, GCP, and Kubernetes libraries.",
  keywords: [
    "draw.io shape library",
    "diagrams.net custom shapes",
    "draw.io brand icons",
    "draw.io stencils",
    "architecture diagram icons",
    "draw.io logo library",
    "diagrams.net icon library",
  ],
  openGraph: {
    title: "draw.io / diagrams.net Shape Libraries | theSVG",
    description: `${DRAWIO_LIBRARIES.length} category-based shape libraries of brand and dev-tool icons for draw.io / diagrams.net architecture diagrams.`,
    siteName: "theSVG",
  },
  alternates: { canonical: "https://thesvg.org/integrations/drawio" },
};

const IMPORT_STEPS = [
  "Open draw.io (or diagrams.net) with a diagram you're working on.",
  "At the bottom of the left-hand Shapes panel, click the grid icon labeled \"More Shapes\".",
  "In the dialog that opens, scroll down and choose \"Open Library from Device...\".",
  "Pick the downloaded .xml file for the category you want.",
  "The icons appear as a new panel in the left sidebar, ready to drag onto the canvas.",
] as const;

function DrawioLibraryCard({ lib, count }: { lib: DrawioLibraryDef; count: number }) {
  return (
    <div className="group relative flex flex-col rounded-xl border border-border/40 bg-card/30 p-5 transition-all duration-200 hover:border-border/70 hover:bg-card/60 hover:shadow-xl hover:shadow-black/5 dark:border-white/[0.06] dark:bg-white/[0.02] dark:hover:border-white/[0.1] dark:hover:bg-white/[0.04] dark:hover:shadow-black/40">
      <div className="mb-4 flex items-center justify-between">
        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-muted/80 text-foreground/80">
          <FolderTree className="h-5 w-5" />
        </div>
        <span className="text-[11px] text-muted-foreground">
          <T k="pages.integrations.iconCount" fallback="{{count}} icons" values={{ count: String(count) }} />
        </span>
      </div>

      <h3 className="mb-1.5 text-sm font-semibold">{lib.label}</h3>
      <p className="mb-5 flex-1 text-[13px] leading-relaxed text-muted-foreground">
        <T k="pages.integrations.drawio.cardBlurb" fallback="{{label}} brand and tool logos, ready to drag onto your diagram." values={{ label: lib.label }} />
      </p>

      <a
        href={`/integrations/drawio/${lib.slug}.xml`}
        download
        className="group/link inline-flex w-fit items-center gap-1.5 text-xs font-medium text-foreground/70 transition-colors hover:text-foreground"
      >
        <Download className="h-3.5 w-3.5 opacity-50 transition-opacity group-hover/link:opacity-100" />
        <T k="pages.integrations.drawio.download" fallback="Download .xml" />
      </a>
    </div>
  );
}

export default function DrawioIntegrationPage() {
  const categoryCounts = getCategoryCounts();
  const counts = libraryCounts as Record<string, number>;

  return (
    <Suspense>
      <SidebarShell categoryCounts={categoryCounts}>
        <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
          {/* Header */}
          <div className="mb-8 flex items-center gap-4">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-muted/80">
              <img
                src="/icons/diagramsdotnet/default.svg"
                alt=""
                width={28}
                height={28}
                className="h-7 w-7"
              />
            </div>
            <div>
              <h1 className="mb-1 text-2xl font-bold sm:text-3xl">
                <T k="pages.integrations.drawio.title" fallback="draw.io / diagrams.net Shape Libraries" />
              </h1>
              <p className="text-muted-foreground">
                <T k="pages.integrations.drawio.subtitle" fallback="Brand and dev-tool icons, ready to drop into your diagrams." />
              </p>
            </div>
          </div>

          {/* Intro */}
          <p className="mb-10 max-w-3xl text-sm leading-relaxed text-muted-foreground">
            These are downloadable custom shape libraries built from theSVG&apos;s brand icon
            catalog, grouped by category, for use in draw.io / diagrams.net architecture and
            software diagrams. draw.io already ships built-in libraries for AWS, Azure, GCP, and
            Kubernetes, so these libraries cover the brand and developer-tool logos those
            don&apos;t include: languages, frameworks, databases, CI/CD tools, and more.
          </p>

          {/* How to import */}
          <AdAside className="mb-12">
          <div className="h-full overflow-hidden rounded-xl border border-border/40 bg-card/30 dark:border-white/[0.06] dark:bg-white/[0.02]">
            <div className="p-6 sm:p-8">
              <div className="mb-4 flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-muted/80 text-foreground/80">
                  <ListChecks className="h-5 w-5" />
                </div>
                <h2 className="text-lg font-semibold"><T k="pages.integrations.drawio.howTitle" fallback="How to import a library" /></h2>
              </div>
              <ol className="ms-[38px] space-y-2 text-sm text-muted-foreground">
                {IMPORT_STEPS.map((step, i) => (
                  <li key={step} className="flex gap-3">
                    <span className="shrink-0 font-mono text-xs text-foreground/50">
                      {i + 1}.
                    </span>
                    <span><T k={`pages.integrations.drawio.step${i + 1}`} fallback={step} /></span>
                  </li>
                ))}
              </ol>
            </div>
          </div>
          </AdAside>

          {/* Libraries grid */}
          <section>
            <h2 className="mb-5 text-base font-semibold"><T k="pages.integrations.drawio.libraries" fallback="{{count}} category libraries" values={{ count: String(DRAWIO_LIBRARIES.length) }} /></h2>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {DRAWIO_LIBRARIES.map((lib) => (
                <DrawioLibraryCard
                  key={lib.slug}
                  lib={lib}
                  count={counts[lib.slug] ?? 0}
                />
              ))}
            </div>
          </section>
        </div>
      </SidebarShell>
    </Suspense>
  );
}
