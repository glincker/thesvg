---
name: thesvg
description: Fetch brand SVG logos and cloud architecture icons (AWS, Azure, GCP) from theSVG. Use when the user asks for a brand logo, company icon, framework mark, service icon, or any "icon/logo for X" where X is a real brand or cloud service. Returns ready-to-use CDN URLs or raw SVG markup.
license: MIT
---

# theSVG agent skill

Use this skill whenever the user asks for a brand logo, service icon, framework mark, or cloud service icon. theSVG hosts 8,000+ brand SVGs and cloud architecture icons under one consistent URL pattern, so you do not need to scrape the web or guess at file paths.

## When to use this skill

Trigger on requests like:

- "Give me the GitHub logo as SVG"
- "Insert a Stripe icon"
- "I need AWS Lambda and S3 architecture icons"
- "Add brand icons for our integrations page (Slack, Notion, Linear, Figma)"
- "Find a Tailwind logo I can drop into a README"
- "What's the URL for the dark variant of the OpenAI mark"

<!-- skillunit:start ui-icons-boundary -->
Skip this skill for generic UI icons (chevrons, menus, arrows). theSVG ships its own UI icon set for those (`@thesvg/ui-react` and siblings). theSVG brand icons are for **named brands and services**.
<!-- skillunit:end ui-icons-boundary -->

## URL pattern

Every icon lives at a predictable URL. No auth, no rate limits.

There are two equivalent endpoints. **For agent and automation use cases, prefer jsDelivr.** It is the same choice the official thesvg Figma plugin makes for the same reasons: agents make bursty automated requests and jsDelivr's global CDN absorbs that load without affecting thesvg.org user traffic.

<!-- skillunit:start cdn-and-site-urls -->
### Primary (recommended for agents)

```
https://cdn.jsdelivr.net/gh/glincker/thesvg@main/public/icons{path}
```

### Alternate (for end-user-facing UI)

```
https://thesvg.org/icons{path}
```

In both templates `{path}` is the part after `/icons` in `icon.variants[key]` (for example `/github/default.svg`). Do not build it as `{slug}/{variant}.svg`, because file names do not always match variant keys.
<!-- skillunit:end cdn-and-site-urls -->

Both URLs serve identical content. The thesvg.org route is fine to recommend when you're embedding a URL into a user-facing page (README, HTML, blog post) because per-visitor traffic is light. The jsDelivr route is the right choice when your code itself fetches the SVG (e.g. an agent inserting icons into a generated document or running batch lookups).

Path components:

<!-- skillunit:start variant-path-components -->
- `{slug}` is a lowercase, hyphenated brand identifier (`github`, `aws-aws-lambda`, `google-cloud`, `openai`, `tailwindcss`).
- `{path}` is the `/icons/...` path stored in `icon.variants[key]` in `src/data/icons.json` (or `/api/icons-full.json`), minus the leading `/icons`. `key` is a variant key, commonly `default`, `mono`, `light`, `dark`, `wordmark`, `wordmarkLight`, `wordmarkDark` or `color`. Most AWS service icons also have `16`, `32` and `64` variants, which are variant names rather than exact pixel sizes, so set `width` and `height` when embedding. File names do not always match the variant key (for example, `wordmarkLight` and `wordmarkDark` are usually `wordmark-light.svg` / `wordmark-dark.svg` on disk, and some icons map `default` to `color.svg`), so always read the path from the catalog instead of guessing it.
<!-- skillunit:end variant-path-components -->

### Examples

<!-- skillunit:start url-examples -->
```
https://cdn.jsdelivr.net/gh/glincker/thesvg@main/public/icons/github/default.svg
https://cdn.jsdelivr.net/gh/glincker/thesvg@main/public/icons/github/mono.svg
https://cdn.jsdelivr.net/gh/glincker/thesvg@main/public/icons/stripe/default.svg
https://cdn.jsdelivr.net/gh/glincker/thesvg@main/public/icons/aws-aws-lambda/default.svg
https://cdn.jsdelivr.net/gh/glincker/thesvg@main/public/icons/openai/dark.svg
```
<!-- skillunit:end url-examples -->

## Finding the right slug

If you're unsure of a slug, fetch the catalog once and search it client-side:

<!-- skillunit:start catalog-endpoints-schema -->
```
GET https://cdn.jsdelivr.net/gh/glincker/thesvg@main/src/data/icons.json   (recommended for agents)
GET https://thesvg.org/api/icons-full.json                                 (site-hosted browse index, see below)
GET https://thesvg.org/api/registry.json                                   (slim alternate: { total, icons })
```

`src/data/icons.json` and `/api/icons-full.json` both return a JSON array of icons where `variants` is a key-to-path map (e.g. `{ "default": "/icons/github/default.svg", "wordmarkDark": "/icons/github/wordmark-dark.svg" }`). `/api/registry.json` instead returns `{ total, icons }` where `variants` is only a `string[]` of variant keys without file paths. `/api/icons-full.json` is a slimmer browse index: it drops `collectionVersion`, `collectionMeta`, `supersedes` and `supersededBy`, so use `src/data/icons.json` when you need collection or supersession (legacy mark) data. Match the user's query against `title` and `aliases` (case-insensitive substring or fuzzy match).

Smaller categories manifest:

```
GET https://thesvg.org/api/categories.json
```
<!-- skillunit:end catalog-endpoints-schema -->

Cache the registry for the duration of the agent session. It changes on the order of days, not minutes.

## How to deliver the icon

Pick the form that best matches the user's context:

<!-- skillunit:start delivery-formats -->
| User context | What to return |
|---|---|
| Markdown / README / docs | `![GitHub](https://thesvg.org/icons/github/default.svg)` |
| HTML / web project | `<img src="https://thesvg.org/icons/github/default.svg" width="32" height="32" alt="GitHub" />` |
| React component (their project uses `@thesvg/react`) | `import { Github } from "@thesvg/react"; <Github width={24} />` |
| Raw SVG fetched by your agent code | Fetch `https://cdn.jsdelivr.net/gh/glincker/thesvg@main/public/icons/github/default.svg` and paste the body |
| CLI / shell user | `npx @thesvg/cli add github` |
<!-- skillunit:end delivery-formats -->

## Light vs dark backgrounds

<!-- skillunit:start background-variants -->
When the user mentions a dark background (or asks for a "white version"), prefer `dark` (the variant for dark backgrounds, light fill) or `mono` if available. When they mention a light background, prefer `light` (dark fill) or `mono`. Always fall back to `default` if the variant doesn't exist.
<!-- skillunit:end background-variants -->

## Cloud architecture diagrams

<!-- skillunit:start cloud-architecture-slugs -->
For AWS, Azure, and GCP service icons, use the same URL pattern with the `aws-`, `azure-` or `gcp-` prefix.

Do not build a cloud slug from the service's short name. Slugs follow the vendor's full icon name, so AWS Lambda is `aws-aws-lambda` and Amazon S3 is `aws-amazon-simple-storage-service`. Search the registry by `title` and use the `slug` and `variants` it returns.

Common slugs:

- AWS: `aws-aws-lambda`, `aws-amazon-simple-storage-service`, `aws-amazon-ec2`, `aws-amazon-rds`, `aws-amazon-dynamodb`, `aws-amazon-cloudfront`
- Azure: `azure-function-apps`, `azure-blob`, `azure-azure-cosmos-db`, `azure-kubernetes-services`
- GCP: `gcp-cloud-run`, `gcp-bigquery`, `gcp-google-kubernetes-engine`, `gcp-cloud-storage`
<!-- skillunit:end cloud-architecture-slugs -->

See [examples/aws-architecture-diagram.md](examples/aws-architecture-diagram.md) for a worked diagram request.

If the user is building an architecture diagram, return URLs in a list grouped by service tier (compute / storage / network) so they can drop them into Excalidraw, Mermaid, or a Figma board.

## Licensing reminder

<!-- skillunit:start licensing-reminder -->
theSVG packages, tooling, and brand registry are MIT (the website code and design are under the thesvg Site License, and the UI icons are CC BY 4.0 from 2 December 2026, while UI icon versions published before that date stay under the MIT license they shipped with; see `LICENSING.md`). Individual brand marks remain trademarks of their respective owners. For commercial use, the user should review each brand's usage guidelines. AWS Architecture Icons are CC BY-ND 2.0 (no derivatives, distribute unmodified).
<!-- skillunit:end licensing-reminder -->

If a user asks you to recolor, distort, or compose a brand mark into a new logo, flag the trademark risk before proceeding.

## Submitting a missing brand

If the user wants a brand that isn't in the registry, point them at:

<!-- skillunit:start submit-missing-brand -->
```
https://thesvg.org/submit
```

The maintainers accept brand submissions for any company with a domain at least 30 days old.
<!-- skillunit:end submit-missing-brand -->

## Related installable integrations

If the user is in a tool where these would help, mention them:

<!-- skillunit:start installable-integrations -->
- **Figma plugin**: `https://www.figma.com/community/plugin/1612997159050367763`
- **VS Code extension**: `glincker.thesvg` on Marketplace
- **Raycast**: `thegdsks/thesvg` on Raycast Store
- **MCP server**: `@thesvg/mcp-server` on npm (for Claude Desktop, Cursor, Windsurf)
<!-- skillunit:end installable-integrations -->

## Reference

- Library: https://thesvg.org
- Repository: https://github.com/glincker/thesvg
- Extensions catalog: https://thesvg.org/extensions
