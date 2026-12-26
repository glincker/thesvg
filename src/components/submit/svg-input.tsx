"use client";

import { useRef, useState } from "react";
import { UiGlyph } from "@/components/ui-glyph";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useT } from "@/i18n/use-t";
import { MAX_SVG_BYTES } from "@/lib/svg-validation";
import { byteLength, rejectFile, rejectMarkup, type RejectReason } from "@/lib/svg-input";
import { cn } from "@/lib/utils";

interface Rejection {
  reason: RejectReason;
  name: string;
}

const kilobytes = (bytes: number): string => (bytes / 1024).toFixed(1);

export function SvgInput({
  name,
  svg,
  onAccept,
  onRemove,
}: Readonly<{
  name: string;
  svg: string;
  onAccept: (content: string, fileName: string) => void;
  onRemove: () => void;
}>) {
  const { t } = useT();
  const fileRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [pasted, setPasted] = useState("");
  const [rejection, setRejection] = useState<Rejection | null>(null);

  const pastedName = t("pages.submit.form.file.pastedName", { defaultValue: "Pasted markup" });

  function acceptMarkup(content: string, fileName: string): boolean {
    const reason = rejectMarkup(content);
    if (reason) {
      setRejection({ reason, name: fileName || pastedName });
      return false;
    }
    setRejection(null);
    setPasted("");
    onAccept(content, fileName);
    return true;
  }

  async function readFile(file: File) {
    const reason = rejectFile(file.name, file.size);
    if (reason) {
      setRejection({ reason, name: file.name });
      return;
    }
    try {
      acceptMarkup(await file.text(), file.name);
    } catch {
      setRejection({ reason: "read", name: file.name });
    }
  }

  function errorText({ reason, name: rejected }: Rejection): string {
    const values = { name: rejected };
    switch (reason) {
      case "type":
        return t("pages.submit.form.errors.type", { defaultValue: "{{name}} was rejected: only .svg files are accepted.", ...values });
      case "empty":
        return t("pages.submit.form.errors.empty", { defaultValue: "{{name}} is empty.", ...values });
      case "tooBig":
        return t("pages.submit.form.errors.tooBig", { defaultValue: "{{name}} is far over the size limit and was not loaded.", ...values });
      case "notSvg":
        return t("pages.submit.form.errors.notSvg", { defaultValue: "{{name}} does not contain an <svg> element.", ...values });
      case "read":
        return t("pages.submit.form.errors.read", { defaultValue: "{{name}} could not be read.", ...values });
    }
  }

  return (
    <div className="space-y-3">
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setDragging(false);
        }}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          const file = e.dataTransfer.files[0];
          if (file) void readFile(file);
          else acceptMarkup(e.dataTransfer.getData("text/plain"), "");
        }}
        className={cn(
          "rounded-xl border-2 border-dashed transition-colors",
          dragging ? "border-orange-500 bg-orange-500/5" : "border-border",
        )}
      >
        {svg ? (
          <div className="flex flex-wrap items-center gap-3 p-4">
            <UiGlyph name="file-code" className="size-6" />
            <div className="min-w-40 flex-1">
              <p className="truncate text-sm font-medium">{name || pastedName}</p>
              <p className="text-xs text-muted-foreground">{kilobytes(byteLength(svg))}KB</p>
            </div>
            <Button type="button" variant="outline" className="h-10 sm:h-8" onClick={() => fileRef.current?.click()}>
              {t("pages.submit.form.file.replace", { defaultValue: "Replace" })}
            </Button>
            <Button
              type="button"
              variant="ghost"
              className="h-10 sm:h-8"
              onClick={() => {
                setRejection(null);
                onRemove();
              }}
            >
              <UiGlyph name="x" className="size-4" />
              {t("pages.submit.form.file.remove", { defaultValue: "Remove" })}
            </Button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="flex w-full flex-col items-center gap-3 rounded-[inherit] px-6 py-10 text-center outline-none transition-colors hover:bg-muted/40 focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            <span className="flex size-12 items-center justify-center rounded-xl bg-muted">
              <UiGlyph name="upload" className="size-6" />
            </span>
            <span>
              <span className="block text-sm font-medium">
                {dragging
                  ? t("pages.submit.form.file.dropActive", { defaultValue: "Drop your SVG here" })
                  : t("pages.submit.form.file.drop", { defaultValue: "Drag and drop your SVG" })}
              </span>
              <span className="mt-1 block text-xs text-muted-foreground">
                {t("pages.submit.form.file.hint", { defaultValue: "or click to browse. .svg files only, max {{limit}}KB", limit: MAX_SVG_BYTES / 1024 })}
              </span>
            </span>
          </button>
        )}
      </div>

      <input
        ref={fileRef}
        type="file"
        accept=".svg,.SVG,image/svg+xml"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          // Reset so picking the same file again still fires a change.
          e.target.value = "";
          if (file) void readFile(file);
        }}
      />

      {rejection && (
        <p role="alert" className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
          <UiGlyph name="circle-alert" className="mt-0.5 size-4 text-destructive" />
          <span className="min-w-0 break-words">{errorText(rejection)}</span>
        </p>
      )}

      {!svg && (
        <div className="space-y-2">
          <label htmlFor="svg-paste" className="text-xs font-medium text-muted-foreground">
            {t("pages.submit.form.file.pasteLabel", { defaultValue: "Or paste SVG markup" })}
          </label>
          <Textarea
            id="svg-paste"
            dir="ltr"
            value={pasted}
            spellCheck={false}
            placeholder={'<svg viewBox="0 0 24 24">...</svg>'}
            className="max-h-40 min-h-20 font-mono text-base md:text-xs"
            onChange={(e) => setPasted(e.target.value)}
            onPaste={(e) => {
              const text = e.clipboardData.getData("text/plain");
              // A whole document pasted into an empty box needs no extra click.
              if (!pasted && !rejectMarkup(text)) {
                e.preventDefault();
                acceptMarkup(text, "");
              }
            }}
          />
          {pasted.trim() && (
            <Button type="button" variant="outline" className="h-10 sm:h-8" onClick={() => acceptMarkup(pasted, "")}>
              {t("pages.submit.form.file.usePaste", { defaultValue: "Use pasted SVG" })}
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
