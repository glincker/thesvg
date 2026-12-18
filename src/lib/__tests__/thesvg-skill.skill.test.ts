import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { expect } from "vitest";
import { unit } from "skillunit/vitest";
import { generateSnippet, slugToPascalCase } from "@/lib/code-snippets";
import { PACKAGES } from "@/lib/packages-list";
import { buildIssueBody } from "@/lib/submit-issue";
import { parseSvgMeta } from "@/lib/variant-meta";
import {
  CDN_ORIGIN,
  SITE_ORIGIN,
  guessVariantPath,
  variantCdnUrl,
  variantPath,
  variantUrl,
} from "@/lib/variant-url";
import {
  buildCategoriesPayload,
  buildIconsFullPayload,
  buildRegistryPayload,
  type IconEntry,
} from "@/scripts/generate-api";

const REPO_ROOT = process.cwd();
const SKILL_MD = "./SKILL.md";
const AWS_DIAGRAM_MD = "./examples/aws-architecture-diagram.md";

const icons = JSON.parse(
  readFileSync(join(REPO_ROOT, "src/data/icons.json"), "utf8"),
) as IconEntry[];
const iconsBySlug = new Map(icons.map((icon) => [icon.slug, icon]));

function requireIcon(slug: string): IconEntry {
  const icon = iconsBySlug.get(slug);
  expect(icon, `Missing icon "${slug}" in src/data/icons.json`).toBeDefined();
  return icon!;
}

function readPublicSvg(relPath: string): string {
  const fullPath = join(REPO_ROOT, "public", relPath);
  expect(existsSync(fullPath), `Missing SVG file ${relPath}`).toBe(true);
  return readFileSync(fullPath, "utf8");
}

function readRepoText(relPath: string): string {
  return readFileSync(join(REPO_ROOT, relPath), "utf8");
}

// ---------------------------------------------------------------------------
// skills/thesvg/SKILL.md
// ---------------------------------------------------------------------------

unit("ui-icons-boundary", { target: SKILL_MD }, (u) => {
  const uiPackages = PACKAGES.filter((pkg) => pkg.group === "ui").map(
    (pkg) => pkg.name,
  );
  expect(uiPackages).toContain("@thesvg/ui-react");
  expect(uiPackages.length).toBeGreaterThan(1);

  u.markdown(
    "Skip this skill for generic UI icons (chevrons, menus, arrows). theSVG ships its own UI icon set for those (`@thesvg/ui-react` and siblings). theSVG brand icons are for **named brands and services**.",
  );
});

unit("cdn-and-site-urls", { target: SKILL_MD }, (u) => {
  expect(CDN_ORIGIN).toBe(
    "https://cdn.jsdelivr.net/gh/glincker/thesvg@main/public",
  );
  expect(SITE_ORIGIN).toBe("https://thesvg.org");

  const github = requireIcon("github");
  expect(variantPath(github, "default")).toBe("/icons/github/default.svg");
  expect(variantCdnUrl(github, "default")).toBe(
    `${CDN_ORIGIN}/icons/github/default.svg`,
  );
  expect(variantUrl(github, "default")).toBe(
    `${SITE_ORIGIN}/icons/github/default.svg`,
  );

  // File names do not always match variant keys (e.g. camelCase key -> kebab-case file).
  expect(variantPath(github, "wordmarkDark")).toBe(
    "/icons/github/wordmark-dark.svg",
  );
  expect(
    existsSync(join(REPO_ROOT, "public/icons/github/wordmarkDark.svg")),
  ).toBe(false);

  u.markdown(
    [
      "### Primary (recommended for agents)",
      "",
      "```",
      `${CDN_ORIGIN}/icons{path}`,
      "```",
      "",
      "### Alternate (for end-user-facing UI)",
      "",
      "```",
      `${SITE_ORIGIN}/icons{path}`,
      "```",
      "",
      "In both templates `{path}` is the part after `/icons` in `icon.variants[key]` (for example `/github/default.svg`). Do not build it as `{slug}/{variant}.svg`, because file names do not always match variant keys.",
    ].join("\n"),
  );
});

unit(
  "variant-path-components",
  { target: SKILL_MD, values: { tier16: 16, tier32: 32, tier64: 64 } },
  (u) => {
    const sampleSlugs = [
      "github",
      "aws-aws-lambda",
      "google-cloud",
      "openai",
      "tailwindcss",
    ] as const;
    for (const slug of sampleSlugs) {
      const icon = requireIcon(slug);
      expect(icon.variants.default).toBeDefined();
      expect(existsSync(join(REPO_ROOT, "public", icon.variants.default!))).toBe(
        true,
      );
    }

    // Prove camelCase wordmark keys map to kebab-case files on disk for github.
    const github = requireIcon("github");
    expect(variantPath(github, "wordmarkLight")).toBe(
      "/icons/github/wordmark-light.svg",
    );
    expect(variantPath(github, "wordmarkDark")).toBe(
      "/icons/github/wordmark-dark.svg",
    );

    // Prove some icons map `default` to `color.svg` with no `default.svg` on disk.
    const azureai = requireIcon("azureai");
    expect(variantPath(azureai, "default")).toBe("/icons/azureai/color.svg");
    expect(existsSync(join(REPO_ROOT, "public/icons/azureai/default.svg"))).toBe(
      false,
    );
    expect(guessVariantPath("azureai", "default")).not.toBe(
      azureai.variants.default,
    );

    // Prove AWS 16/32/64 variants are detail-tier names, not exact pixel viewBoxes.
    const awsIcons = icons.filter((icon) => icon.collection === "aws");
    const awsWithSizedTiers = awsIcons.filter(
      (icon) =>
        Boolean(icon.variants["16"]) &&
        Boolean(icon.variants["32"]) &&
        Boolean(icon.variants["64"]),
    );
    expect(awsWithSizedTiers.length).toBeGreaterThanOrEqual(300);

    const lambda = requireIcon("aws-aws-lambda");
    const meta16 = parseSvgMeta(readPublicSvg(lambda.variants["16"]!));
    const meta32 = parseSvgMeta(readPublicSvg(lambda.variants["32"]!));
    const meta64 = parseSvgMeta(readPublicSvg(lambda.variants["64"]!));
    expect(meta16?.width).not.toBe(16);
    expect(meta32?.width).not.toBe(32);
    expect(meta64?.width).not.toBe(64);

    u.markdown(
      [
        `- \`{slug}\` is a lowercase, hyphenated brand identifier (${sampleSlugs.map((s) => `\`${s}\``).join(", ")}).`,
        "- `{path}` is the `/icons/...` path stored in `icon.variants[key]` in `src/data/icons.json` (or `/api/icons-full.json`), minus the leading `/icons`. `key` is a variant key, commonly `default`, `mono`, `light`, `dark`, `wordmark`, `wordmarkLight`, `wordmarkDark` or `color`. Most AWS service icons also have `16`, `32` and `64` variants, which are variant names rather than exact pixel sizes, so set `width` and `height` when embedding. File names do not always match the variant key (for example, `wordmarkLight` and `wordmarkDark` are usually `wordmark-light.svg` / `wordmark-dark.svg` on disk, and some icons map `default` to `color.svg`), so always read the path from the catalog instead of guessing it.",
      ].join("\n"),
    );
  },
);

unit("url-examples", { target: SKILL_MD }, (u) => {
  const examples: Array<[string, string]> = [
    ["github", "default"],
    ["github", "mono"],
    ["stripe", "default"],
    ["aws-aws-lambda", "default"],
    ["openai", "dark"],
  ];

  const urls = examples.map(([slug, variant]) => {
    const icon = requireIcon(slug);
    const relPath = variantPath(icon, variant);
    expect(existsSync(join(REPO_ROOT, "public", relPath))).toBe(true);
    return variantCdnUrl(icon, variant);
  });

  u.markdown(["```", ...urls, "```"].join("\n"));
});

unit("catalog-endpoints-schema", { target: SKILL_MD }, (u) => {
  expect(Array.isArray(icons)).toBe(true);
  const github = requireIcon("github");
  expect(github.variants.default).toBe("/icons/github/default.svg");
  expect(github.variants.wordmarkDark).toBe("/icons/github/wordmark-dark.svg");

  // Exercise the actual API payload builders from src/scripts/generate-api.ts
  // rather than matching source substrings.
  const sampleWithLineage: IconEntry[] = [
    {
      ...github,
      collectionVersion: "1.0.0",
      collectionMeta: { source: "test" },
      supersedes: "github-legacy",
      supersededBy: "github-next",
    },
  ];

  const iconsFullPayload = buildIconsFullPayload(sampleWithLineage);
  expect(Array.isArray(iconsFullPayload)).toBe(true);
  expect(iconsFullPayload).toHaveLength(1);
  const fullEntry = iconsFullPayload[0] as Record<string, unknown>;
  expect(fullEntry.variants).toEqual(github.variants);
  expect(Array.isArray(fullEntry.variants)).toBe(false);
  for (const omitted of [
    "collectionVersion",
    "collectionMeta",
    "supersedes",
    "supersededBy",
  ]) {
    expect(fullEntry).not.toHaveProperty(omitted);
  }

  const registryPayload = buildRegistryPayload(sampleWithLineage);
  expect(Array.isArray(registryPayload)).toBe(false);
  expect(registryPayload.total).toBe(1);
  expect(Array.isArray(registryPayload.icons)).toBe(true);
  expect(registryPayload.icons[0]?.variants).toEqual(
    Object.keys(github.variants).filter((k) => github.variants[k]),
  );

  const categoriesPayload = buildCategoriesPayload(sampleWithLineage);
  expect(Array.isArray(categoriesPayload.categories)).toBe(true);
  expect(categoriesPayload.categories.length).toBeGreaterThan(0);

  u.markdown(
    [
      "```",
      "GET https://cdn.jsdelivr.net/gh/glincker/thesvg@main/src/data/icons.json   (recommended for agents)",
      `GET ${SITE_ORIGIN}/api/icons-full.json                                 (site-hosted browse index, see below)`,
      `GET ${SITE_ORIGIN}/api/registry.json                                   (slim alternate: { total, icons })`,
      "```",
      "",
      "`src/data/icons.json` and `/api/icons-full.json` both return a JSON array of icons where `variants` is a key-to-path map (e.g. `{ \"default\": \"/icons/github/default.svg\", \"wordmarkDark\": \"/icons/github/wordmark-dark.svg\" }`). `/api/registry.json` instead returns `{ total, icons }` where `variants` is only a `string[]` of variant keys without file paths. `/api/icons-full.json` is a slimmer browse index: it drops `collectionVersion`, `collectionMeta`, `supersedes` and `supersededBy`, so use `src/data/icons.json` when you need collection or supersession (legacy mark) data. Match the user's query against `title` and `aliases` (case-insensitive substring or fuzzy match).",
      "",
      "Smaller categories manifest:",
      "",
      "```",
      `GET ${SITE_ORIGIN}/api/categories.json`,
      "```",
    ].join("\n"),
  );
});

unit(
  "delivery-formats",
  { target: SKILL_MD, values: { imgSize: 32, reactSize: 24 } },
  (u) => {
    const github = requireIcon("github");
    const siteUrl = variantUrl(github, "default");
    const cdnUrl = variantCdnUrl(github, "default");
    const componentName = slugToPascalCase(github.slug);
    expect(componentName).toBe("Github");

    expect(
      generateSnippet("github", "GitHub", "react", "default", github.variants),
    ).toContain(`import { ${componentName} } from '@thesvg/react';`);
    expect(
      generateSnippet("github", "GitHub", "cli", "default", github.variants),
    ).toContain("npx @thesvg/cli add github");

    const cliPkg = JSON.parse(readRepoText("packages/cli/package.json")) as {
      name: string;
    };
    const reactPkg = JSON.parse(
      readRepoText("packages/react/package.json"),
    ) as { name: string };
    expect(cliPkg.name).toBe("@thesvg/cli");
    expect(reactPkg.name).toBe("@thesvg/react");

    u.markdown(
      [
        "| User context | What to return |",
        "|---|---|",
        `| Markdown / README / docs | \`![GitHub](${siteUrl})\` |`,
        `| HTML / web project | \`<img src="${siteUrl}" width="32" height="32" alt="GitHub" />\` |`,
        `| React component (their project uses \`${reactPkg.name}\`) | \`import { ${componentName} } from "${reactPkg.name}"; <${componentName} width={24} />\` |`,
        `| Raw SVG fetched by your agent code | Fetch \`${cdnUrl}\` and paste the body |`,
        `| CLI / shell user | \`npx ${cliPkg.name} add github\` |`,
      ].join("\n"),
    );
  },
);

unit("background-variants", { target: SKILL_MD }, (u) => {
  const missingDefault = icons.filter((icon) => !icon.variants.default);
  expect(missingDefault).toHaveLength(0);

  const github = requireIcon("github");
  expect(readPublicSvg(github.variants.dark!).toLowerCase()).toContain(
    "#ffffff",
  );
  expect(readPublicSvg(github.variants.light!).toLowerCase()).toContain(
    "#1b1f23",
  );
  expect(readPublicSvg(github.variants.mono!)).toContain("<svg");

  const stripe = requireIcon("stripe");
  expect(stripe.variants.dark).toBeUndefined();
  expect(variantPath(stripe, "dark")).toBe(stripe.variants.default);

  u.markdown(
    'When the user mentions a dark background (or asks for a "white version"), prefer `dark` (the variant for dark backgrounds, light fill) or `mono` if available. When they mention a light background, prefer `light` (dark fill) or `mono`. Always fall back to `default` if the variant doesn\'t exist.',
  );
});

unit("cloud-architecture-slugs", { target: SKILL_MD }, (u) => {
  // Short guesses do not exist in icons.json.
  expect(iconsBySlug.get("aws-lambda")).toBeUndefined();
  expect(iconsBySlug.get("aws-s3")).toBeUndefined();

  const awsSlugs = [
    "aws-aws-lambda",
    "aws-amazon-simple-storage-service",
    "aws-amazon-ec2",
    "aws-amazon-rds",
    "aws-amazon-dynamodb",
    "aws-amazon-cloudfront",
  ] as const;
  const azureSlugs = [
    "azure-function-apps",
    "azure-blob",
    "azure-azure-cosmos-db",
    "azure-kubernetes-services",
  ] as const;
  const gcpSlugs = [
    "gcp-cloud-run",
    "gcp-bigquery",
    "gcp-google-kubernetes-engine",
    "gcp-cloud-storage",
  ] as const;

  for (const slug of [...awsSlugs, ...azureSlugs, ...gcpSlugs]) {
    const icon = requireIcon(slug);
    expect(existsSync(join(REPO_ROOT, "public", icon.variants.default!))).toBe(
      true,
    );
  }

  u.markdown(
    [
      "For AWS, Azure, and GCP service icons, use the same URL pattern with the `aws-`, `azure-` or `gcp-` prefix.",
      "",
      "Do not build a cloud slug from the service's short name. Slugs follow the vendor's full icon name, so AWS Lambda is `aws-aws-lambda` and Amazon S3 is `aws-amazon-simple-storage-service`. Search the registry by `title` and use the `slug` and `variants` it returns.",
      "",
      "Common slugs:",
      "",
      `- AWS: ${awsSlugs.map((s) => `\`${s}\``).join(", ")}`,
      `- Azure: ${azureSlugs.map((s) => `\`${s}\``).join(", ")}`,
      `- GCP: ${gcpSlugs.map((s) => `\`${s}\``).join(", ")}`,
    ].join("\n"),
  );
});

unit(
  "licensing-reminder",
  {
    target: SKILL_MD,
    values: { ccByMajor: 4, ccByMinor: 0, day: 2, year: 2026, awsMajor: 2 },
  },
  (u) => {
    const licensingMd = readRepoText("LICENSING.md");
    const uiLicenseMd = readRepoText("licenses/thesvg-ui-icons-license.md");
    const siteLicenseMd = readRepoText("licenses/thesvg-site-license.md");
    const uiReactPkg = JSON.parse(
      readRepoText("packages/ui-react/package.json"),
    ) as { license: string };

    expect(licensingMd).toContain("thesvg Site License");
    expect(licensingMd).toContain("CC BY 4.0");
    expect(licensingMd).toContain("2 December 2026");
    expect(uiLicenseMd).toContain("CC-BY-4.0");
    expect(siteLicenseMd).toContain("LicenseRef-thesvg-site");
    expect(uiReactPkg.license).toBe("(CC-BY-4.0 AND MIT)");

    const awsIcons = icons.filter((icon) => icon.collection === "aws");
    expect(awsIcons.length).toBeGreaterThan(0);
    expect(awsIcons.every((icon) => icon.license === "CC-BY-ND-2.0")).toBe(
      true,
    );

    u.markdown(
      "theSVG packages, tooling, and brand registry are MIT (the website code and design are under the thesvg Site License, and the UI icons are CC BY 4.0 from 2 December 2026, while UI icon versions published before that date stay under the MIT license they shipped with; see `LICENSING.md`). Individual brand marks remain trademarks of their respective owners. For commercial use, the user should review each brand's usage guidelines. AWS Architecture Icons are CC BY-ND 2.0 (no derivatives, distribute unmodified).",
    );
  },
);

unit(
  "submit-missing-brand",
  { target: SKILL_MD, values: { minDomainDays: 30 } },
  (u) => {
    const contributingMd = readRepoText("CONTRIBUTING.md");
    expect(contributingMd).toContain("Brand domain at least 30 days old");

    const issueBody = buildIssueBody({
      iconName: "Acme",
      slug: "acme",
      websiteUrl: "https://acme.example",
      guidelinesUrl: "",
      hex: "000000",
      categories: ["DevTools"],
      license: "MIT",
      licenseNeedsTriage: false,
      svg: '<svg viewBox="0 0 24 24"></svg>',
      checks: [],
    });
    expect(issueBody).toContain(`${SITE_ORIGIN}/submit`);

    u.markdown(
      [
        "```",
        `${SITE_ORIGIN}/submit`,
        "```",
        "",
        "The maintainers accept brand submissions for any company with a domain at least 30 days old.",
      ].join("\n"),
    );
  },
);

const figmaManifest = JSON.parse(
  readRepoText("extensions/figma/manifest.json"),
) as { id: string };

unit(
  "installable-integrations",
  { target: SKILL_MD, values: { figmaPluginId: figmaManifest.id } },
  (u) => {
    const vscodePkg = JSON.parse(
      readRepoText("extensions/vscode/package.json"),
    ) as { publisher: string; name: string };
    const raycastPkg = JSON.parse(
      readRepoText("extensions/raycast/package.json"),
    ) as { author: string; name: string };
    const mcpPkg = JSON.parse(readRepoText("packages/mcp/package.json")) as {
      name: string;
    };

    expect(figmaManifest.id).toMatch(/^\d+$/);
    expect(`${vscodePkg.publisher}.${vscodePkg.name}`).toBe("glincker.thesvg");
    expect(`${raycastPkg.author}/${raycastPkg.name}`).toBe("thegdsks/thesvg");
    expect(mcpPkg.name).toBe("@thesvg/mcp-server");

    u.markdown(
      [
        `- **Figma plugin**: \`https://www.figma.com/community/plugin/${figmaManifest.id}\``,
        `- **VS Code extension**: \`${vscodePkg.publisher}.${vscodePkg.name}\` on Marketplace`,
        `- **Raycast**: \`${raycastPkg.author}/${raycastPkg.name}\` on Raycast Store`,
        `- **MCP server**: \`${mcpPkg.name}\` on npm (for Claude Desktop, Cursor, Windsurf)`,
      ].join("\n"),
    );
  },
);

// ---------------------------------------------------------------------------
// skills/thesvg/examples/aws-architecture-diagram.md
// ---------------------------------------------------------------------------

const AWS_DIAGRAM_ROWS: Array<{
  slug: string;
  component: string;
  role: string;
}> = [
  {
    slug: "aws-amazon-route-53",
    component: "Amazon Route 53",
    role: "DNS for the app domain",
  },
  {
    slug: "aws-amazon-cloudfront",
    component: "Amazon CloudFront",
    role: "CDN in front of the web app",
  },
  {
    slug: "aws-amazon-simple-storage-service",
    component: "Amazon S3",
    role: "Hosts the static web app",
  },
  {
    slug: "aws-amazon-cognito",
    component: "Amazon Cognito",
    role: "User sign-in",
  },
  {
    slug: "aws-amazon-api-gateway",
    component: "Amazon API Gateway",
    role: "Public API entry point",
  },
  {
    slug: "aws-aws-lambda",
    component: "AWS Lambda",
    role: "API handlers and the image worker",
  },
  {
    slug: "aws-amazon-dynamodb",
    component: "Amazon DynamoDB",
    role: "App data",
  },
  {
    slug: "aws-amazon-simple-queue-service",
    component: "Amazon SQS",
    role: "Queue for image processing jobs",
  },
  {
    slug: "aws-amazon-cloudwatch",
    component: "Amazon CloudWatch",
    role: "Logs and metrics",
  },
];

unit(
  "aws-diagram-table",
  { target: AWS_DIAGRAM_MD, values: { imgSize: 32, route53: 53 } },
  (u) => {
    const tableRows = AWS_DIAGRAM_ROWS.map(({ slug, component, role }) => {
      const icon = requireIcon(slug);
      const url = variantUrl(icon, "default");
      expect(existsSync(join(REPO_ROOT, "public", icon.variants.default!))).toBe(
        true,
      );
      return `| <img src="${url}" width="32" height="32" alt="${component}" /> | ${component} | ${role} | \`${slug}\` |`;
    });

    u.markdown(
      [
        "| Icon | Component | Role in the system | theSVG slug |",
        "|---|---|---|---|",
        ...tableRows,
      ].join("\n"),
    );
  },
);

unit(
  "aws-diagram-variants",
  { target: AWS_DIAGRAM_MD, values: { tier16: 16, tier32: 32, tier64: 64 } },
  (u) => {
    for (const { slug } of AWS_DIAGRAM_ROWS) {
      const icon = requireIcon(slug);
      for (const tier of ["16", "32", "64"] as const) {
        const relPath = icon.variants[tier];
        expect(relPath, `Missing ${tier} variant for ${slug}`).toBeDefined();
        expect(
          existsSync(join(REPO_ROOT, "public", relPath!)),
          `Missing SVG file ${relPath} for ${slug}`,
        ).toBe(true);
      }
    }

    const lambda = requireIcon("aws-aws-lambda");
    const url64 = variantUrl(lambda, "64");

    u.markdown(
      `These AWS icons also have 16, 32 and 64 variants (set the display size yourself), for example \`${url64}\`.`,
    );
  },
);
