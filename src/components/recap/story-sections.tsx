import Link from "next/link";
import { CHAPTERS, IDEAS, MOVES, NEWS, WALL_SLUGS, type Chapter } from "@/data/recap-2026-story";
import { getIconBySlug, type IconEntry } from "@/lib/icons";
import { LogoTile } from "./logo-tile";

const WALL_ROWS = 3;

function must(slug: string): IconEntry | undefined {
  return getIconBySlug(slug);
}

function SourceLink({ label, url }: { label: string; url: string }) {
  return (
    <a href={url} target="_blank" rel="noopener noreferrer" className="text-xs text-muted-foreground underline-offset-4 hover:underline">
      {label}
    </a>
  );
}

/** Three rows of real logos that drift sideways as the page scrolls, opposite directions. */
export function LogoWall() {
  const icons = WALL_SLUGS.map(must).filter((i): i is IconEntry => Boolean(i));
  const rows = Array.from({ length: WALL_ROWS }, (_, r) => icons.filter((_, i) => i % WALL_ROWS === r));
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 -z-10 flex h-full flex-col justify-center gap-4 overflow-hidden opacity-[0.12] [mask-image:linear-gradient(to_bottom,transparent,black_25%,black_75%,transparent)]">
      {rows.map((row, r) => (
        <div key={r} className={r % 2 === 0 ? "recap-drift-a flex w-max gap-4" : "recap-drift-b flex w-max gap-4"}>
          {[...row, ...row].map((icon, i) => (
            <LogoTile key={`${icon.slug}-${i}`} src={icon.variants.default} alt="" eager className="h-20 w-20 shrink-0" />
          ))}
        </div>
      ))}
    </div>
  );
}

function ChapterStage({ chapter }: { chapter: Chapter }) {
  const before = must(chapter.before);
  const after = must(chapter.after);
  if (!before || !after) return null;
  return (
    <article className="recap-chapter" aria-labelledby={`ch-${chapter.id}`}>
      <div className="recap-chapter-inner">
        <div className="recap-chapter-head">
          <p className="text-sm tracking-wide text-muted-foreground uppercase">
            {chapter.date}
            {chapter.confidence === "reported" ? " · reported" : ""}
          </p>
          <h3 id={`ch-${chapter.id}`} className="mt-2 text-4xl font-bold tracking-tight sm:text-6xl">{chapter.title}</h3>
        </div>
        <div className="recap-pair">
          <figure className="recap-before">
            <LogoTile src={before.variants.default} alt={`${chapter.title} before`} className="h-56 w-56 sm:h-72 sm:w-72" />
            <figcaption className="mt-3 text-center text-sm text-muted-foreground">before</figcaption>
          </figure>
          <figure className="recap-after">
            <LogoTile src={after.variants.default} alt={`${chapter.title} now`} className="h-56 w-56 sm:h-72 sm:w-72" />
            <figcaption className="mt-3 text-center text-sm text-muted-foreground">now</figcaption>
          </figure>
        </div>
        <div className="recap-chapter-note">
          <p className="max-w-md text-base leading-relaxed text-muted-foreground">{chapter.note}</p>
          <div className="mt-3">
            <SourceLink {...chapter.source} />
          </div>
        </div>
      </div>
    </article>
  );
}

export function Chapters() {
  return (
    <section aria-labelledby="chapters" className="py-8">
      <div className="py-16">
        <h2 id="chapters" className="text-3xl font-bold tracking-tight">The marks that moved</h2>
        <p className="mt-2 max-w-xl text-muted-foreground">Scroll to watch each logo change. Where a source only reports the change rather than announcing it, we say so.</p>
      </div>
      {CHAPTERS.map((chapter) => (
        <ChapterStage key={chapter.id} chapter={chapter} />
      ))}
    </section>
  );
}

export function Moves() {
  return (
    <section aria-labelledby="moves" className="py-16">
      <h2 id="moves" className="text-3xl font-bold tracking-tight">Also on the move</h2>
      <ul className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2">
        {MOVES.map((move) => {
          const icon = must(move.slug);
          if (!icon) return null;
          return (
            <li key={move.slug} className="recap-reveal flex items-center gap-4 rounded-xl border border-border bg-card p-4">
              <LogoTile src={icon.variants.default} alt={icon.title} className="h-16 w-16 shrink-0 p-3" />
              <div className="min-w-0">
                <div className="flex items-baseline gap-2">
                  <Link href={`/icon/${icon.slug}`} className="font-semibold hover:underline">{icon.title}</Link>
                  <span className="text-xs text-muted-foreground">{move.date}</span>
                </div>
                <p className="text-sm text-muted-foreground">{move.note}</p>
                <SourceLink {...move.source} />
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export function NewsRail() {
  return (
    <section aria-labelledby="news" className="recap-rail">
      <div className="recap-rail-inner">
        <div className="py-10">
          <h2 id="news" className="text-3xl font-bold tracking-tight">Around the icon world</h2>
          <p className="mt-2 max-w-xl text-muted-foreground">Libraries, tools, the web platform and the arguments, each with its source.</p>
        </div>
        <ul className="recap-track">
          {NEWS.map((item) => (
            <li key={item.title} className="recap-card">
              <p className="text-xs tracking-wide text-muted-foreground uppercase">{item.tag} · {item.date}</p>
              <h3 className="mt-3 text-xl font-semibold tracking-tight">{item.title}</h3>
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{item.takeaway}</p>
              <div className="mt-4">
                <SourceLink {...item.source} />
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export function Ideas() {
  return (
    <section aria-labelledby="ideas" className="py-16">
      <h2 id="ideas" className="text-3xl font-bold tracking-tight">Ideas worth keeping</h2>
      <ol className="mt-10 space-y-16">
        {IDEAS.map((idea, i) => (
          <li key={idea.heading} className="recap-reveal grid gap-4 sm:grid-cols-[5rem_1fr]">
            <span className="text-5xl font-bold text-muted-foreground/40 tabular-nums">{String(i + 1).padStart(2, "0")}</span>
            <div>
              <h3 className="text-2xl font-semibold tracking-tight sm:text-3xl">{idea.heading}</h3>
              <p className="mt-3 max-w-2xl leading-relaxed text-muted-foreground">{idea.body}</p>
              <div className="mt-3">
                <SourceLink {...idea.source} />
              </div>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
