/**
 * Small, data-driven gaps the registry cannot cover on its own. Everything
 * else is derived from slugs, titles and aliases in stack-match.ts.
 */

/** Dependency name to icon slug, only where the npm name differs from the brand slug. */
export const NAME_OVERRIDES: Readonly<Record<string, string>> = {
  next: "nextjs",
  node: "nodedotjs",
  tailwindcss: "tailwind-css",
  shadcn: "shadcn-ui",
};

/** npm scope to icon slug where the scope is a project name under a different slug. */
export const SCOPE_OVERRIDES: Readonly<Record<string, string>> = {
  tailwindcss: "tailwind-css",
  sveltejs: "svelte",
};

/** Scopes that only namespace another package, so the package part is looked up instead (@types/react is react). */
export const PASSTHROUGH_SCOPES: ReadonlySet<string> = new Set(["types"]);

/** Name prefix to slug for plugin and config packages that belong to one tool. */
export const PLUGIN_PREFIXES: Readonly<Record<string, string>> = {
  "eslint-config-": "eslint",
  "eslint-plugin-": "eslint",
  "babel-plugin-": "babel",
  "babel-preset-": "babel",
  "prettier-plugin-": "prettier",
  "vite-plugin-": "vite",
};

/** Trailing parts that name a flavour of the same brand (react-dom is react). */
export const NAME_SUFFIXES: readonly string[] = ["-dom", "-cli", "-core", "-js", ".js"];

/** Tools whose ecosystem packages share the name as a prefix (i18next-http-backend). */
export const FAMILY_ROOTS: readonly string[] = [
  "i18next",
  "webpack",
  "rollup",
  "storybook",
  "jest",
  "cypress",
];
