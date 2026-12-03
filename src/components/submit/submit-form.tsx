"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { CategoryPicker } from "@/components/submit/category-picker";
import { LicenseField } from "@/components/submit/license-field";
import { SidePanel } from "@/components/submit/side-panel";
import { SvgInput } from "@/components/submit/svg-input";
import { Input } from "@/components/ui/input";
import { useT } from "@/i18n/use-t";
import { capture } from "@/lib/analytics";
import { validateLicenseSelection } from "@/lib/license-options";
import { EMPTY_DRAFT, draftStore } from "@/lib/submit-draft";
import { buildIssueBody, planIssue, svgFileName, type IssueInput } from "@/lib/submit-issue";
import { byteLength, filenameToName, toKebabCase } from "@/lib/svg-input";
import { validateSvg } from "@/lib/svg-validation";

// Field caps keep the issue link short even before the SVG is added.
const MAX_NAME_LENGTH = 80;
const MAX_SLUG_LENGTH = 64;
const MAX_URL_LENGTH = 300;
const HEX_LENGTH = 6;

/** Like kebab-case, but keeps a trailing hyphen so the next word can still be typed. */
const typingSlug = (value: string): string =>
  value.toLowerCase().replace(/\s+/g, "-").replace(/[^a-z0-9-]/g, "").replace(/-+/g, "-").replace(/^-/, "");

function Field({ id, label, required, children }: Readonly<{ id: string; label: string; required?: boolean; children: React.ReactNode }>) {
  return (
    <div className="min-w-0 space-y-1.5">
      <label htmlFor={id} className="text-xs font-medium text-muted-foreground">
        {label} {required && <span className="text-red-500">*</span>}
      </label>
      {children}
    </div>
  );
}

function StepHeading({ step, children }: Readonly<{ step: number; children: React.ReactNode }>) {
  return (
    <h2 className="mb-4 flex items-center gap-3 text-base font-semibold">
      <span className="flex size-7 items-center justify-center rounded-full bg-orange-500/10 text-sm text-orange-600 dark:text-orange-400">{step}</span>
      {children}
    </h2>
  );
}

export function SubmitForm({ availableCategories }: Readonly<{ availableCategories: string[] }>) {
  const { t } = useT();
  const draft = useSyncExternalStore(draftStore.subscribe, draftStore.get, draftStore.getServer);
  // Remounting the inputs on clear drops their local state (paste box, errors, search).
  const [resetCount, setResetCount] = useState(0);

  // A file dropped beside the zone would otherwise make the browser open it and leave the page.
  useEffect(() => {
    function guard(e: DragEvent) {
      if (e.defaultPrevented || !e.dataTransfer?.types.includes("Files")) return;
      e.preventDefault();
      e.dataTransfer.dropEffect = "none";
    }
    window.addEventListener("dragover", guard);
    window.addEventListener("drop", guard);
    return () => {
      window.removeEventListener("dragover", guard);
      window.removeEventListener("drop", guard);
    };
  }, []);

  const validation = useMemo(() => (draft.svg ? validateSvg(draft.svg, byteLength(draft.svg)) : null), [draft.svg]);
  const license = validateLicenseSelection(draft.licenseId, draft.licenseOther);
  const hex = draft.hex.length === HEX_LENGTH ? draft.hex : "";

  const issue: IssueInput = {
    iconName: draft.iconName.trim(),
    slug: toKebabCase(draft.slug),
    websiteUrl: draft.websiteUrl.trim(),
    guidelinesUrl: draft.guidelinesUrl.trim(),
    hex: draft.hex,
    categories: draft.categories,
    license: license.ok ? license.resolved : null,
    licenseNeedsTriage: license.ok && license.needsTriage,
    svg: draft.svg,
    checks: validation?.checks ?? [],
  };

  const blockers: string[] = [];
  if (!validation) blockers.push(t("pages.submit.form.blocked.svg", { defaultValue: "Add an SVG." }));
  else if (!validation.valid) {
    const names = validation.checks.filter((c) => !c.passed).map((c) => c.name).join(", ");
    blockers.push(t("pages.submit.form.blocked.checks", { defaultValue: "Fix the failed checks: {{names}}", names }));
  }
  if (!issue.iconName) blockers.push(t("pages.submit.form.blocked.name", { defaultValue: "Enter the icon name." }));
  if (!license.ok) blockers.push(t("pages.submit.form.blocked.license", { defaultValue: "Pick a license (and describe it if you chose Other)." }));

  function acceptSvg(content: string, fileName: string) {
    const suggested = fileName ? filenameToName(fileName) : "";
    const current = draftStore.get();
    const iconName = current.iconName || suggested;
    draftStore.update({ svg: content, svgName: fileName, iconName, slug: current.slugEdited ? current.slug : toKebabCase(iconName) });
    const result = validateSvg(content, byteLength(content));
    capture("submit_svg_uploaded", {
      file_size_bytes: byteLength(content),
      validation_passed: result.valid,
      failed_checks: result.checks.filter((c) => !c.passed).map((c) => c.name),
    });
  }

  function trackSubmit() {
    capture("submit_form_completed", {
      icon_name: issue.iconName,
      slug: issue.slug,
      categories: issue.categories,
      has_website_url: Boolean(issue.websiteUrl),
      has_guidelines_url: Boolean(issue.guidelinesUrl),
      has_hex_color: Boolean(hex),
      validation_passed: validation?.valid ?? false,
      license: issue.license,
      license_needs_triage: issue.licenseNeedsTriage,
      svg_prefilled: plan?.includesSvg ?? false,
    });
  }

  const plan = validation?.valid ? planIssue(issue) : null;

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px] xl:grid-cols-[minmax(0,1fr)_380px]">
      <div key={resetCount} className="min-w-0 space-y-8 lg:self-start rounded-2xl border border-border/60 bg-card/60 p-4 sm:p-6">
        <section>
          <StepHeading step={1}>{t("pages.submit.form.steps.svg", { defaultValue: "Drop or paste SVG" })}</StepHeading>
          <SvgInput name={draft.svgName} svg={draft.svg} onAccept={acceptSvg} onRemove={() => draftStore.update({ svg: "", svgName: "" })} />
        </section>

        <section>
          <StepHeading step={2}>{t("pages.submit.form.steps.brand", { defaultValue: "Brand" })}</StepHeading>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field id="icon-name" label={t("pages.submit.form.name", { defaultValue: "Icon name" })} required>
              <Input
                id="icon-name"
                required
                maxLength={MAX_NAME_LENGTH}
                placeholder={t("pages.submit.form.namePlaceholder", { defaultValue: "e.g. Vercel" })}
                value={draft.iconName}
                onChange={(e) =>
                  draftStore.update({ iconName: e.target.value, ...(draft.slugEdited ? null : { slug: toKebabCase(e.target.value) }) })
                }
              />
            </Field>
            <Field id="icon-slug" label={t("pages.submit.form.slug", { defaultValue: "Slug (kebab-case)" })}>
              <Input
                id="icon-slug"
                maxLength={MAX_SLUG_LENGTH}
                placeholder={t("pages.submit.form.slugPlaceholder", { defaultValue: "e.g. vercel" })}
                value={draft.slug}
                className="font-mono"
                onChange={(e) => draftStore.update({ slug: typingSlug(e.target.value), slugEdited: e.target.value !== "" })}
              />
            </Field>
            <Field id="website-url" label={t("pages.submit.form.website", { defaultValue: "Website URL" })}>
              <Input id="website-url" type="url" maxLength={MAX_URL_LENGTH} placeholder="https://vercel.com" value={draft.websiteUrl} onChange={(e) => draftStore.update({ websiteUrl: e.target.value })} />
            </Field>
            <Field id="guidelines-url" label={t("pages.submit.form.guidelines", { defaultValue: "Brand guidelines URL" })}>
              <Input id="guidelines-url" type="url" maxLength={MAX_URL_LENGTH} placeholder="https://vercel.com/brand" value={draft.guidelinesUrl} onChange={(e) => draftStore.update({ guidelinesUrl: e.target.value })} />
            </Field>
            <Field id="brand-hex" label={t("pages.submit.form.hex", { defaultValue: "Brand hex color" })}>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  aria-label={t("pages.submit.form.hexPicker", { defaultValue: "Pick a color" })}
                  value={hex ? `#${hex}` : "#000000"}
                  onChange={(e) => draftStore.update({ hex: e.target.value.slice(1).toUpperCase() })}
                  className="h-10 w-12 shrink-0 cursor-pointer rounded-lg border border-input bg-transparent p-1 md:h-8"
                />
                <Input
                  id="brand-hex"
                  maxLength={HEX_LENGTH + 1}
                  placeholder="000000"
                  value={draft.hex}
                  className="font-mono uppercase"
                  onChange={(e) => draftStore.update({ hex: e.target.value.replace(/[^0-9a-f]/gi, "").slice(0, HEX_LENGTH) })}
                />
              </div>
            </Field>
            <div className="min-w-0">
              <LicenseField
                licenseId={draft.licenseId}
                otherText={draft.licenseOther}
                onLicenseChange={(licenseId) => draftStore.update({ licenseId })}
                onOtherTextChange={(licenseOther) => draftStore.update({ licenseOther })}
              />
            </div>
            <div className="min-w-0 sm:col-span-2">
              <CategoryPicker available={availableCategories} selected={draft.categories} onChange={(categories) => draftStore.update({ categories })} />
            </div>
          </div>
        </section>
      </div>

      <SidePanel key={`panel-${resetCount}`}
        svg={draft.svg}
        validation={validation}
        plan={plan}
        blockers={blockers}
        body={buildIssueBody(issue)}
        fileName={svgFileName(issue.slug)}
        onSubmit={trackSubmit}
        hasDraft={JSON.stringify(draft) !== JSON.stringify(EMPTY_DRAFT)}
        onClearDraft={() => {
          draftStore.clear();
          setResetCount((n) => n + 1);
        }}
      />
    </div>
  );
}
