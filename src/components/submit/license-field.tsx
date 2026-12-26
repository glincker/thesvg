"use client";

import { useState } from "react";
import { RichT } from "@/app/contact/rich-t";
import { UiGlyph } from "@/components/ui-glyph";
import { Input } from "@/components/ui/input";
import { useT } from "@/i18n/use-t";
import { withUtm } from "@/lib/external-link";
import { LICENSE_OPTIONS, MAX_OTHER_LICENSE_LENGTH, OTHER_LICENSE_ID, validateLicenseSelection } from "@/lib/license-options";

const LICENSING_GUIDE_URL = "https://github.com/GLINCKER/thesvg/blob/main/LICENSING.md";

const SUGGESTIONS = [
  { id: "CC0-1.0", key: "own", title: "I drew it myself", hint: "→ CC0 1.0" },
  { id: "MIT", key: "oss", title: "Logo of an MIT / Apache / BSD open-source project", hint: "→ match the project's license" },
  { id: "CC-BY-4.0", key: "ccby", title: "Brand kit explicitly published as CC BY", hint: "→ CC BY 4.0 (or CC BY-SA / CC BY-ND)" },
  { id: OTHER_LICENSE_ID, key: "other", title: "Company brand mark, custom license, or unsure", hint: "→ Other / custom (we'll verify)" },
] as const;

const linkClass = "text-muted-foreground underline-offset-2 hover:text-foreground hover:underline";

export function LicenseField({
  licenseId,
  otherText,
  onLicenseChange,
  onOtherTextChange,
}: Readonly<{
  licenseId: string;
  otherText: string;
  onLicenseChange: (id: string) => void;
  onOtherTextChange: (text: string) => void;
}>) {
  const { t } = useT();
  const [helpOpen, setHelpOpen] = useState(false);
  const isOther = licenseId === OTHER_LICENSE_ID;
  const validation = validateLicenseSelection(licenseId, otherText);
  const reason = validation.ok ? null : validation.reason;

  return (
    <div className="space-y-1.5">
      <label htmlFor="license-select" className="text-xs font-medium text-muted-foreground">
        {t("pages.submit.form.license.label", { defaultValue: "License" })} <span className="text-red-500">*</span>
      </label>
      <select
        id="license-select"
        value={licenseId}
        onChange={(e) => onLicenseChange(e.target.value)}
        className="h-10 w-full rounded-lg border border-input bg-background px-2.5 text-base outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 md:h-8 md:text-sm"
      >
        <option value="">{t("pages.submit.form.license.select", { defaultValue: "Select a license..." })}</option>
        {LICENSE_OPTIONS.map((option) => (
          <option key={option.id} value={option.id}>
            {option.label}
          </option>
        ))}
      </select>

      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
        <button type="button" aria-expanded={helpOpen} onClick={() => setHelpOpen((v) => !v)} className={`py-1 ${linkClass}`}>
          {helpOpen
            ? t("pages.submit.form.license.helpHide", { defaultValue: "Hide" })
            : t("pages.submit.form.license.helpOpen", { defaultValue: "Help me pick" })}
        </button>
        <a href={withUtm(LICENSING_GUIDE_URL, "submit_form")} target="_blank" rel="noopener noreferrer" className={`inline-flex items-center gap-1 py-1 ${linkClass}`}>
          {t("pages.submit.form.license.guide", { defaultValue: "Licensing guide" })}
          <UiGlyph name="external-link" className="size-3" />
        </a>
      </div>

      {helpOpen && (
        <div className="rounded-lg border border-border bg-muted/30 p-2 text-xs">
          <p className="px-2 py-1 font-medium">{t("pages.submit.form.license.pick", { defaultValue: "Pick the option that fits:" })}</p>
          {SUGGESTIONS.map((s) => (
            <button
              key={s.key}
              type="button"
              onClick={() => {
                onLicenseChange(s.id);
                setHelpOpen(false);
              }}
              className="block w-full rounded-md px-2 py-1.5 text-start transition-colors hover:bg-accent"
            >
              <strong>{t(`pages.submit.form.license.${s.key}.title`, { defaultValue: s.title })}</strong>{" "}
              <span className="text-muted-foreground">{t(`pages.submit.form.license.${s.key}.hint`, { defaultValue: s.hint })}</span>
            </button>
          ))}
        </div>
      )}

      {licenseId && <p className="text-xs text-muted-foreground">{LICENSE_OPTIONS.find((o) => o.id === licenseId)?.description}</p>}

      {isOther && (
        <div className="space-y-1.5 pt-1">
          <label htmlFor="license-other" className="text-xs font-medium">
            {t("pages.submit.form.license.otherLabel", { defaultValue: "Describe the license" })} <span className="text-red-500">*</span>
          </label>
          <Input
            id="license-other"
            value={otherText}
            onChange={(e) => onOtherTextChange(e.target.value)}
            placeholder={t("pages.submit.form.license.otherPlaceholder", { defaultValue: "e.g. Acme Brand Guidelines v2: non-commercial use only" })}
            maxLength={MAX_OTHER_LICENSE_LENGTH}
            aria-invalid={reason === "other_empty" || reason === "other_too_long"}
            aria-describedby="license-other-note"
          />
          <div id="license-other-note" className="space-y-1 text-xs">
            {reason === "other_empty" && (
              <p className="text-destructive">{t("pages.submit.form.license.otherEmpty", { defaultValue: "A short description is required when picking Other." })}</p>
            )}
            {reason === "other_too_long" && (
              <p className="text-destructive">{t("pages.submit.form.license.otherTooLong", { defaultValue: "Keep the description under {{max}} characters.", max: MAX_OTHER_LICENSE_LENGTH })}</p>
            )}
            <p className="text-muted-foreground">
              <RichT
                k="pages.submit.form.license.autoLabel"
                fallback="Your issue will be auto-labeled {{label}} so a maintainer reviews it before merge."
                slots={{ label: <code>license-unsure</code> }}
              />
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
