import { describe, it, expect } from "vitest";
import type { IconEntry } from "../icons";
import { parseStackInput } from "../stack-parse";
import { buildStackIndex, matchStack } from "../stack-match";
import { buildZip, crc32 } from "../stack-zip";
import { htmlImages, markdownBadges, reactImport } from "../stack-export";
import { generateSnippet } from "../code-snippets";

function makeIcon(partial: Partial<IconEntry> & { slug: string; title: string }): IconEntry {
  return {
    aliases: [],
    hex: "000000",
    categories: [],
    variants: { default: `/icons/${partial.slug}/default.svg` },
    license: "MIT",
    collection: "brands",
    ...partial,
  } as IconEntry;
}

const ICONS: IconEntry[] = [
  makeIcon({ slug: "react", title: "React" }),
  makeIcon({ slug: "nextjs", title: "Next.js", collection: "community" }),
  makeIcon({ slug: "vercel", title: "Vercel" }),
  makeIcon({ slug: "radix-ui", title: "Radix UI" }),
  makeIcon({ slug: "typescript", title: "TypeScript" }),
  makeIcon({ slug: "nodedotjs", title: "Node.js" }),
  makeIcon({ slug: "eslint", title: "ESLint" }),
  makeIcon({ slug: "tailwind-css", title: "Tailwind CSS" }),
  makeIcon({ slug: "tailwindcss", title: "Tailwind CSS", collection: "community" }),
  makeIcon({ slug: "github", title: "GitHub", aliases: ["gh"] }),
  makeIcon({ slug: "react-badge", title: "React", collection: "auth-badges" }),
];

const PACKAGE_JSON = JSON.stringify({
  name: "demo",
  scripts: { dev: "next dev" },
  dependencies: {
    next: "^15.0.0",
    react: "^19.0.0",
    "react-dom": "^19.0.0",
    "@vercel/analytics": "^1.0.0",
    "@radix-ui/react-dialog": "^1.0.0",
    "left-pad-ish": "1.0.0",
  },
  devDependencies: {
    typescript: "^5.0.0",
    "@types/node": "^22.0.0",
    "@types/react": "^19.0.0",
    "eslint-config-next": "^15.0.0",
    tailwindcss: "^4.0.0",
  },
});

describe("parseStackInput", () => {
  it("reads dependencies and devDependencies keys from a package.json", () => {
    const result = parseStackInput(PACKAGE_JSON);
    expect(result.source).toBe("package-json");
    expect(result.error).toBeUndefined();
    expect(result.names).toContain("react");
    expect(result.names).toContain("@vercel/analytics");
    expect(result.names).toContain("typescript");
    expect(result.names).not.toContain("demo");
  });

  it("accepts a newline or comma separated list and strips versions and bullets", () => {
    const result = parseStackInput("- react@18.2.0\n@vercel/analytics@1, Vue\nreact");
    expect(result.source).toBe("list");
    expect(result.names).toEqual(["react", "@vercel/analytics", "Vue"]);
  });

  it("reports malformed JSON instead of throwing", () => {
    const result = parseStackInput('{ "dependencies": { "react": ');
    expect(result.error).toBe("invalid-json");
    expect(result.names).toEqual([]);
  });

  it("reports JSON without dependency fields", () => {
    expect(parseStackInput('{"name":"x"}').error).toBe("no-dependencies");
  });

  it("reports empty input", () => {
    expect(parseStackInput("  \n ").error).toBe("empty");
  });
});

describe("matchStack", () => {
  const index = buildStackIndex(ICONS);

  it("matches exact slugs and aliases", () => {
    const result = matchStack(index, ["react", "gh"]);
    expect(result.matches.map((m) => m.icon.slug)).toEqual(["react", "github"]);
  });

  it("collapses react-dom and @types/react into react", () => {
    const result = matchStack(index, ["react", "react-dom", "@types/react"]);
    expect(result.matches).toHaveLength(1);
    expect(result.matches[0].names).toEqual(["react", "react-dom", "@types/react"]);
    expect(result.matchedNames).toBe(3);
  });

  it("handles scopes and overrides", () => {
    const result = matchStack(index, ["next", "@vercel/analytics", "@radix-ui/react-dialog", "@types/node", "eslint-config-next"]);
    expect(result.matches.map((m) => m.icon.slug).sort()).toEqual(["eslint", "nextjs", "nodedotjs", "radix-ui", "vercel"]);
  });

  it("prefers the brands collection over community and ignores badge collections", () => {
    const result = matchStack(index, ["tailwindcss"]);
    expect(result.matches[0].icon.collection).toBe("brands");
    expect(matchStack(index, ["react-badge"]).unmatched).toEqual(["react-badge"]);
  });

  it("treats inherited override keys as ordinary unmatched names", () => {
    const unknown = ["constructor", "__proto__", "@types/constructor", "@constructor/package"];
    const result = matchStack(index, [...unknown, "react"]);
    expect(result.unmatched).toEqual(unknown);
    expect(result.matches.map((match) => match.icon.slug)).toEqual(["react"]);
  });

  it("lists unknown names as unmatched", () => {
    const parsed = parseStackInput(PACKAGE_JSON);
    const result = matchStack(index, parsed.names);
    expect(result.unmatched).toEqual(["left-pad-ish"]);
  });
});

describe("exports", () => {
  const picks = [
    { slug: "react", title: "React", variant: "default" },
    { slug: "github", title: "GitHub", variant: "wordmarkDark" },
  ];

  it("builds a markdown badge row from CDN urls", () => {
    expect(markdownBadges(picks)).toBe(
      "![React](https://thesvg.org/icons/react/default.svg) ![GitHub](https://thesvg.org/icons/github/wordmark-dark.svg)",
    );
  });

  it("builds html img tags", () => {
    expect(htmlImages(picks)).toContain('<img src="https://thesvg.org/icons/react/default.svg" alt="React"');
  });

  it("builds a react import", () => {
    expect(reactImport(picks)).toBe("import { React, Github } from '@thesvg/react';");
  });

  it("uses the React package export name for numeric-leading slugs", () => {
    const numeric = [{ slug: "1password", title: "1Password", variant: "default" }];
    expect(reactImport(numeric)).toBe("import { I1password } from '@thesvg/react';");
    expect(generateSnippet("1password", "1Password", "react")).toContain("import { I1password } from '@thesvg/react';");
  });
});

describe("zip", () => {
  it("computes the standard crc32", () => {
    expect(crc32(new TextEncoder().encode("123456789"))).toBe(0xcbf43926);
  });

  it("writes a zip with a local header and an end record", () => {
    const zip = buildZip([{ name: "a.svg", data: new TextEncoder().encode("<svg/>") }]);
    const view = new DataView(zip.buffer);
    expect(view.getUint32(0, true)).toBe(0x04034b50);
    expect(view.getUint32(zip.length - 22, true)).toBe(0x06054b50);
    expect(view.getUint16(zip.length - 12, true)).toBe(1);
  });
});
