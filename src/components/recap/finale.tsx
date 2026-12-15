import Link from "next/link";
import { BrandName, withBrand } from "@/components/brand-name";
import type { ReactNode } from "react";
import { MarkField } from "@/components/mark-field";
import { BrandMark } from "@/components/recap/brand-mark";
import { COMING_SOON, NEXT_UP } from "@/data/recap-2026-story";
import { Achievements, type Achievement } from "./achievements";
import { MUSIC_CREDIT } from "@/lib/recap-music";
import { StarCta } from "./star-cta";
import { VisitorCount } from "./visitor-count";

const GLASS = "border border-white/20 bg-white/10 backdrop-blur-md shadow-[inset_0_1px_0_rgba(255,255,255,0.35),0_18px_40px_-18px_rgba(0,0,0,0.6)]";
const FOOTER_LINKS: [string, string][] = [
  ["Browse icons", "/"],
  ["Submit an icon", "/submit"],
  ["Docs", "/docs"],
  ["GitHub", "https://github.com/glincker/thesvg"],
];

interface FinaleProps {
  stars: number | null;
  achievements: Achievement[];
  markHexes: string;
  children: ReactNode;
}

/** The ending: a full-width dark finale that curves in from the page, the dot mark alive behind the headline, the share card, then the footer. */
export function Finale({ markHexes, stars, achievements, children }: Readonly<FinaleProps>) {
  return (
    <section id="share" aria-labelledby="finale-title" className="relative isolate mt-16 overflow-hidden rounded-t-[3.5rem] bg-neutral-950 text-[#fbf8f4] sm:rounded-t-[5rem]">
      <div className="pointer-events-none absolute -top-40 -right-40 -z-10 h-[44rem] w-[44rem] rounded-full bg-orange-500/25 blur-3xl" />
      <div className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-px bg-gradient-to-r from-transparent via-orange-400/60 to-transparent" />
      <div className="mx-auto max-w-5xl px-6 pt-20 sm:px-10 sm:pt-28">
        <div className="relative min-h-[34rem]">
          <MarkField hexes={markHexes} tone="dark" className="absolute inset-y-0 -right-[18%] -z-10 w-[85%] sm:right-0 sm:w-[56%]" />
          <div className="relative max-w-xl">
            <p className="recap-reveal font-mono text-xs tracking-widest text-orange-400 uppercase">year two</p>
            <h2 id="finale-title" className="recap-reveal mt-4 text-6xl leading-[1.02] font-bold tracking-tighter sm:text-8xl">
              Year two<br />
              <span className="mt-1 inline-block rounded-2xl bg-orange-500 px-3 text-neutral-950">starts now.</span>
            </h2>
            <p className="recap-reveal mt-6 max-w-md text-lg text-neutral-300">{withBrand("Starting 2027, theSVG expands from logos and icons into the wider world of design.")}</p>
            <ul className="mt-8 flex flex-wrap gap-2">
              {NEXT_UP.map((item) => (
                <li key={item.title} className={`recap-reveal rounded-full px-4 py-2 text-sm font-medium ${GLASS}`}>{item.title}</li>
              ))}
            </ul>
            <p className="recap-reveal mt-5 text-sm font-medium text-orange-300">{COMING_SOON}.</p>
            <div className="mt-10 flex flex-wrap gap-3">
              <Link href="/submit" className="rounded-full bg-orange-500 px-6 py-3 text-sm font-semibold text-neutral-950 shadow-[0_10px_40px_-10px_rgba(249,115,22,0.8)] transition hover:-translate-y-0.5 hover:bg-orange-400">Submit an icon</Link>
              <Link href="/" className={`rounded-full px-6 py-3 text-sm font-semibold text-[#fbf8f4] transition hover:-translate-y-0.5 ${GLASS}`}>Browse the library</Link>
            </div>
          </div>
        </div>

        <div className="relative mt-16 rounded-[2rem] bg-[#f5f3ef] p-6 text-neutral-900 shadow-2xl sm:p-10">
          <h3 className="text-3xl font-bold tracking-tight sm:text-4xl">Share your 2026</h3>
          <p className="mt-2 max-w-xl text-neutral-600">A card with your stack and the numbers, drawn in your browser. Post it, download it, or save it as a GIF or short video.</p>
          <div className="mt-8">{children}</div>
        </div>

        <Achievements items={achievements} />

        <StarCta stars={stars} />

        <VisitorCount />

        <footer className="mt-20 border-t border-white/10 py-10">
          <div className="flex flex-col items-start justify-between gap-8 sm:flex-row sm:items-center">
            <div className="flex items-center gap-3">
              <BrandMark orange className="size-8 text-[#fbf8f4]" />
              <div>
                <p className="text-lg font-bold tracking-tight"><BrandName /></p>
                <p className="flex items-center gap-1.5 text-xs text-neutral-400">
                  by glinr studios
                  <img src="/icons/glinr/default.svg" alt="" className="size-3.5" />
                </p>
              </div>
            </div>
            <nav aria-label="Footer" className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-neutral-300">
              {FOOTER_LINKS.map(([label, href]) =>
                href.startsWith("http") ? (
                  <a key={label} href={href} target="_blank" rel="noopener noreferrer" className="transition hover:text-orange-300">{label}</a>
                ) : (
                  <Link key={label} href={href} className="transition hover:text-orange-300">{label}</Link>
                ),
              )}
            </nav>
          </div>
          <p className="mt-8 text-xs text-neutral-500">{withBrand("Logos belong to their owners. theSVG is open source. See you in 2027. Music: " + MUSIC_CREDIT + ".")}</p>
        </footer>
      </div>
    </section>
  );
}
