# @thesvg/mcp-server

## 0.9.7

### Patch Changes

- [#1830](https://github.com/glincker/thesvg/pull/1830) [`0379b2b`](https://github.com/glincker/thesvg/commit/0379b2b05b9ef121f9a92a4747ad6c2de0381308) Thanks [@thegdsks](https://github.com/thegdsks)! - Add 14 brand icons and update Ladybird to its new mark (the old one stays as ladybird-legacy).

## 0.9.6

### Patch Changes

- [#1814](https://github.com/glincker/thesvg/pull/1814) [`36c60c8`](https://github.com/glincker/thesvg/commit/36c60c888d596c197988337e0753af542ca6fa66) Thanks [@thegdsks](https://github.com/thegdsks)! - Add the Ally Bank and JaldiLo icons.

- [#1803](https://github.com/glincker/thesvg/pull/1803) [`254a126`](https://github.com/glincker/thesvg/commit/254a12699a4389a66312affc9c067f16cf9b9b90) Thanks [@thegdsks](https://github.com/thegdsks)! - Serve brand SVGs and UI data from the npm packages on jsDelivr (`@thesvg/static`, `@thesvg/flags`, `@thesvg/ui`) instead of the git repo, which jsDelivr rejects once a release passes its 50 MB limit.

## 0.9.5

### Patch Changes

- feat: cloud diagram blog post, dependency updates and security patches ([#1698](https://github.com/glincker/thesvg/issues/1698))

## 0.9.4

### Patch Changes

- [#1654](https://github.com/glincker/thesvg/pull/1654) [`8fc5650`](https://github.com/glincker/thesvg/commit/8fc5650ad4f65d37bd806772dcc617ccc3343ab5) Thanks [@thegdsks](https://github.com/thegdsks)! - Adds more than 120 new brand icons, so the library now has over 8,000 icons. TanStack gets its new mark with light, dark and wordmark variants, and Reddit, Kiro and Attio gain light, dark and wordmark variants. The CLI and MCP server now resolve each variant to its real file, so wordmark and light or dark variants no longer return a 404.

## 0.9.3

### Patch Changes

- feat: brand lockup in the navbar, mobile bar and footer, plus the thesvg lockup variant ([#1612](https://github.com/glincker/thesvg/issues/1612))

## 0.9.2

### Patch Changes

- fix: flags banner last in the hero, refresh og images ([#1563](https://github.com/glincker/thesvg/issues/1563))

## 0.9.1

### Patch Changes

- [#1543](https://github.com/glincker/thesvg/pull/1543) [`7cb4ede`](https://github.com/glincker/thesvg/commit/7cb4edeae1fbc56cee103998c35e54458669f296) Thanks [@thegdsks](https://github.com/thegdsks)! - Add the Flags category and the new `@thesvg/flags` package: every ISO 3166-1 country plus regional flags (England, Scotland, Wales, Catalonia, the Basque Country, Galicia, the Valencian Community, the Balearic Islands, the Canary Islands, Corsica, Occitania, the EU and the UN), each in 4x3, square and circle, with per-flag React components, plain SVG modules, color palettes, search aliases and `getFlagForLocale`.
  
  Flags are in the shared catalog (website, search, CLI, MCP, CDN) but are not bundled into `@thesvg/icons` or the framework packages. This is not a breaking change: flags were never shipped in those packages before, so their contents are unchanged. Their generators now read the catalog through one shared exclusion list. The CLI and MCP server point flag results at `@thesvg/flags`, and the MCP search lists exact code, number and emoji matches first and returns flag palettes.

## 0.9.0

### Minor Changes

- [#1408](https://github.com/glincker/thesvg/pull/1408) [`e6a825f`](https://github.com/glincker/thesvg/commit/e6a825f21b0de10f2a4df4dbcee0ba30a086bfa3) Thanks [@thegdsks](https://github.com/thegdsks)! - Add UI icon support. The CLI gains `add ui:<slug> [--look <look>]`, `list --ui` and `search --ui`. The MCP server gains an optional `kind` parameter (`brand` by default, or `ui`) and a `look` parameter. Existing calls behave exactly as before.

## 0.8.4

### Patch Changes

- chore(deps-dev): bump the development-minor-patch group with 5 updates ([#1220](https://github.com/glincker/thesvg/issues/1220))

## 0.8.3

### Patch Changes

- chore: land reviewed open PRs and icon requests ([#1161](https://github.com/glincker/thesvg/issues/1161))

## 0.8.2

### Patch Changes

- [#943](https://github.com/glincker/thesvg/pull/943) [`2ce5c79`](https://github.com/glincker/thesvg/commit/2ce5c79cadc5e67c556313b1f5fbc38a42642a38) Thanks [@thegdsks](https://github.com/thegdsks)! - Catch up the release pipeline after the Release - Version workflow was
  silently failing on every push since 2026-08-20 (`@changesets/cli` 3.x
  requires Node 22, the workflow was still pinned to Node 20 - fixed in
  [#942](https://github.com/glincker/thesvg/issues/942)). Each failed run generated a changeset in its own ephemeral
  checkout that was never committed, so nothing accumulated for the last
  ~11 merges. This changeset consolidates them:
  
  - Added Weavefox, Sive, Brevitas, Zero, Orildo, Prusa Research,
    lifesight-light, decathlon-logo, Rilian, Zapal, MeetAndy, and
    Farmsent icons
  - Fixed the outdated Zod logo
  - Fixed a duplicate `zero` icons.json entry introduced by a
    squash-merge race
  - Fixed the iCloud icon's metadata URL

## 0.8.1

### Patch Changes

- docs: update icon counts to 6,500+ across README, packages, and site copy ([#854](https://github.com/glincker/thesvg/issues/854))

## 0.8.0

### Minor Changes

- [#661](https://github.com/glincker/thesvg/pull/661) [`3609a5f`](https://github.com/glincker/thesvg/commit/3609a5f05f2592e0e4e3c15fe1429fa0e2e73de4) Thanks [@thegdsks](https://github.com/thegdsks)! - Onboard Affinity, Outlook Calendar, and Samsung Browser icons; fix Audible source URL

  Adds three community-requested brand icons (Affinity, Outlook Calendar, Samsung Browser)
  with normalized slugs, corrected brand hex values, and valid categories. Also corrects
  the Audible entry URL to the official brand site.

### Patch Changes

- [#664](https://github.com/glincker/thesvg/pull/664) [`9cac540`](https://github.com/glincker/thesvg/commit/9cac5409f60e26dd295001bd6c0f6bc3cd6f7634) Thanks [@thegdsks](https://github.com/thegdsks)! - Correct the Zoho logo to the current official "Logolinism" mark

  The Zoho icon used an outdated single-color mark. Replaced it with the
  current official four-color logo (red, green, blue, yellow): `default`
  and `mono` now carry the interlocking-squares logomark, and new
  `wordmark` / `wordmarkDark` variants provide the full lockup with the
  Zoho wordmark for light and dark backgrounds.

## 0.7.1

### Patch Changes

- docs: fix brand name to theSVG, update icon counts to 6400+, retire VS Code live badge ([#648](https://github.com/glincker/thesvg/issues/648))

## 0.7.0

### Minor Changes

- [#647](https://github.com/glincker/thesvg/pull/647) [`af795b8`](https://github.com/glincker/thesvg/commit/af795b8ef2d5ef2e31d421e84e187ca7dbf94298) Thanks [@thegdsks](https://github.com/thegdsks)! - thesvg v3.1: 6,400+ icons, React package rendering fixes, and GLINR Studios

  New icon milestone: 6,409 brand icons across cloud-native, AI/ML, DevOps, security,
  and productivity tooling. React component rendering fixes for mono variants and
  per-path style fills. GLINR Studios announced as the new home of thesvg.

## 0.6.1

### Patch Changes

- feat: platform expansion — browser stores, open vsx, mcp server ([#566](https://github.com/glincker/thesvg/issues/566))

## 0.6.0

### Minor Changes

- feat: bundle icons.json at build time (no network dependency at startup)
- feat: replace substring search with Fuse.js fuzzy search
- feat: add `list_variants` tool
- feat: fix data types to match actual icons.json schema (variants as object, title field)
- feat: all SVG fetches now use jsDelivr CDN directly
- feat: add smoke test utility (test-smoke.mjs)
- fix: correct icon count to 6,115+

## 0.5.3

### Patch Changes

- ci: path-filter the build, add labeler + dependabot + auto-merge ([#139](https://github.com/glincker/thesvg/issues/139))

## 0.5.2

### Patch Changes

- fix: API docs + CLI registry call, add Selector Logo and myAccessi icons ([#115](https://github.com/glincker/thesvg/issues/115))

## 0.5.1

### Patch Changes

- fix: update org references from GLINCKER to glincker ([#33](https://github.com/glincker/thesvg/issues/33))
