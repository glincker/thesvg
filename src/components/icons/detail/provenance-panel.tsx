import Link from "next/link";
import type { ReactNode } from "react";
import { ExternalLink, ShieldCheck, Users } from "@/components/own-icons";
import { getProvenance } from "@/lib/provenance";
import type { IconEntry } from "@/lib/icons";
import { cn } from "@/lib/utils";

interface ProvenancePanelProps {
  icon: IconEntry;
  className?: string;
}

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <dt className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">{label}</dt>
      <dd className="min-w-0 text-sm text-foreground">{children}</dd>
    </div>
  );
}

function hostOf(href: string): string {
  try {
    return new URL(href).hostname.replace(/^www\./i, "");
  } catch {
    return href;
  }
}

// Chip shows the hostname only so long paths never blow the layout; the full URL stays in title.
function LinkChip({ href }: { href: string }) {
  return (
    <a
      href={href}
      title={href}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex max-w-full items-center gap-1.5 rounded-lg border border-border/60 bg-background/40 px-2.5 py-1 text-sm text-foreground transition-colors hover:border-border hover:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring dark:border-white/[0.08]"
    >
      <span className="min-w-0 truncate">{hostOf(href)}</span>
      <ExternalLink className="h-3 w-3 shrink-0 text-muted-foreground" aria-hidden="true" />
    </a>
  );
}

/** Where this logo came from and whether it is official, from existing data only. */
export function ProvenancePanel({ icon, className }: ProvenancePanelProps) {
  const p = getProvenance(icon);
  const hasRows = p.sourceUrl || p.guidelinesUrl || p.license || p.dateAdded || p.variants.length > 0;
  if (!p.status && !hasRows) return null;

  const official = p.status === "official";
  return (
    <div className={cn("mx-auto w-full max-w-5xl px-4 pb-8 sm:px-6", className)}>
      <section
        aria-labelledby="provenance-heading"
        className="rounded-2xl border border-border/40 bg-card/30 dark:border-white/[0.06] dark:bg-white/[0.02]"
      >
        <div className="flex flex-col gap-3 p-5 sm:p-6">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <h2 id="provenance-heading" className="flex items-center gap-2 text-sm font-semibold text-foreground">
              <ShieldCheck className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
              Provenance
            </h2>
            {p.status && (
              <span
                className={cn(
                  "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium",
                  official
                    ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                    : "border-border text-muted-foreground",
                )}
              >
                {official ? (
                  <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                ) : (
                  <Users className="h-3 w-3" aria-hidden="true" />
                )}
                {official ? "Official brand asset" : "Community contributed"}
              </span>
            )}
          </div>
          {p.status && (
            <p className="max-w-3xl text-xs leading-relaxed text-muted-foreground">
              {official
                ? "Official means the brand publishes guidelines. It does not prove this exact file came from them."
                : "Community contributed means we have no brand guidelines on file for this logo."}{" "}
              <Link href="/brand#verify" className="text-foreground underline underline-offset-2">
                Check you are on thesvg.org
              </Link>
            </p>
          )}
        </div>
        {hasRows && (
          <dl className="grid gap-x-8 gap-y-5 border-t border-border/40 p-5 dark:border-white/[0.06] sm:p-6 md:grid-cols-2">
            {p.sourceUrl && <Fact label="Source"><LinkChip href={p.sourceUrl} /></Fact>}
            {p.guidelinesUrl && <Fact label="Brand guidelines"><LinkChip href={p.guidelinesUrl} /></Fact>}
            {p.license && (
              <Fact label="License">
                <span className="inline-flex rounded-md bg-muted px-2 py-0.5 text-xs font-medium">{p.license}</span>
              </Fact>
            )}
            {p.dateAdded && <Fact label="Date added">{p.dateAdded}</Fact>}
            {p.variants.length > 0 && (
              <Fact label="Variants">
                <ul className="flex flex-wrap gap-1.5">
                  {p.variants.map((v) => (
                    <li key={v} className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs">
                      {v}
                    </li>
                  ))}
                </ul>
              </Fact>
            )}
          </dl>
        )}
      </section>
    </div>
  );
}
