export type SnippetFormat = "react" | "vue" | "html" | "nextjs" | "css" | "cli" | "mcp";

import { CDN_ORIGIN, SITE_ORIGIN, guessVariantPath, type VariantMap } from "@/lib/variant-url";

/**
 * Convert a kebab-case icon slug to PascalCase for use as a component name.
 * Handles edge cases: dots, numbers at start of a word, etc.
 *
 * Examples:
 *   "github"              -> "Github"
 *   "visual-studio-code"  -> "VisualStudioCode"
 *   "42crunch"            -> "I42crunch"
 *   "c++"                 -> "CPlusPlus" (sanitized)
 *   "node.js"             -> "NodeJs"
 */
export function slugToPascalCase(slug: string): string {
  // Replace dots with hyphens so "node.js" becomes "node-js"
  let normalized = slug.replace(/\./g, "-");

  // Replace "+" with "Plus" and "&" with "And" for common symbols
  normalized = normalized.replace(/\+/g, "plus-").replace(/&/g, "and-");

  // Strip any remaining non-alphanumeric, non-hyphen characters
  normalized = normalized.replace(/[^a-z0-9-]/gi, "-");

  // Collapse multiple hyphens
  normalized = normalized.replace(/-+/g, "-").replace(/^-|-$/g, "");

  const parts = normalized.split("-");
  const pascalParts = parts.map(
    (part) => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase()
  );
  const pascal = pascalParts.join("");

  // Match the React package's prefix for numeric-leading slugs.
  if (/^\d/.test(pascal)) {
    return `I${pascal}`;
  }

  return pascal;
}

function getCdnUrl(slug: string, variant: string, variants?: VariantMap): string {
  return `${CDN_ORIGIN}${variants?.[variant] ?? guessVariantPath(slug, variant)}`;
}

function getSiteUrl(slug: string, variant: string, variants?: VariantMap): string {
  return `${SITE_ORIGIN}${variants?.[variant] ?? guessVariantPath(slug, variant)}`;
}

/**
 * CSS class name derived from slug, e.g. "visual-studio-code" stays as-is.
 */
function slugToClassName(slug: string): string {
  return slug.replace(/[^a-z0-9-]/g, "-").replace(/-+/g, "-");
}

export function generateSnippet(
  slug: string,
  title: string,
  format: SnippetFormat,
  variant: string = "default",
  variants?: VariantMap
): string {
  const componentName = slugToPascalCase(slug);
  const cdnUrl = getCdnUrl(slug, variant, variants);
  const siteUrl = getSiteUrl(slug, variant, variants);
  const cssClass = `icon-${slugToClassName(slug)}`;

  switch (format) {
    case "react": {
      const variantProp =
        variant && variant !== "default" ? ` variant="${variant}"` : "";
      return `import { ${componentName} } from '@thesvg/react';

export default function App() {
  return <${componentName}${variantProp} className="h-6 w-6" />;
}`;
    }

    case "vue":
      return `<template>
  <img
    src="${cdnUrl}"
    alt="${title}"
    class="h-6 w-6"
  />
</template>`;

    case "html":
      return `<img
  src="${cdnUrl}"
  alt="${title}"
  width="24"
  height="24"
/>`;

    case "nextjs":
      return `import Image from 'next/image';

export default function App() {
  return (
    <Image
      src="${siteUrl}"
      alt="${title}"
      width={24}
      height={24}
    />
  );
}`;

    case "css":
      return `.${cssClass} {
  background-image: url('${cdnUrl}');
  background-size: contain;
  background-repeat: no-repeat;
  width: 24px;
  height: 24px;
}`;

    case "cli":
      return `# Install globally
npm install -g @thesvg/cli

# Add icon to your project
npx @thesvg/cli add ${slug}

# Add as React/JSX component
npx @thesvg/cli add ${slug} --format jsx

# Search for related icons
npx @thesvg/cli search ${slug.split("-")[0]}`;

    case "mcp":
      return `// Claude Desktop / Cursor / Windsurf
// Add to your MCP config:
{
  "mcpServers": {
    "thesvg": {
      "command": "npx",
      "args": ["-y", "@thesvg/mcp-server"]
    }
  }
}

// Then ask your AI:
// "Get the ${title} SVG icon"
// "Search for icons like ${slug}"`;

    default:
      return "";
  }
}
