import { withBrand } from "@/components/brand-name";

export interface Achievement {
  value: string;
  label: string;
  /** Brand icon slug shown on the badge. */
  icon: string;
}

/** The year's wins in one glance, at the bottom of the recap, ready to screenshot and share. */
export function Achievements({ items }: Readonly<{ items: Achievement[] }>) {
  return (
    <section aria-labelledby="wins-title" className="relative mt-16">
      <p className="font-mono text-xs tracking-widest text-orange-400 uppercase">what we are celebrating</p>
      <h3 id="wins-title" className="mt-3 text-4xl font-bold tracking-tighter sm:text-5xl">
        {withBrand("theSVG in 2026, at a glance.")}
      </h3>
      <ul className="mt-8 grid grid-cols-2 gap-px overflow-hidden rounded-3xl border border-white/10 bg-white/10 sm:grid-cols-3 lg:grid-cols-4">
        {items.map((item) => (
          <li key={item.label} className="recap-reveal group relative bg-[#0a0a0a] p-5 transition-colors hover:bg-[#15110d] sm:p-7">
            <span className="flex size-9 items-center justify-center rounded-xl bg-white p-1.5 shadow-[0_8px_20px_-10px_rgba(0,0,0,0.8)]">
              <img src={`/icons/${item.icon}/default.svg`} alt="" className="size-full object-contain" />
            </span>
            <p className="mt-5 text-4xl leading-none font-bold tracking-tighter text-[#fbf8f4] tabular-nums sm:text-5xl">{item.value}</p>
            <p className="mt-2 text-sm text-neutral-400 transition-colors group-hover:text-orange-300">{item.label}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
