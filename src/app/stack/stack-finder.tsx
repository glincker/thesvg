"use client";

import { useCallback, useId, useMemo, useState } from "react";
import { Check, Copy, Download } from "@/components/own-icons";
import { loadIconsManifest } from "@/lib/icons-manifest";
import { parseStackInput, type StackParseError } from "@/lib/stack-parse";
import { buildStackIndex, matchStack, type StackResult } from "@/lib/stack-match";
import { htmlImages, markdownBadges, reactImport, type StackPick } from "@/lib/stack-export";
import { buildZip } from "@/lib/stack-zip";
import { STACK_MAX_INPUT_CHARS, STACK_VARIANTS } from "@/lib/stack-constants";

const ERROR_TEXT: Record<StackParseError, string> = {
  empty: "Paste a package.json or a list of names first.",
  "invalid-json": "That looks like JSON but it does not parse. Check for a missing brace or a trailing comma.",
  "no-dependencies": "No dependencies, devDependencies, peerDependencies or optionalDependencies found in that JSON.",
};

const BUTTON =
  "inline-flex items-center gap-1.5 rounded-lg border border-border/60 bg-card px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-500 disabled:cursor-not-allowed disabled:opacity-50";

function availableVariants(variants: Record<string, string | undefined>): string[] {
  return STACK_VARIANTS.filter((v) => Boolean(variants[v]));
}

export function StackFinder() {
  const inputId = useId();
  const unmatchedId = useId();
  const [text, setText] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "done">("idle");
  const [message, setMessage] = useState("");
  const [result, setResult] = useState<StackResult | null>(null);
  const [total, setTotal] = useState(0);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [variants, setVariants] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState("");

  const run = useCallback(async () => {
    const parsed = parseStackInput(text);
    if (parsed.error) {
      setMessage(ERROR_TEXT[parsed.error]);
      setResult(null);
      setStatus("idle");
      return;
    }
    setStatus("loading");
    setMessage("");
    try {
      const icons = await loadIconsManifest();
      const next = matchStack(buildStackIndex(icons), parsed.names);
      setResult(next);
      setTotal(parsed.names.length);
      setSelected(new Set(next.matches.map((m) => m.icon.slug)));
      setVariants({});
      setNotice(parsed.truncated ? "Only the first names were checked, the list was too long." : "");
      setStatus("done");
    } catch {
      setMessage("Could not load the icon registry. Check your connection and try again.");
      setStatus("idle");
    }
  }, [text]);

  const picks = useMemo<StackPick[]>(() => {
    if (!result) return [];
    return result.matches
      .filter((m) => selected.has(m.icon.slug))
      .map((m) => ({ slug: m.icon.slug, title: m.icon.title, variant: variants[m.icon.slug] ?? "default", variants: m.icon.variants }));
  }, [result, selected, variants]);

  const copy = useCallback(async (label: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setNotice(`Copied ${label}.`);
    } catch {
      setNotice("Copy was blocked by the browser. Select the text and copy it by hand.");
    }
  }, []);

  const downloadZip = useCallback(async () => {
    if (!result) return;
    setNotice("Building zip...");
    try {
      const files = await Promise.all(
        result.matches
          .filter((m) => selected.has(m.icon.slug))
          .map(async (m) => {
            const variant = variants[m.icon.slug] ?? "default";
            const path = m.icon.variants[variant] ?? m.icon.variants.default;
            const res = await fetch(path);
            if (!res.ok) throw new Error(`${res.status}`);
            return { name: `${m.icon.slug}-${variant}.svg`, data: new Uint8Array(await res.arrayBuffer()) };
          }),
      );
      const blob = new Blob([buildZip(files).buffer as ArrayBuffer], { type: "application/zip" });
      const href = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = href;
      a.download = "thesvg-stack.zip";
      a.click();
      URL.revokeObjectURL(href);
      setNotice(`Downloaded ${files.length} SVGs.`);
    } catch {
      setNotice("Could not fetch every SVG for the zip. Try again.");
    }
  }, [result, selected, variants]);

  const toggle = (slug: string) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(slug)) next.delete(slug);
      else next.add(slug);
      return next;
    });

  const none = picks.length === 0;

  return (
    <div className="space-y-8">
      <section aria-labelledby={`${inputId}-heading`} className="space-y-3">
        <h2 id={`${inputId}-heading`} className="sr-only">
          Your stack
        </h2>
        <label htmlFor={inputId} className="block text-sm font-medium text-foreground">
          package.json or a list of names
        </label>
        <textarea
          id={inputId}
          dir="ltr"
          value={text}
          onChange={(e) => setText(e.target.value)}
          maxLength={STACK_MAX_INPUT_CHARS}
          rows={10}
          spellCheck={false}
          autoComplete="off"
          placeholder={'{ "dependencies": { "react": "^19", "next": "^15" } }\n\nor\n\nreact, next, tailwindcss, stripe'}
          className="w-full rounded-xl border border-border/60 bg-card/50 p-3 font-mono text-xs leading-relaxed text-foreground placeholder:text-muted-foreground/50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-500"
        />
        <div className="flex flex-wrap items-center gap-3">
          <button type="button" onClick={run} disabled={status === "loading"} className={BUTTON}>
            {status === "loading" ? "Finding logos..." : "Find logos"}
          </button>
          <p className="text-xs text-muted-foreground">
            Parsed and matched in your browser. Nothing is uploaded or logged.
          </p>
        </div>
        <p role="alert" className="min-h-4 text-xs text-red-500">
          {message}
        </p>
      </section>

      {result && status === "done" && (
        <section aria-labelledby="stack-results" className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 id="stack-results" className="text-lg font-semibold tracking-tight">
              {result.matchedNames} of {total} names matched, {result.matches.length} logos
            </h2>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                className={BUTTON}
                onClick={() => setSelected(new Set(result.matches.map((m) => m.icon.slug)))}
              >
                Select all
              </button>
              <button type="button" className={BUTTON} onClick={() => setSelected(new Set())}>
                Select none
              </button>
            </div>
          </div>

          <div className="flex flex-wrap gap-2" role="group" aria-label="Export selected logos">
            <button type="button" className={BUTTON} disabled={none} onClick={() => copy("markdown badges", markdownBadges(picks))}>
              <Copy className="size-3.5" /> Markdown badges
            </button>
            <button type="button" className={BUTTON} disabled={none} onClick={() => copy("HTML img row", htmlImages(picks))}>
              <Copy className="size-3.5" /> HTML img row
            </button>
            <button type="button" className={BUTTON} disabled={none} onClick={() => copy("React import", reactImport(picks))}>
              <Copy className="size-3.5" /> React import
            </button>
            <button type="button" className={BUTTON} disabled={none} onClick={downloadZip}>
              <Download className="size-3.5" /> Download zip
            </button>
          </div>
          <p role="status" aria-live="polite" className="min-h-4 text-xs text-muted-foreground">
            {notice}
          </p>

          {result.matches.length > 0 && (
            <ul className="grid grid-cols-1 gap-3 min-[480px]:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
              {result.matches.map((m) => {
                const slug = m.icon.slug;
                const options = availableVariants(m.icon.variants);
                const variant = variants[slug] ?? "default";
                const src = m.icon.variants[variant] ?? m.icon.variants.default;
                const checked = selected.has(slug);
                return (
                  <li
                    key={slug}
                    className="flex flex-col gap-2 rounded-xl border border-border/50 bg-card/50 p-3 [content-visibility:auto]"
                  >
                    <label className="flex cursor-pointer items-center gap-2 text-sm font-medium text-foreground">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggle(slug)}
                        className="size-4 accent-orange-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-500"
                      />
                      <span className="truncate">{m.icon.title}</span>
                    </label>
                    <div className="flex h-20 items-center justify-center rounded-lg bg-muted/40">
                      {/* img, not inline svg, per the grid performance rule */}
                      <img src={src} alt="" width={48} height={48} loading="lazy" decoding="async" className="size-12 object-contain" />
                    </div>
                    <p className="truncate text-[11px] text-muted-foreground" title={m.names.join(", ")}>
                      {m.names.join(", ")}
                    </p>
                    {options.length > 1 && (
                      <select
                        aria-label={`Variant for ${m.icon.title}`}
                        value={variant}
                        onChange={(e) => setVariants((prev) => ({ ...prev, [slug]: e.target.value }))}
                        className="rounded-md border border-border/60 bg-background px-2 py-1 text-xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-500"
                      >
                        {options.map((v) => (
                          <option key={v} value={v}>
                            {v}
                          </option>
                        ))}
                      </select>
                    )}
                  </li>
                );
              })}
            </ul>
          )}

          {result.unmatched.length > 0 && (
            <div className="space-y-2">
              <label htmlFor={unmatchedId} className="block text-sm font-medium text-foreground">
                Not found ({result.unmatched.length})
              </label>
              <textarea
                id={unmatchedId}
                dir="ltr"
                readOnly
                rows={Math.min(8, result.unmatched.length)}
                value={result.unmatched.join("\n")}
                className="w-full rounded-xl border border-border/60 bg-card/50 p-3 font-mono text-xs text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-500"
              />
              <button type="button" className={BUTTON} onClick={() => copy("unmatched names", result.unmatched.join("\n"))}>
                <Check className="size-3.5" /> Copy unmatched
              </button>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
