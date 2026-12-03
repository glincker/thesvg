// Pure builders for the prefilled GitHub issue behind /submit, kept free of React so they can be tested.
import { withUtm } from "./external-link";
import type { ValidationCheck } from "./svg-validation";

const ISSUES_NEW_URL = "https://github.com/glincker/thesvg/issues/new";
const MAX_CHECK_MESSAGE_LENGTH = 120;

// GitHub starts erroring somewhere above this once a login redirect re-encodes the URL, so stay well under.
export const DEFAULT_MAX_ISSUE_URL_LENGTH = 6000;

export function resolveMaxIssueUrlLength(raw: string | undefined): number {
  const value = Number(raw);
  return Number.isInteger(value) && value > 0 ? value : DEFAULT_MAX_ISSUE_URL_LENGTH;
}

export const MAX_ISSUE_URL_LENGTH = resolveMaxIssueUrlLength(process.env.NEXT_PUBLIC_ISSUE_URL_MAX_LENGTH);

export function templateUrl(template: string): string {
  return withUtm(`${ISSUES_NEW_URL}?template=${template}`, "submit_page");
}

export interface IssueInput {
  iconName: string;
  slug: string;
  websiteUrl: string;
  guidelinesUrl: string;
  hex: string;
  categories: string[];
  /** Resolved license string, or null while none is picked. */
  license: string | null;
  licenseNeedsTriage: boolean;
  svg: string;
  checks: ValidationCheck[];
}

interface BodyOptions {
  includeSvg: boolean;
  includeEntry: boolean;
  date: string;
}

const today = (): string => new Date().toISOString().slice(0, 10);

const clip = (text: string): string =>
  text.length > MAX_CHECK_MESSAGE_LENGTH ? `${text.slice(0, MAX_CHECK_MESSAGE_LENGTH)}...` : text;

export function svgFileName(slug: string): string {
  return `${slug || "icon"}.svg`;
}

export function buildIssueBody(input: IssueInput, options: Partial<BodyOptions> = {}): string {
  const { includeSvg = true, includeEntry = true, date = today() } = options;
  const license = input.license ?? "UNSPECIFIED";
  const licenseLine = input.licenseNeedsTriage ? `${license} (submitter picked Other, needs maintainer confirmation)` : license;
  const checks = input.checks.map((c) => `- [${c.passed ? "x" : " "}] ${c.name}: ${clip(c.message)}`).join("\n");

  const svgSection = includeSvg
    ? ["```svg", input.svg, "```"]
    : [`**Please attach the .svg file (${svgFileName(input.slug)}) by dragging it into this box.** It is too large to prefill.`, ""];

  const entry = {
    slug: input.slug || "your-brand",
    title: input.iconName || "Your Brand",
    aliases: [],
    hex: input.hex || "000000",
    categories: input.categories,
    variants: { default: `/icons/${input.slug || "your-brand"}/default.svg` },
    license,
    url: input.websiteUrl || "https://yourbrand.com",
    ...(input.guidelinesUrl ? { guidelines: input.guidelinesUrl } : {}),
  };

  return [
    `## Icon Submission: ${input.iconName || "(unnamed)"}`,
    "",
    "### Details",
    `- **Name**: ${input.iconName || "-"}`,
    `- **Slug**: ${input.slug || "-"}`,
    `- **Website URL**: ${input.websiteUrl || "-"}`,
    `- **Brand Guidelines**: ${input.guidelinesUrl || "-"}`,
    `- **Brand Hex Color**: ${input.hex ? `#${input.hex}` : "-"}`,
    `- **Categories**: ${input.categories.length ? input.categories.join(", ") : "-"}`,
    `- **License**: ${licenseLine}`,
    "",
    "### SVG Validation",
    checks || "No file uploaded",
    "",
    "### SVG Content",
    ...svgSection,
    "",
    ...(includeEntry ? ["### icons.json Entry", "```json", JSON.stringify(entry, null, 2), "```", ""] : []),
    "---",
    `> Submitted via [thesvg.org](https://thesvg.org/submit) on ${date}`,
  ].join("\n");
}

function buildUrl(input: IssueInput, body: string): string {
  const title = encodeURIComponent(`[Icon Request] ${input.iconName || "New Icon"} (via thesvg.org)`);
  // license-unsure routes "Other" picks to a maintainer before merge.
  const extra = input.licenseNeedsTriage ? ",license-unsure" : "";
  const url = `${ISSUES_NEW_URL}?title=${title}&body=${encodeURIComponent(body)}&labels=icon-request,submitted-via-thesvg${extra}`;
  return withUtm(url, "submit_form");
}

export interface IssuePlan {
  url: string;
  includesSvg: boolean;
}

/** Longest version of the issue that fits the limit: everything, then without the SVG, then without the entry too. */
export function planIssue(input: IssueInput, maxLength: number = MAX_ISSUE_URL_LENGTH, date: string = today()): IssuePlan {
  const full = buildUrl(input, buildIssueBody(input, { date }));
  if (full.length <= maxLength) return { url: full, includesSvg: true };
  const noSvg = buildUrl(input, buildIssueBody(input, { date, includeSvg: false }));
  if (noSvg.length <= maxLength) return { url: noSvg, includesSvg: false };
  return { url: buildUrl(input, buildIssueBody(input, { date, includeSvg: false, includeEntry: false })), includesSvg: false };
}
