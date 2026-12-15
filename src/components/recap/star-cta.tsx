"use client";

import { useEffect } from "react";
import { BrandName } from "@/components/brand-name";
import { UiGlyph } from "@/components/ui-glyph";
import { GITHUB_REPO, formatStarCount, formatStarCountExact } from "@/lib/github-stars";
import { withUtm } from "@/lib/external-link";
import { trackStarCta } from "@/lib/track-star-cta";

const SEGMENTS = 10;
const MILESTONE_STEP = 1000;
const REPO_URL = `https://github.com/${GITHUB_REPO}`;

/** The last screen of the recap: the mission, how far the project has come, and one clear ask. */
export function StarCta({ stars }: Readonly<{ stars: number | null }>) {
  useEffect(() => {
    trackStarCta("recap", "viewed", stars);
  }, [stars]);

  const next = stars === null ? null : (Math.floor(stars / MILESTONE_STEP) + 1) * MILESTONE_STEP;
  const filled = stars === null || next === null ? 0 : Math.floor(((stars % MILESTONE_STEP) / MILESTONE_STEP) * SEGMENTS);

  return (
    <section aria-labelledby="mission-title" className="relative mt-16 overflow-hidden rounded-[2rem] border border-white/10 bg-[#0a0a0a] p-6 text-[#fbf8f4] sm:p-12">
      <p className="font-mono text-xs tracking-widest text-orange-400 uppercase">our mission</p>
      <h3 id="mission-title" className="mt-3 max-w-3xl text-4xl leading-[1.05] font-bold tracking-tighter sm:text-6xl">
        Every brand deserves a place. <span className="text-orange-500">Free, open, for everyone.</span>
      </h3>
      <p className="mt-5 max-w-2xl text-lg text-neutral-300">
        No gatekeeping and no paywall. A star is the simplest way to say this should exist, and it is how more designers and developers find it.
      </p>
      <div className="mt-8 flex flex-wrap items-center gap-4">
        <a
          href={withUtm(REPO_URL, "recap_finale")}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => trackStarCta("recap", "clicked", stars)}
          className="inline-flex items-center gap-3 rounded-full bg-orange-500 px-7 py-3.5 text-base font-semibold text-neutral-950 shadow-[0_10px_40px_-10px_rgba(249,115,22,0.8)] transition hover:-translate-y-0.5 hover:bg-orange-400"
        >
          <UiGlyph name="star" className="size-5" plain />
          Star <BrandName /> on GitHub
          {stars !== null && <span className="rounded-full bg-neutral-950/15 px-2.5 py-0.5 text-sm tabular-nums">{formatStarCount(stars)}</span>}
        </a>
        <a href={`${REPO_URL}/issues/new/choose`} target="_blank" rel="noopener noreferrer" className="rounded-full border border-white/20 px-6 py-3.5 text-base font-semibold transition hover:-translate-y-0.5 hover:bg-white/10">
          Request an icon
        </a>
      </div>
      {stars !== null && next !== null && (
        <div className="mt-10 max-w-xl" role="img" aria-label={`${formatStarCountExact(stars)} stars, next milestone ${formatStarCountExact(next)}`}>
          <div className="flex gap-1.5">
            {Array.from({ length: SEGMENTS }, (_, i) => (
              <span key={i} className={i < filled ? "h-2 flex-1 rounded-full bg-orange-500" : "h-2 flex-1 rounded-full bg-white/15"} />
            ))}
          </div>
          <p className="mt-3 text-sm text-neutral-400">
            {formatStarCountExact(stars)} stars today. Next milestone: {formatStarCountExact(next)}.
          </p>
        </div>
      )}
    </section>
  );
}
