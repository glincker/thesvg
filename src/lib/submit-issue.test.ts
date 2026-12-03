import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { DEFAULT_MAX_ISSUE_URL_LENGTH, buildIssueBody, planIssue, resolveMaxIssueUrlLength, type IssueInput } from "./submit-issue";
import { EMPTY_DRAFT, parseDraft } from "./submit-draft";
import { rejectFile, rejectMarkup } from "./svg-input";

const SMALL_SVG = '<svg viewBox="0 0 24 24"><path d="M0 0h1v1z"/></svg>';
const LARGE_SVG = `<svg viewBox="0 0 24 24"><path d="${"M1 1h2v2z".repeat(1500)}"/></svg>`;

const input = (patch: Partial<IssueInput> = {}): IssueInput => ({
  iconName: "Zzz Test",
  slug: "zzz-test-slug",
  websiteUrl: "https://zzz.test",
  guidelinesUrl: "",
  hex: "FF5733",
  categories: ["Software"],
  license: "MIT",
  licenseNeedsTriage: false,
  svg: SMALL_SVG,
  checks: [{ name: "viewBox attribute", passed: true, message: "ok" }],
  ...patch,
});

const bodyOf = (url: string): string => new URL(url).searchParams.get("body") ?? "";

describe("planIssue", () => {
  it("keeps the SVG when the URL fits", () => {
    const plan = planIssue(input());
    expect(plan.includesSvg).toBe(true);
    expect(bodyOf(plan.url)).toContain(SMALL_SVG);
  });

  it("drops the SVG and asks for an attachment when the URL is too long", () => {
    const plan = planIssue(input({ svg: LARGE_SVG }));
    expect(plan.includesSvg).toBe(false);
    expect(plan.url.length).toBeLessThanOrEqual(DEFAULT_MAX_ISSUE_URL_LENGTH);
    expect(bodyOf(plan.url)).not.toContain("<svg");
    expect(bodyOf(plan.url)).toContain("attach the .svg file (zzz-test-slug.svg)");
    expect(bodyOf(plan.url)).toContain("### icons.json Entry");
  });

  it("measures the full encoded URL, with the limit inclusive", () => {
    const { url } = planIssue(input(), 100_000, "2026-01-01");
    expect(planIssue(input(), url.length, "2026-01-01").includesSvg).toBe(true);
    expect(planIssue(input(), url.length - 1, "2026-01-01").includesSvg).toBe(false);
  });

  it("also drops the icons.json block if that is still too long", () => {
    expect(bodyOf(planIssue(input({ svg: LARGE_SVG }), 10).url)).not.toContain("### icons.json Entry");
  });

  it("labels an Other license for triage", () => {
    const url = planIssue(input({ license: "Zzz terms", licenseNeedsTriage: true })).url;
    expect(new URL(url).searchParams.get("labels")).toBe("icon-request,submitted-via-thesvg,license-unsure");
  });
});

describe("resolveMaxIssueUrlLength", () => {
  it("takes a positive integer override and ignores anything else", () => {
    expect(resolveMaxIssueUrlLength("4000")).toBe(4000);
    for (const raw of [undefined, "", "0", "-1", "abc", "1.5"]) {
      expect(resolveMaxIssueUrlLength(raw)).toBe(DEFAULT_MAX_ISSUE_URL_LENGTH);
    }
  });
});

describe("input rules", () => {
  it("accepts uppercase extensions and rejects other files", () => {
    expect(rejectFile("LOGO.SVG", 10)).toBeNull();
    expect(rejectFile("logo.png", 10)).toBe("type");
    expect(rejectFile("logo.svg", 0)).toBe("empty");
  });

  it("only accepts pasted text that holds an svg element", () => {
    expect(rejectMarkup(SMALL_SVG)).toBeNull();
    expect(rejectMarkup("hello")).toBe("notSvg");
    expect(rejectMarkup("  ")).toBe("empty");
  });

  it("survives a broken stored draft", () => {
    expect(parseDraft("{nope")).toEqual(EMPTY_DRAFT);
    expect(parseDraft('{"iconName":5,"categories":["a",1]}')).toEqual({ ...EMPTY_DRAFT, categories: ["a"] });
  });
});

describe("issue triage", () => {
  function triage(body: string): { labels: string[]; comment: string } {
    const dir = mkdtempSync(join(tmpdir(), "triage-"));
    try {
      const event = join(dir, "event.json");
      const out = join(dir, "out.json");
      writeFileSync(event, JSON.stringify({ issue: { number: 1, title: "[Icon Request] Zzz Test (via thesvg.org)", labels: [], body } }));
      execFileSync("node", [".github/scripts/triage-issue.mjs"], {
        env: { ...process.env, GITHUB_EVENT_PATH: event, TRIAGE_OUTPUT: out },
        stdio: "ignore",
      });
      return JSON.parse(readFileSync(out, "utf8")) as { labels: string[]; comment: string };
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  }

  const fallback = buildIssueBody(input(), { includeSvg: false });

  it("asks for the SVG while nothing is attached", () => {
    expect(triage(fallback).labels).toContain("triage:needs-svg");
  });

  it.each([
    "[zzz-test-slug.svg](https://github.com/user-attachments/files/123/zzz-test-slug.svg)",
    "![zzz-test-slug](https://github.com/user-attachments/assets/0f1e2d3c)",
  ])("does not ask again once the file is attached: %s", (link) => {
    const result = triage(fallback.replace("It is too large to prefill.", `It is too large to prefill.\n\n${link}`));
    expect(result.labels).not.toContain("triage:needs-svg");
    expect(result.labels).not.toContain("triage:ready");
    expect(result.comment).toContain("SVG attached as a file");
  });

  it("still marks a complete inline submission ready", () => {
    expect(triage(buildIssueBody(input())).labels).toContain("triage:ready");
  });
});
