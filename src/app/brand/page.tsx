import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { Check, ExternalLink, Mail, Shield, ShieldCheck, X } from "@/components/own-icons";
import { getCategoryCounts } from "@/lib/icons";
import { SidebarShell } from "@/components/layout/sidebar-shell";
import { CarbonAd } from "@/components/ads/carbon-ad";
import { withUtm } from "@/lib/external-link";

export const metadata: Metadata = {
  title: "Brand guidelines - Logo, Color, Type and Official Channels",
  description:
    "The thesvg logo, its rules and its colors, plus the short list of places that are really us.",
  alternates: { canonical: "https://thesvg.org/brand" },
};

const KIT_URL = "/brand/thesvg-brand-kit.zip";

const CHAPTERS = [
  { id: "anatomy", label: "Anatomy" },
  { id: "versions", label: "Versions" },
  { id: "share", label: "Share images" },
  { id: "clear-space", label: "Clear space" },
  { id: "misuse", label: "Misuse" },
  { id: "color", label: "Color" },
  { id: "type", label: "Type" },
  { id: "official", label: "Official channels" },
  { id: "verify", label: "Verify before you trust" },
  { id: "family", label: "The family" },
] as const;

const VERSIONS = [
  { name: "Mark", file: "/icon.svg", note: "For light grounds", panel: "bg-white", img: "h-16" },
  { name: "Mark, dark", file: "/icon-dark.svg", note: "For dark grounds", panel: "bg-neutral-950", img: "h-16" },
  { name: "App icon", file: "/logo.svg", note: "Store listings and avatars", panel: "bg-neutral-100", img: "h-20" },
  { name: "Wordmark", file: "/logo-wordmark.svg", note: "Mark and name, light grounds", panel: "bg-white", img: "h-12" },
  { name: "Wordmark, dark", file: "/logo-wordmark-dark.svg", note: "Mark and name, dark grounds", panel: "bg-neutral-950", img: "h-12" },
  { name: "Lockup", file: "/logo-lockup.svg", note: "With the GLINR Studios byline", panel: "bg-white", img: "h-12" },
  { name: "Lockup, dark", file: "/logo-lockup-dark.svg", note: "With the GLINR Studios byline", panel: "bg-neutral-950", img: "h-12" },
  { name: "Currentcolor", file: "/logo-transparent.svg", note: "Takes the text color, orange stays", panel: "bg-neutral-100 text-neutral-950", img: "h-16" },
] as const;

const SHARE_IMAGES = [
  { name: "Light", file: "/og-image-light.png", note: "For light pages and feeds", panel: "bg-white" },
  { name: "Dark", file: "/og-image.png", note: "For dark pages and feeds", panel: "bg-neutral-950" },
  { name: "Icon card", file: "/og-icon.png", note: "Square-friendly card with the mark", panel: "bg-neutral-100" },
] as const;

const SHARE_SNIPPETS = [
  { label: "Markdown", code: "[![thesvg](https://thesvg.org/og-image-light.png)](https://thesvg.org)" },
  { label: "HTML", code: '<a href="https://thesvg.org"><img src="https://thesvg.org/og-image-light.png" alt="thesvg, the open SVG brand library" width="720" /></a>' },
  { label: "Credit line", code: "Icons from thesvg.org" },
] as const;

const MISUSE = [
  { label: "Do not rotate or tilt", cls: "rotate-12" },
  { label: "Do not stretch", cls: "scale-x-150" },
  { label: "Do not recolor the orange", cls: "hue-rotate-180" },
  { label: "Do not add shadows or blur", cls: "blur-[1px] drop-shadow-lg" },
  { label: "Do not fade it", cls: "opacity-30" },
  { label: "Do not flip it", cls: "-scale-x-100" },
] as const;

const COLORS = [
  { name: "Orange", hex: "#f97316", rgb: "249, 115, 22", role: "The square. Never recolored.", swatch: "bg-orange-500" },
  { name: "Ink", hex: "#0a0a0a", rgb: "10, 10, 10", role: "Outline and name on light.", swatch: "bg-neutral-950" },
  { name: "Paper", hex: "#ffffff", rgb: "255, 255, 255", role: "Outline and name on dark.", swatch: "bg-white" },
] as const;

const OFFICIAL = [
  { label: "Website", value: "thesvg.org", href: "https://thesvg.org" },
  { label: "Source", value: "github.com/glincker/thesvg", href: "https://github.com/glincker/thesvg" },
  { label: "npm", value: "@thesvg/* and thesvg", href: "https://www.npmjs.com/package/thesvg" },
  { label: "Figma", value: "thesvg plugin", href: "https://www.figma.com/community/plugin/1612997159050367763" },
  { label: "VS Code", value: "glincker.thesvg", href: "https://marketplace.visualstudio.com/items?itemName=glincker.thesvg" },
  { label: "Raycast", value: "thegdsks/thesvg", href: "https://www.raycast.com/thegdsks/thesvg" },
] as const;

const LOOKALIKES = [
  { host: "thesvg.org", ok: true, note: "The only domain. Check the whole name, then the ending." },
  { host: "docs.thesvg.org", ok: true, note: "A subdomain of thesvg.org is ours." },
  { host: "thesvg.org.example.com", ok: false, note: "The real domain is the last part before the path. This one is example.com." },
  { host: "thesvg.com, thesvg.co, the-svg.org", ok: false, note: "Different endings and hyphens are different sites." },
  { host: "thesvg-icons.org, getthesvg.org", ok: false, note: "Extra words around our name are not us." },
  { host: "thesvg.0rg, thesvgg.org", ok: false, note: "One swapped or doubled character is the oldest trick." },
] as const;

const NEVER = [
  "Ask for your password, card number, bank details or recovery codes.",
  "Ask you to log in to download an icon. Everything here is free and open.",
  "Ask for an API key, token or wallet seed, or ask you to paste a command you do not understand.",
  "Send direct messages offering paid support, prizes or account fixes.",
] as const;

const CHECKS = [
  { what: "Website", how: "Type thesvg.org yourself or use the link from our GitHub README. Do not trust a link in an email or DM." },
  { what: "npm", how: "The package is thesvg or under the @thesvg scope. A name that only looks similar is a different package. Check the repository link on the package page points to github.com/glincker/thesvg." },
  { what: "Extensions", how: "Install from the Figma, VS Code or Raycast links on this page. Compare the publisher name with the one listed here." },
  { what: "Source", how: "The code lives at github.com/glincker/thesvg. A copy elsewhere with a different owner is a fork, not us." },
] as const;

const DOS = [
  "Write thesvg in running text, and theSVG only inside the logo.",
  "Use the dark version on dark grounds and the light one on light grounds.",
  "Link back with a plain line such as \"icons from thesvg.org\".",
] as const;

const DONTS = [
  "Use our name or logo for a product, extension or package that is not ours.",
  "Imply that thesvg endorses your project or the brands in the library.",
  "Register a domain, store listing or package with our name in it.",
] as const;

const PANEL = "overflow-hidden rounded-xl border border-border/60 dark:border-white/[0.08]";
const FOCUS = "focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none";

function Chapter({
  id,
  no,
  title,
  lede,
  children,
}: Readonly<{ id: string; no: string; title: string; lede: string; children: React.ReactNode }>) {
  return (
    <section id={id} className="scroll-mt-20">
      <p className="mb-2 font-mono text-xs text-muted-foreground">{no}</p>
      <h2 className="mb-2 text-xl font-semibold sm:text-2xl">{title}</h2>
      <p className="mb-6 max-w-xl text-sm leading-relaxed text-muted-foreground">{lede}</p>
      {children}
    </section>
  );
}

/** The mark drawn on its 24 grid with the unit guides the anatomy chapter talks about. */
function AnatomyDiagram() {
  return (
    <svg viewBox="0 0 24 24" role="img" aria-label="The thesvg mark on its 24 unit grid" className="h-full w-full text-foreground">
      <g className="stroke-border" strokeWidth="0.06" fill="none">
        {[3, 7, 12, 17, 21].map((n) => (
          <g key={n}>
            <line x1={n} y1="0" x2={n} y2="24" strokeDasharray="0.4 0.4" />
            <line x1="0" y1={n} x2="24" y2={n} strokeDasharray="0.4 0.4" />
          </g>
        ))}
      </g>
      <path d="M7 7 L17 7 L17 17 L7 17 Z" className="fill-orange-500" />
      <path
        d="M3 5 A2 2 0 0 1 5 3 L15 3 A2 2 0 0 1 17 5 L17 7 L19 7 A2 2 0 0 1 21 9 L21 19 A2 2 0 0 1 19 21 L9 21 A2 2 0 0 1 7 19 L7 17 L5 17 A2 2 0 0 1 3 15 Z"
        className="stroke-current"
        fill="none"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** The mark inside a dashed box that stands for the clear space on every side. */
function ClearSpaceDiagram() {
  return (
    <svg viewBox="-6 -6 36 36" role="img" aria-label="Clear space around the mark equals half the orange square" className="h-full w-full text-foreground">
      <rect x="-5" y="-5" width="34" height="34" rx="1" className="fill-none stroke-orange-500" strokeWidth="0.25" strokeDasharray="0.8 0.6" />
      <rect x="0" y="0" width="24" height="24" className="fill-muted/40 stroke-border" strokeWidth="0.15" />
      <path d="M7 7 L17 7 L17 17 L7 17 Z" className="fill-orange-500" />
      <path
        d="M3 5 A2 2 0 0 1 5 3 L15 3 A2 2 0 0 1 17 5 L17 7 L19 7 A2 2 0 0 1 21 9 L21 19 A2 2 0 0 1 19 21 L9 21 A2 2 0 0 1 7 19 L7 17 L5 17 A2 2 0 0 1 3 15 Z"
        className="stroke-current"
        fill="none"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <text x="12" y="-2.2" textAnchor="middle" className="fill-orange-500 font-mono" fontSize="1.8">
        0.5U
      </text>
    </svg>
  );
}

export default function BrandPage() {
  const categoryCounts = getCategoryCounts();

  return (
    <Suspense>
      <SidebarShell categoryCounts={categoryCounts}>
        <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-12">
          {/* Hero */}
          <header className="mb-14">
            <div className="mb-3 inline-flex items-center gap-1.5 rounded-full border border-border/50 bg-muted/30 px-3 py-1 text-xs font-medium text-muted-foreground dark:border-white/[0.08] dark:bg-white/[0.04]">
              <ShieldCheck className="h-3.5 w-3.5" />
              Brand guidelines
            </div>
            <h1 className="mb-3 max-w-2xl text-3xl font-bold tracking-tight sm:text-4xl">
              One square, one outline, one open library.
            </h1>
            <p className="mb-6 max-w-xl text-muted-foreground">
              The thesvg logo, its rules and its colors. Everything here is drawn from one unit, so it holds at any
              size, on light and on dark.
            </p>
            <div className="mb-8 flex flex-wrap gap-3">
              <a
                href={KIT_URL}
                download
                className={`inline-flex items-center gap-1.5 rounded-lg bg-foreground px-4 py-2 text-sm font-medium text-background transition-opacity hover:opacity-90 ${FOCUS}`}
              >
                Download the brand kit
              </a>
              <a
                href="#versions"
                className={`inline-flex items-center gap-1.5 rounded-lg border border-border/60 px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-muted/40 dark:border-white/[0.08] ${FOCUS}`}
              >
                See the versions
              </a>
              <span className="self-center text-xs text-muted-foreground">9 SVG files and 2 PNGs, about 20 KB.</span>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <div className={`flex min-h-48 items-center justify-center bg-white ${PANEL}`}>
                <img src="/icon.svg" alt="thesvg mark on paper" className="h-24 w-auto" />
              </div>
              <div className={`flex min-h-48 items-center justify-center bg-neutral-950 ${PANEL}`}>
                <img src="/icon-dark.svg" alt="thesvg mark on black" className="h-24 w-auto" />
              </div>
              <div className="min-w-0 empty:hidden sm:col-span-2 lg:col-span-1">
                <CarbonAd variant="card" />
              </div>
            </div>
          </header>

          {/* Chapter index */}
          <nav aria-label="Chapters" className="mb-14">
            <ol className="grid grid-cols-2 gap-x-6 gap-y-2 text-sm sm:grid-cols-4">
              {CHAPTERS.map((c, i) => (
                <li key={c.id}>
                  <a href={`#${c.id}`} className={`flex gap-2 rounded text-muted-foreground transition-colors hover:text-foreground ${FOCUS}`}>
                    <span className="font-mono text-xs">{String(i + 1).padStart(2, "0")}</span>
                    {c.label}
                  </a>
                </li>
              ))}
            </ol>
          </nav>

          <div className="space-y-20">
            <Chapter
              id="anatomy"
              no="01 Anatomy"
              title="Every distance is a multiple of one unit."
              lede="U is the side of the orange square. The outline wraps it and opens at two corners, so the square always reads as sitting inside the frame."
            >
              <div className="grid gap-6 sm:grid-cols-[minmax(0,18rem)_1fr]">
                <div className={`aspect-square bg-muted/20 p-4 ${PANEL}`}>
                  <AnatomyDiagram />
                </div>
                <dl className="space-y-3 text-sm">
                  {[
                    ["Unit U", "The orange square, 10 units on a 24 unit grid."],
                    ["Outline", "A 1.75 unit stroke with round caps and joins, 1.8U wide."],
                    ["Corners", "2 unit radius on every outer corner."],
                    ["Overlap", "The square sits 4 units inside the outline, top left and bottom right."],
                    ["Name", "The name is set in Inter: the in regular weight, SVG in extra bold orange."],
                  ].map(([term, text]) => (
                    <div key={term} className="border-b border-border/60 pb-3 dark:border-white/[0.08]">
                      <dt className="font-medium text-foreground">{term}</dt>
                      <dd className="text-muted-foreground">{text}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            </Chapter>

            <Chapter
              id="versions"
              no="02 Versions"
              title="Several looks, one silhouette."
              lede="Pick the file for the ground it sits on. Every file is SVG, so it stays sharp at any size."
            >
              <div className="grid gap-3 sm:grid-cols-2">
                {VERSIONS.map((v) => (
                  <a key={v.file} href={v.file} download className={`group ${PANEL} transition-colors hover:border-foreground/30 ${FOCUS}`}>
                    <div className={`flex h-36 items-center justify-center ${v.panel}`}>
                      <img src={v.file} alt={`thesvg ${v.name}`} className={`${v.img} w-auto max-w-[80%]`} />
                    </div>
                    <div className="flex items-center justify-between gap-3 p-3">
                      <div>
                        <p className="text-sm font-medium text-foreground">{v.name}</p>
                        <p className="text-xs text-muted-foreground">{v.note}</p>
                      </div>
                      <span className="text-xs font-medium text-foreground group-hover:underline">Download</span>
                    </div>
                  </a>
                ))}
              </div>
              <p className="mt-4 text-sm text-muted-foreground">
                Minimum size: mark 16 px, wordmark 24 px tall, lockup 32 px tall.
              </p>
            </Chapter>

            <Chapter
              id="share"
              no="03 Share images"
              title="Show thesvg where you post it."
              lede="Link previews, READMEs and slides: use these 1200 by 630 cards. Link them to thesvg.org and leave them uncropped and unedited."
            >
              <div className="grid gap-3 sm:grid-cols-3">
                {SHARE_IMAGES.map((v) => (
                  <a key={v.file} href={v.file} download className={`group ${PANEL} transition-colors hover:border-foreground/30 ${FOCUS}`}>
                    <div className={`flex aspect-[1200/630] items-center justify-center ${v.panel}`}>
                      <img src={v.file} alt={`thesvg share card, ${v.name.toLowerCase()}`} width={1200} height={630} loading="lazy" className="h-full w-full object-cover" />
                    </div>
                    <div className="flex items-center justify-between gap-3 p-3">
                      <div>
                        <p className="text-sm font-medium text-foreground">{v.name}</p>
                        <p className="text-xs text-muted-foreground">{v.note}</p>
                      </div>
                      <span className="text-xs font-medium text-foreground group-hover:underline">PNG</span>
                    </div>
                  </a>
                ))}
              </div>
              <dl className="mt-6 space-y-3">
                {SHARE_SNIPPETS.map((x) => (
                  <div key={x.label}>
                    <dt className="mb-1 text-xs font-medium text-muted-foreground">{x.label}</dt>
                    <dd>
                      <code className="block overflow-x-auto rounded-lg border border-border/60 bg-muted/30 px-3 py-2 font-mono text-xs text-foreground dark:border-white/[0.08]">
                        {x.code}
                      </code>
                    </dd>
                  </div>
                ))}
              </dl>
            </Chapter>

            <Chapter
              id="clear-space"
              no="04 Clear space"
              title="Give it room."
              lede="Keep a margin of half the orange square on every side. Nothing, not text, not another logo, enters it."
            >
              <div className={`mx-auto aspect-square max-w-sm bg-muted/20 p-4 ${PANEL}`}>
                <ClearSpaceDiagram />
              </div>
            </Chapter>

            <Chapter
              id="misuse"
              no="05 Misuse"
              title="What not to do to the mark."
              lede="The mark is the same everywhere. If a change is not in the versions chapter, it is not allowed."
            >
              <div className="grid gap-3 sm:grid-cols-3">
                {MISUSE.map((m) => (
                  <div key={m.label} className={PANEL}>
                    <div className="flex h-28 items-center justify-center bg-white">
                      <img src="/icon.svg" alt="" aria-hidden="true" className={`h-14 w-auto ${m.cls}`} />
                    </div>
                    <p className="flex items-start gap-2 p-3 text-xs text-muted-foreground">
                      <X className="mt-0.5 h-3.5 w-3.5 shrink-0 text-red-500" />
                      {m.label}
                    </p>
                  </div>
                ))}
              </div>
              <div className="mt-8 grid gap-6 sm:grid-cols-2">
                <ul className="space-y-2 text-sm text-muted-foreground">
                  {DOS.map((line) => (
                    <li key={line} className="flex gap-2">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                      {line}
                    </li>
                  ))}
                </ul>
                <ul className="space-y-2 text-sm text-muted-foreground">
                  {DONTS.map((line) => (
                    <li key={line} className="flex gap-2">
                      <X className="mt-0.5 h-4 w-4 shrink-0 text-red-500" />
                      {line}
                    </li>
                  ))}
                </ul>
              </div>
              <p className="mt-4 text-sm text-muted-foreground">
                Brand icons in the library belong to their owners. See the{" "}
                <Link href="/legal#trademarks" className="text-foreground underline underline-offset-2">
                  trademark notice
                </Link>
                .
              </p>
            </Chapter>

            <Chapter
              id="color"
              no="06 Color"
              title="One orange, two grounds."
              lede="Orange is the only color. Ink and paper swap places with the ground, and the orange never changes."
            >
              <div className="grid gap-3 sm:grid-cols-3">
                {COLORS.map((c) => (
                  <div key={c.hex} className={PANEL}>
                    <div className={`h-24 ${c.swatch}`} />
                    <div className="space-y-0.5 p-3">
                      <p className="text-sm font-medium text-foreground">{c.name}</p>
                      <p className="font-mono text-xs text-muted-foreground">{c.hex}</p>
                      <p className="font-mono text-xs text-muted-foreground">RGB {c.rgb}</p>
                      <p className="pt-1 text-xs text-muted-foreground">{c.role}</p>
                    </div>
                  </div>
                ))}
              </div>
            </Chapter>

            <Chapter
              id="type"
              no="07 Type"
              title="Inter, in two weights."
              lede="The name and this site are set in Inter. Regular for the, extra bold for SVG."
            >
              <div className={`bg-muted/20 p-8 ${PANEL}`}>
                <p className="text-5xl tracking-tight text-foreground sm:text-6xl">
                  <span className="font-normal">the</span>
                  <span className="font-extrabold text-orange-500">SVG</span>
                </p>
                <p className="mt-6 text-sm text-muted-foreground">
                  ABCDEFGHIJKLMNOPQRSTUVWXYZ
                  <br />
                  abcdefghijklmnopqrstuvwxyz 0123456789
                </p>
                <p className="mt-4 text-xs text-muted-foreground">
                  In running text write <span className="font-mono text-foreground">thesvg</span>, all lowercase.
                </p>
              </div>
            </Chapter>

            <Chapter
              id="official"
              no="08 Official channels"
              title="The only places we publish."
              lede="Anything else that uses our name, including look-alike sites, packages and extensions, is not run by us."
            >
              <ul className={`divide-y divide-border/60 dark:divide-white/[0.08] ${PANEL}`}>
                {OFFICIAL.map((item) => (
                  <li key={item.label}>
                    <a
                      href={withUtm(item.href, "brand_page")}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`flex items-center justify-between gap-3 px-4 py-3 text-sm transition-colors hover:bg-muted/40 ${FOCUS}`}
                    >
                      <span className="text-foreground">{item.label}</span>
                      <span className="flex items-center gap-1.5 font-mono text-xs text-muted-foreground">
                        {item.value}
                        <ExternalLink className="h-3 w-3" />
                      </span>
                    </a>
                  </li>
                ))}
              </ul>
              <p className="mt-6 max-w-xl text-sm leading-relaxed text-muted-foreground">
                The code is MIT, so forks are fine when they keep the notice. Using our name or logo to look like us is
                not. Tell us and we will look into it.
              </p>
              <div className="mt-4 flex flex-wrap gap-3 text-sm">
                <a
                  href="mailto:support@glincker.com?subject=thesvg%20brand%20report"
                  className={`inline-flex items-center gap-1.5 rounded-lg border border-border/60 px-3 py-2 text-foreground transition-colors hover:bg-muted/40 dark:border-white/[0.08] ${FOCUS}`}
                >
                  <Mail className="h-4 w-4" />
                  support@glincker.com
                </a>
                <Link
                  href="/legal"
                  className={`inline-flex items-center gap-1.5 rounded-lg border border-border/60 px-3 py-2 text-foreground transition-colors hover:bg-muted/40 dark:border-white/[0.08] ${FOCUS}`}
                >
                  <Shield className="h-4 w-4" />
                  Legal and takedowns
                </Link>
              </div>
            </Chapter>

            <Chapter
              id="verify"
              no="09 Verify before you trust"
              title="Check the address, not the look."
              lede="Anyone can copy a page layout in minutes. What they cannot copy is our domain, our npm scope or our GitHub organization. Check those before you download, install or sign in anywhere."
            >
              <h3 className="mb-3 text-sm font-semibold text-foreground">Our domain is exactly thesvg.org</h3>
              <ul className={`divide-y divide-border/60 dark:divide-white/[0.08] ${PANEL}`}>
                {LOOKALIKES.map((row) => (
                  <li key={row.host} className="flex items-start gap-3 px-4 py-3 text-sm">
                    {row.ok ? (
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                    ) : (
                      <X className="mt-0.5 h-4 w-4 shrink-0 text-red-500" />
                    )}
                    <div>
                      <p className="font-mono text-xs text-foreground">{row.host}</p>
                      <p className="text-xs text-muted-foreground">{row.note}</p>
                    </div>
                  </li>
                ))}
              </ul>

              <div className="mt-8 grid gap-8 sm:grid-cols-2">
                <div>
                  <h3 className="mb-3 text-sm font-semibold text-foreground">thesvg will never</h3>
                  <ul className="space-y-2 text-sm text-muted-foreground">
                    {NEVER.map((line) => (
                      <li key={line} className="flex gap-2">
                        <X className="mt-0.5 h-4 w-4 shrink-0 text-red-500" />
                        {line}
                      </li>
                    ))}
                  </ul>
                </div>
                <div>
                  <h3 className="mb-3 text-sm font-semibold text-foreground">If something feels off</h3>
                  <ul className="space-y-2 text-sm text-muted-foreground">
                    {[
                      "Close the page and do not enter anything.",
                      "Check the address bar against the list above.",
                      "Report it to support@glincker.com with the link.",
                    ].map((line) => (
                      <li key={line} className="flex gap-2">
                        <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                        {line}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <h3 className="mt-8 mb-3 text-sm font-semibold text-foreground">How to check each channel</h3>
              <dl className="space-y-3 text-sm">
                {CHECKS.map((c) => (
                  <div key={c.what} className="border-b border-border/60 pb-3 dark:border-white/[0.08]">
                    <dt className="font-medium text-foreground">{c.what}</dt>
                    <dd className="text-muted-foreground">{c.how}</dd>
                  </div>
                ))}
              </dl>
            </Chapter>

            <Chapter
              id="family"
              no="10 The family"
              title="Made by GLINR Studios."
              lede="thesvg is one of the GLINR Studios products. The byline lockup carries the studio wordmark. The studio has its own brand guidelines."
            >
              <a
                href={withUtm("https://glinr.com/branding", "brand_page")}
                target="_blank"
                rel="noopener noreferrer"
                className={`inline-flex items-center gap-1.5 rounded-lg border border-border/60 px-3 py-2 text-sm text-foreground transition-colors hover:bg-muted/40 dark:border-white/[0.08] ${FOCUS}`}
              >
                GLINR Studios brand guidelines
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </Chapter>
          </div>
        </div>
      </SidebarShell>
    </Suspense>
  );
}
