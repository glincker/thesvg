import { CHAPTERS, IDEAS, MOVES, NEWS, NEXT_UP } from "@/data/recap-2026-story";

function SourceLink({ label, url }: { label: string; url: string }) {
  return (
    <a href={url} target="_blank" rel="noopener noreferrer" className="text-xs text-muted-foreground underline-offset-4 hover:underline">
      {label}
    </a>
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

/** Every claim in the fall-through scene links back to where it came from. */
export function Sources() {
  const groups = [
    { name: "The marks that moved", items: CHAPTERS.map((c) => ({ title: c.title, ...c.source })) },
    { name: "Also on the move", items: MOVES.map((m) => ({ title: m.slug, ...m.source })) },
    { name: "Around the icon world", items: NEWS.map((n) => ({ title: n.title, ...n.source })) },
  ];
  return (
    <section id="sources" className="py-16" aria-labelledby="sources-title">
      <h2 id="sources-title" className="text-3xl font-bold tracking-tight">Sources</h2>
      <div className="mt-8 grid gap-10 sm:grid-cols-3">
        {groups.map((group) => (
          <div key={group.name}>
            <h3 className="text-sm font-semibold">{group.name}</h3>
            <ul className="mt-3 space-y-2">
              {group.items.map((item) => (
                <li key={`${item.title}-${item.url}`} className="text-sm">
                  <span className="text-muted-foreground capitalize">{item.title.replace(/-/g, " ")}: </span>
                  <SourceLink label={item.label} url={item.url} />
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}

export function Next() {
  return (
    <section id="2027" className="py-24" aria-labelledby="next-title">
      <p className="font-mono text-xs tracking-widest text-orange-600 uppercase">next</p>
      <h2 id="next-title" className="mt-3 text-5xl font-bold tracking-tighter sm:text-7xl">2027, get ready.</h2>
      <p className="mt-4 max-w-xl text-muted-foreground">Starting 2027, theSVG expands from logos and icons into the wider world of design.</p>
      <ul className="mt-10 grid gap-4 sm:grid-cols-2">
        {NEXT_UP.map((item, i) => (
          <li key={item.title} className="recap-reveal rounded-3xl border border-border bg-card p-6">
            <span className="font-mono text-xs text-orange-600">{String(i + 1).padStart(2, "0")}</span>
            <h3 className="mt-2 text-xl font-semibold tracking-tight">{item.title}</h3>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{item.body}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
