import Link from "next/link";
import type { ReactNode } from "react";
import { MarkField } from "@/components/mark-field";
import { NEXT_UP } from "@/data/recap-2026-story";

const GLASS = "border border-white/20 bg-white/10 backdrop-blur-md shadow-[inset_0_1px_0_rgba(255,255,255,0.35),0_18px_40px_-18px_rgba(0,0,0,0.6)]";

interface FinaleProps {
  markHexes: string;
  children: ReactNode;
}

/** The ending: the dot mark alive behind the headline, the 2027 directions as glass chips, then the share card. */
export function Finale({ markHexes, children }: Readonly<FinaleProps>) {
  return (
    <section id="share" aria-labelledby="finale-title" className="relative isolate my-16 overflow-hidden rounded-[2.5rem] bg-neutral-950 px-6 py-20 text-[#fbf8f4] sm:px-14 sm:py-28">
      <div className="pointer-events-none absolute -top-40 -right-40 -z-10 h-[40rem] w-[40rem] rounded-full bg-orange-500/25 blur-3xl" />
      <div className="relative min-h-[34rem]">
      <MarkField hexes={markHexes} tone="dark" className="absolute inset-y-0 -right-[18%] -z-10 w-[85%] sm:right-0 sm:w-[56%]" />
      <div className="relative max-w-xl">
        <p className="recap-reveal font-mono text-xs tracking-widest text-orange-400 uppercase">year two</p>
        <h2 id="finale-title" className="recap-reveal mt-4 text-6xl leading-[1.02] font-bold tracking-tighter sm:text-8xl">
          Year two<br />
          <span className="mt-1 inline-block rounded-2xl bg-orange-500 px-3 text-neutral-950">starts now.</span>
        </h2>
        <p className="recap-reveal mt-6 max-w-md text-lg text-neutral-300">
          Starting 2027, theSVG expands from logos and icons into the wider world of design.
        </p>
        <ul className="mt-8 flex flex-wrap gap-2">
          {NEXT_UP.map((item) => (
            <li key={item.title} className={`recap-reveal rounded-full px-4 py-2 text-sm font-medium ${GLASS}`}>{item.title}</li>
          ))}
        </ul>
        <div className="mt-10 flex flex-wrap gap-3">
          <Link href="/submit" className="rounded-full bg-orange-500 px-6 py-3 text-sm font-semibold text-neutral-950 shadow-[0_10px_40px_-10px_rgba(249,115,22,0.8)] transition hover:-translate-y-0.5 hover:bg-orange-400">Submit an icon</Link>
          <Link href="/" className={`rounded-full px-6 py-3 text-sm font-semibold text-[#fbf8f4] transition hover:-translate-y-0.5 ${GLASS}`}>Browse the library</Link>
        </div>
      </div>
      </div>

      <div className="relative mt-16 rounded-3xl bg-[#f5f3ef] p-6 text-neutral-900 shadow-2xl sm:p-10">
        <h3 className="text-3xl font-bold tracking-tight sm:text-4xl">Share your 2026</h3>
        <p className="mt-2 max-w-xl text-neutral-600">A card with your stack and the numbers, drawn in your browser. Post it, download it, or save it as a short video.</p>
        <div className="mt-8">{children}</div>
      </div>
    </section>
  );
}
