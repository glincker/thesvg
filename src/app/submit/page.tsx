import { Suspense } from "react";
import type { Metadata } from "next";
import { RichT } from "@/app/contact/rich-t";
import { SidebarShell } from "@/components/layout/sidebar-shell";
import { SubmitForm } from "@/components/submit/submit-form";
import { T } from "@/components/t";
import { UiGlyph } from "@/components/ui-glyph";
import { withUtm } from "@/lib/external-link";
import { getAllCategories, getCategoryCounts } from "@/lib/icons";
import { templateUrl } from "@/lib/submit-issue";
import { MAX_SVG_BYTES } from "@/lib/svg-validation";

export const metadata: Metadata = {
  title: "Submit an Icon - Add Your Brand SVG",
  description:
    "Every brand deserves a place. Submit your brand SVG icon to theSVG, the open-source brand icon library. No gatekeeping, community-driven.",
  openGraph: {
    title: "Submit an Icon | theSVG",
    description: "Submit your brand SVG to the open-source icon library.",
    siteName: "theSVG",
  },
  alternates: { canonical: "https://thesvg.org/submit" },
};

const REPO_URL = "https://github.com/GLINCKER/thesvg";
const SUPPORT_EMAIL = "support@glincker.com";

const OTHER_PATHS = [
  { id: "update", label: "Update an icon", template: "icon_update.yml" },
  { id: "removal", label: "Request removal", template: "icon_removal.yml" },
  { id: "flag", label: "Fix a flag", template: "flag_fix.yml" },
  { id: "ui", label: "Request a UI icon", template: "ui_icon_request.yml" },
] as const;

const STEPS = [
  { id: "fork", title: "Fork the repo", description: "Fork github.com/GLINCKER/thesvg and clone locally." },
  { id: "add", title: "Add your SVGs", description: "Place files in public/icons/{slug}/ with proper naming." },
  { id: "json", title: "Update icons.json", description: "Add your entry to src/data/icons.json." },
  { id: "pr", title: "Open a PR", description: "Open a pull request. CI validates the SVG." },
] as const;

const REQUIREMENTS = [
  ["valid", "Valid SVG/XML markup"],
  ["size", "Under {{limit}}KB file size"],
  ["scripts", "No embedded scripts or external references"],
  ["viewBox", "viewBox attribute present"],
  ["gradients", "Gradients and multi-color SVGs welcome"],
  ["rights", "You have the right to redistribute the icon"],
] as const;

const SCHEMA_EXAMPLE = `{
  "slug": "your-brand",
  "title": "Your Brand",
  "aliases": [],
  "hex": "FF5733",
  "categories": ["Software"],
  "variants": {
    "default": "/icons/your-brand/default.svg",
    "mono": "/icons/your-brand/mono.svg",
    "dark": "/icons/your-brand/dark.svg"
  },
  "license": "MIT",
  "url": "https://yourbrand.com"
}`;

const chipClass =
  "inline-flex min-h-9 items-center gap-2 rounded-lg border border-border/60 bg-card/60 px-3 text-sm font-medium outline-none transition-colors hover:border-foreground/30 hover:bg-card focus-visible:ring-3 focus-visible:ring-ring/50";
const textLinkClass = "font-medium text-foreground underline-offset-4 hover:underline";

function ExternalChip({ href, children }: Readonly<{ href: string; children: React.ReactNode }>) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={chipClass}>
      {children}
      <UiGlyph name="arrow-up-right" plain className="size-3.5 opacity-60" />
    </a>
  );
}

export default function SubmitPage() {
  const categories = getAllCategories();
  const categoryCounts = getCategoryCounts();

  return (
    <Suspense>
      <SidebarShell categoryCounts={categoryCounts}>
        <div className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6 sm:py-10">
          <header className="flex flex-wrap items-end justify-between gap-4">
            <div className="min-w-0">
              <h1 className="text-2xl font-bold sm:text-3xl">
                <T k="pages.submit.title" fallback="Submit an icon" />
              </h1>
              <p className="mt-1 max-w-xl text-sm text-muted-foreground sm:text-base">
                <T k="pages.submit.intro" fallback="Every brand deserves a place. Add your SVG, fill in the details and submit through GitHub." />
              </p>
            </div>
            <a href={templateUrl("icon_request.yml")} target="_blank" rel="noopener noreferrer" className={chipClass}>
              <UiGlyph name="social-github" plain className="size-4" />
              <T k="pages.submit.openGithub" fallback="Open on GitHub" />
              <UiGlyph name="external-link" plain className="size-3.5 opacity-60" />
            </a>
          </header>

          <SubmitForm availableCategories={categories} />

          <details className="group rounded-2xl border border-border/60 bg-card/60">
            <summary className="flex cursor-pointer list-none items-center gap-2 rounded-2xl p-4 text-sm font-semibold outline-none focus-visible:ring-3 focus-visible:ring-ring/50 sm:px-6 [&::-webkit-details-marker]:hidden">
              <UiGlyph name="chevron-right" plain className="size-4 transition-transform group-open:rotate-90 group-open:[&:dir(rtl)]:-rotate-90 motion-reduce:transition-none" />
              <T k="pages.submit.pr" fallback="Prefer a pull request? Steps, rules, schema" />
            </summary>
            <div className="grid gap-6 border-t border-border/60 p-4 sm:p-6 lg:grid-cols-2">
              <div className="min-w-0 space-y-6">
                <section>
                  <h2 className="mb-3 text-sm font-semibold">
                    <T k="pages.submit.how" fallback="How it works" />
                  </h2>
                  <ol className="space-y-3">
                    {STEPS.map((step, index) => (
                      <li key={step.id} className="flex gap-3">
                        <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-medium">{index + 1}</span>
                        <div className="min-w-0">
                          <h3 className="text-sm font-medium">
                            <T k={`pages.submit.steps.${step.id}.title`} fallback={step.title} />
                          </h3>
                          <p className="text-xs break-words text-muted-foreground">
                            <T k={`pages.submit.steps.${step.id}.description`} fallback={step.description} />
                          </p>
                        </div>
                      </li>
                    ))}
                  </ol>
                </section>
                <section>
                  <h2 className="mb-3 text-sm font-semibold">
                    <T k="pages.submit.requirements.title" fallback="SVG Requirements" />
                  </h2>
                  <ul className="space-y-2 text-sm text-muted-foreground">
                    {REQUIREMENTS.map(([id, text]) => (
                      <li key={id} className="flex items-start gap-2">
                        <UiGlyph name="circle-check" className="mt-0.5 size-4" />
                        <T k={`pages.submit.requirements.${id}`} fallback={text} values={{ limit: String(MAX_SVG_BYTES / 1024) }} />
                      </li>
                    ))}
                  </ul>
                </section>
              </div>
              <div className="min-w-0 space-y-4">
                <section className="rounded-xl border border-border/60">
                  <h2 className="border-b border-border/60 px-4 py-3 text-sm font-semibold">
                    <T k="pages.submit.schemaTitle" fallback="Icon Entry Schema" />
                  </h2>
                  <pre className="overflow-auto px-4 py-3 font-mono text-xs leading-relaxed text-foreground/80">
                    <code>{SCHEMA_EXAMPLE}</code>
                  </pre>
                </section>
                <div className="flex flex-wrap gap-2">
                  <ExternalChip href={withUtm(REPO_URL, "submit_page")}>
                    <T k="pages.submit.viewRepo" fallback="View Repository" />
                  </ExternalChip>
                  <ExternalChip href={withUtm(`${REPO_URL}/issues`, "submit_page")}>
                    <T k="pages.submit.openIssues" fallback="Open Issues" />
                  </ExternalChip>
                </div>
              </div>
            </div>
          </details>

          <section className="space-y-3">
            <h2 className="text-sm font-semibold">
              <T k="pages.submit.other.title" fallback="Something else?" />
            </h2>
            <div className="flex flex-wrap gap-2">
              {OTHER_PATHS.map((path) => (
                <ExternalChip key={path.id} href={templateUrl(path.template)}>
                  <T k={`pages.submit.other.${path.id}`} fallback={path.label} />
                </ExternalChip>
              ))}
              <ExternalChip href={withUtm(`${REPO_URL}/blob/main/CONTRIBUTING.md`, "submit_page")}>CONTRIBUTING.md</ExternalChip>
            </div>
            <p className="text-sm text-muted-foreground">
              <RichT
                k="pages.submit.other.owner"
                fallback="Brand owner? Email {{email}}."
                slots={{
                  email: (
                    <a href={`mailto:${SUPPORT_EMAIL}`} className={textLinkClass}>
                      {SUPPORT_EMAIL}
                    </a>
                  ),
                }}
              />
            </p>
          </section>
        </div>
      </SidebarShell>
    </Suspense>
  );
}
