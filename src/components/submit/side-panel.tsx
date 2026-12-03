"use client";

import { useState } from "react";
import { UiGlyph } from "@/components/ui-glyph";
import { Button, buttonVariants } from "@/components/ui/button";
import { useT } from "@/i18n/use-t";
import type { IssuePlan } from "@/lib/submit-issue";
import type { ValidationResult } from "@/lib/svg-validation";
import { cn } from "@/lib/utils";

const PREVIEW_SIZES = ["size-4", "size-6", "size-8"] as const;
const COPIED_RESET_MS = 2000;

type CopyTarget = "body" | "svg";

function PreviewTile({ src, label, dark }: Readonly<{ src: string | null; label: string; dark?: boolean }>) {
  const { t } = useT();
  return (
    <figure className="min-w-0">
      <div className={cn("flex h-36 flex-col items-center justify-center gap-3 rounded-xl border border-border/60 p-3", dark ? "bg-zinc-950" : "bg-zinc-50")}>
        {src ? (
          <>
            <img src={src} alt={label} className="size-16 object-contain" />
            <div className="flex items-end gap-3">
              {PREVIEW_SIZES.map((size) => (
                <img key={size} src={src} alt="" className={cn("object-contain", size)} />
              ))}
            </div>
          </>
        ) : (
          <p className="text-center text-xs text-zinc-500">{t("pages.submit.form.preview.empty", { defaultValue: "Your icon shows up here." })}</p>
        )}
      </div>
      <figcaption className="mt-1 text-center text-xs text-muted-foreground">{label}</figcaption>
    </figure>
  );
}

export function SidePanel({
  svg,
  validation,
  plan,
  blockers,
  body,
  fileName,
  onSubmit,
  hasDraft,
  onClearDraft,
}: Readonly<{
  svg: string;
  validation: ValidationResult | null;
  plan: IssuePlan | null;
  blockers: string[];
  body: string;
  fileName: string;
  onSubmit: () => void;
  hasDraft: boolean;
  onClearDraft: () => void;
}>) {
  const { t } = useT();
  const [copied, setCopied] = useState<CopyTarget | null>(null);
  const [copyFailed, setCopyFailed] = useState(false);

  // A data URL needs no revoking, and scripts inside an <img> source never run.
  const parses = validation?.checks.some((c) => c.name === "Valid SVG markup" && c.passed);
  const src = svg && parses ? `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}` : null;
  const blocked = blockers.length > 0 || plan === null;
  const tooLarge = Boolean(validation?.valid && plan && !plan.includesSvg);

  async function copy(target: CopyTarget, text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopyFailed(false);
      setCopied(target);
      setTimeout(() => setCopied(null), COPIED_RESET_MS);
    } catch {
      setCopied(null);
      setCopyFailed(true);
    }
  }

  function download() {
    const url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = fileName;
    link.click();
    // Revoked on the next tick so the browser has started the download.
    setTimeout(() => URL.revokeObjectURL(url), 0);
  }

  const copiedLabel = t("pages.submit.form.copied", { defaultValue: "Copied!" });
  const submitLabel = t("pages.submit.form.submit", { defaultValue: "Submit via GitHub" });
  const submitClass = cn(buttonVariants(), "h-11 w-full gap-2 bg-foreground text-background hover:bg-foreground/90");

  return (
    <aside className="space-y-5 rounded-2xl border border-border/60 bg-card/60 p-4 shadow-xl shadow-black/5 sm:p-5 lg:sticky lg:top-20 lg:max-h-[calc(100dvh-6rem)] lg:self-start lg:overflow-y-auto dark:shadow-black/30">
      <section>
        <h2 className="mb-2 text-xs font-semibold tracking-wider text-muted-foreground uppercase">
          {t("pages.submit.form.preview.title", { defaultValue: "Preview" })}
        </h2>
        <div className="grid grid-cols-2 gap-2">
          <PreviewTile src={src} label={t("pages.submit.form.preview.light", { defaultValue: "Light" })} />
          <PreviewTile src={src} label={t("pages.submit.form.preview.dark", { defaultValue: "Dark" })} dark />
        </div>
      </section>

      <section>
        <h2 className="mb-2 text-xs font-semibold tracking-wider text-muted-foreground uppercase">
          {t("pages.submit.form.checks.title", { defaultValue: "Checks" })}
        </h2>
        <div role="status">
          {validation ? (
            <>
              <p className="mb-2 text-sm font-medium">
                {validation.valid
                  ? t("pages.submit.form.validation.pass", { defaultValue: "All checks passed" })
                  : t("pages.submit.form.validation.fail", { defaultValue: "Some checks failed" })}
              </p>
              <ul className="space-y-1.5">
                {validation.checks.map((check) => (
                  <li key={check.name} className="flex items-start gap-2 text-xs">
                    {check.passed ? <UiGlyph name="circle-check" className="mt-px size-4" /> : <UiGlyph name="circle-x" className="mt-px size-4" />}
                    <span className="min-w-0 break-words">
                      <span className="font-medium">{check.name}:</span> <span className="text-muted-foreground">{check.message}</span>
                    </span>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <p className="text-xs text-muted-foreground">{t("pages.submit.form.checks.empty", { defaultValue: "Add an SVG to run the checks." })}</p>
          )}
        </div>
      </section>

      {tooLarge && (
        <section role="status" className="space-y-2 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs">
          <p className="flex items-center gap-2 text-sm font-medium">
            <UiGlyph name="triangle-alert" className="size-4" />
            {t("pages.submit.form.large.title", { defaultValue: "Too large to prefill" })}
          </p>
          <p className="text-muted-foreground">
            {t("pages.submit.form.large.body", { defaultValue: "The issue will open without the SVG. Drag the .svg file into the issue before you create it." })}
          </p>
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="outline" className="h-9" disabled={blockers.length > 0} onClick={() => void copy("svg", svg)}>
              <UiGlyph name="copy" className="size-4" />
              {copied === "svg" ? copiedLabel : t("pages.submit.form.large.copySvg", { defaultValue: "Copy SVG" })}
            </Button>
            <Button type="button" variant="outline" className="h-9" onClick={download}>
              <UiGlyph name="download" className="size-4" />
              {t("pages.submit.form.large.download", { defaultValue: "Download .svg" })}
            </Button>
          </div>
        </section>
      )}

      <section className="space-y-2">
        {blocked ? (
          <button type="button" disabled aria-describedby="submit-blockers" className={submitClass}>
            <UiGlyph name="social-github" plain className="size-4" />
            {submitLabel}
          </button>
        ) : (
          <a href={plan.url} target="_blank" rel="noopener noreferrer" onClick={onSubmit} className={submitClass}>
            <UiGlyph name="social-github" plain className="size-4" />
            {submitLabel}
            <UiGlyph name="external-link" plain className="size-3.5" />
          </a>
        )}
        <Button type="button" variant="outline" className="h-11 w-full gap-2" disabled={blocked} onClick={() => void copy("body", body)}>
          <UiGlyph name="clipboard-copy" className="size-4" />
          {copied === "body" ? copiedLabel : t("pages.submit.form.copy", { defaultValue: "Copy submission" })}
        </Button>
        <p aria-live="polite" className="sr-only">
          {copied ? copiedLabel : ""}
        </p>
        {copyFailed && (
          <p role="alert" className="text-xs text-destructive">
            {t("pages.submit.form.copyFailed", { defaultValue: "Could not copy: your browser blocked clipboard access. Allow it and try again." })}
          </p>
        )}
        {blockers.length > 0 && (
          <div id="submit-blockers" className="text-xs text-muted-foreground">
            <p className="font-medium">{t("pages.submit.form.blocked.title", { defaultValue: "Before you can submit:" })}</p>
            <ul className="list-disc pl-4">
              {blockers.map((reason) => (
                <li key={reason}>{reason}</li>
              ))}
            </ul>
          </div>
        )}
      </section>

      {hasDraft && (
        <div className="flex items-center justify-between gap-3 border-t border-border/60 pt-3 text-xs text-muted-foreground">
          <span>{t("pages.submit.form.draft.saved", { defaultValue: "Draft saved in this browser." })}</span>
          <button type="button" onClick={onClearDraft} className="inline-flex shrink-0 items-center gap-1 py-1 hover:text-foreground">
            <UiGlyph name="trash" className="size-3.5" />
            {t("pages.submit.form.draft.clear", { defaultValue: "Clear draft" })}
          </button>
        </div>
      )}
    </aside>
  );
}
