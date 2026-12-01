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

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5 sm:flex-row sm:items-baseline sm:gap-4">
      <dt className="w-32 shrink-0 text-xs font-medium uppercase tracking-wide text-muted-foreground">
        {label}
      </dt>
      <dd className="min-w-0 break-words text-sm text-foreground">{children}</dd>
    </div>
  );
}

function ExtLink({ href }: { href: string }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex max-w-full items-center gap-1 break-all text-foreground underline underline-offset-2 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      {href.replace(/^https?:\/\//i, "").replace(/\/$/, "")}
      <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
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
    <section
      aria-labelledby="provenance-heading"
      className={cn("mx-auto w-full max-w-7xl px-4 pb-8 sm:px-6", className)}
    >
      <div className="rounded-xl border border-border bg-card p-4 sm:p-5">
        <div className="flex flex-wrap items-center gap-2">
          <h2 id="provenance-heading" className="text-sm font-semibold text-foreground">
            Provenance
          </h2>
          {p.status && (
            <span
              className={cn(
                "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium",
                official
                  ? "border-emerald-500/40 text-emerald-600 dark:text-emerald-400"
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
          <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
            {official
              ? "Official means the brand publishes guidelines. It does not prove this exact file came from them."
              : "Community contributed means we have no brand guidelines on file for this logo."}{" "}
            <Link href="/brand#verify" className="text-foreground underline underline-offset-2">
              Check you are on thesvg.org
            </Link>
          </p>
        )}
        {hasRows && (
          <dl className="mt-3 flex flex-col gap-2.5">
            {p.sourceUrl && <Row label="Source"><ExtLink href={p.sourceUrl} /></Row>}
            {p.guidelinesUrl && <Row label="Brand guidelines"><ExtLink href={p.guidelinesUrl} /></Row>}
            {p.license && <Row label="License">{p.license}</Row>}
            {p.dateAdded && <Row label="Date added">{p.dateAdded}</Row>}
            {p.variants.length > 0 && <Row label="Variants">{p.variants.join(", ")}</Row>}
          </dl>
        )}
      </div>
    </section>
  );
}
