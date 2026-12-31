# @thesvg/solid

## 4.1.12

### Patch Changes

- feat: add GitHub, Proton, Automattic, Canonical, KDE and Mozilla families ([#1868](https://github.com/glincker/thesvg/issues/1868))

## 4.1.11

### Patch Changes

- fix: draw the GLINR mark with its official keycap outline and layers ([#1841](https://github.com/glincker/thesvg/issues/1841))

## 4.1.10

### Patch Changes

- [#1830](https://github.com/glincker/thesvg/pull/1830) [`0379b2b`](https://github.com/glincker/thesvg/commit/0379b2b05b9ef121f9a92a4747ad6c2de0381308) Thanks [@thegdsks](https://github.com/thegdsks)! - Add 14 brand icons and update Ladybird to its new mark (the old one stays as ladybird-legacy).

## 4.1.9

### Patch Changes

- fix: file the Nano (XNO) icon under Crypto and add its ticker alias ([#1820](https://github.com/glincker/thesvg/issues/1820))

## 4.1.8

### Patch Changes

- [#1814](https://github.com/glincker/thesvg/pull/1814) [`36c60c8`](https://github.com/glincker/thesvg/commit/36c60c888d596c197988337e0753af542ca6fa66) Thanks [@thegdsks](https://github.com/thegdsks)! - Add the Ally Bank and JaldiLo icons.

- [#1812](https://github.com/glincker/thesvg/pull/1812) [`11e5c9d`](https://github.com/glincker/thesvg/commit/11e5c9dbb6792fc15727c7d729568da7578f799b) Thanks [@thegdsks](https://github.com/thegdsks)! - Add dark variants for Amazon and Amazon Kindle, and the round badge mark as an Amazon variant, to the catalog. Packages that ship only the default artwork are unchanged.

## 4.1.7

### Patch Changes

- feat: add xcircle icon ([#1780](https://github.com/glincker/thesvg/issues/1780))

## 4.1.6

### Patch Changes

- feat(icons): add SureThing ([#1781](https://github.com/glincker/thesvg/issues/1781))

## 4.1.5

### Patch Changes

- feat: add git-incognito icon ([#1783](https://github.com/glincker/thesvg/issues/1783))

## 4.1.4

### Patch Changes

- feat: add Rutube, Yandex Disk and Google Translate 2026, plus C# mono ([#1756](https://github.com/glincker/thesvg/issues/1756))

## 4.1.2

### Patch Changes

- feat: add accessibility icons, fix categories, update dependencies ([#1700](https://github.com/glincker/thesvg/issues/1700))

## 4.1.1

### Patch Changes

- fix: remove 99designs icon ([#1673](https://github.com/glincker/thesvg/issues/1673))

## 4.1.0

### Minor Changes

- [#1654](https://github.com/glincker/thesvg/pull/1654) [`8fc5650`](https://github.com/glincker/thesvg/commit/8fc5650ad4f65d37bd806772dcc617ccc3343ab5) Thanks [@thegdsks](https://github.com/thegdsks)! - Adds more than 120 new brand icons, so the library now has over 8,000 icons. TanStack gets its new mark with light, dark and wordmark variants, and Reddit, Kiro and Attio gain light, dark and wordmark variants. The CLI and MCP server now resolve each variant to its real file, so wordmark and light or dark variants no longer return a 404.

## 4.0.22

### Patch Changes

- feat: sign the registry, add canaries, update whatsapp assets and guideline links ([#1641](https://github.com/glincker/thesvg/issues/1641))

## 4.0.21

### Patch Changes

- feat: list all four contact emails on the contact page and README ([#1628](https://github.com/glincker/thesvg/issues/1628))

## 4.0.20

### Patch Changes

- feat: keep previous TCS logo as legacy entry ([#1626](https://github.com/glincker/thesvg/issues/1626))

## 4.0.19

### Patch Changes

- feat: add Levelrail wordmark variants and use them in the footer ([#1619](https://github.com/glincker/thesvg/issues/1619))

## 4.0.18

### Patch Changes

- docs: larger, tighter readme logo and a plain h3 title ([#1615](https://github.com/glincker/thesvg/issues/1615))

## 4.0.17

### Patch Changes

- feat: brand lockup in the navbar, mobile bar and footer, plus the thesvg lockup variant ([#1612](https://github.com/glincker/thesvg/issues/1612))

## 4.0.16

### Patch Changes

- feat: add ramp icon ([#1603](https://github.com/glincker/thesvg/issues/1603))

## 4.0.15

### Patch Changes

- chore(deps): apply patch and minor bumps from stale dependabot PRs ([#1589](https://github.com/glincker/thesvg/issues/1589))

## 4.0.14

### Patch Changes

- feat: add godonateme wordmark variants ([#1586](https://github.com/glincker/thesvg/issues/1586))

## 4.0.12

### Patch Changes

- fix: flags banner last in the hero, refresh og images ([#1563](https://github.com/glincker/thesvg/issues/1563))

## 4.0.11

### Patch Changes

- feat: add trendshift badge to readmes and site footer ([#1559](https://github.com/glincker/thesvg/issues/1559))

## 4.0.10

### Patch Changes

- fix: glinr icon light and dark were reversed, footer partner logo was broken ([#1557](https://github.com/glincker/thesvg/issues/1557))

## 4.0.9

### Patch Changes

- feat: flags in the packages menu and extensions, no repo link on flag pages ([#1548](https://github.com/glincker/thesvg/issues/1548))

## 4.0.8

### Patch Changes

- [#1543](https://github.com/glincker/thesvg/pull/1543) [`7cb4ede`](https://github.com/glincker/thesvg/commit/7cb4edeae1fbc56cee103998c35e54458669f296) Thanks [@thegdsks](https://github.com/thegdsks)! - Add the Flags category and the new `@thesvg/flags` package: every ISO 3166-1 country plus regional flags (England, Scotland, Wales, Catalonia, the Basque Country, Galicia, the Valencian Community, the Balearic Islands, the Canary Islands, Corsica, Occitania, the EU and the UN), each in 4x3, square and circle, with per-flag React components, plain SVG modules, color palettes, search aliases and `getFlagForLocale`.
  
  Flags are in the shared catalog (website, search, CLI, MCP, CDN) but are not bundled into `@thesvg/icons` or the framework packages. This is not a breaking change: flags were never shipped in those packages before, so their contents are unchanged. Their generators now read the catalog through one shared exclusion list. The CLI and MCP server point flag results at `@thesvg/flags`, and the MCP search lists exact code, number and emoji matches first and returns flag palettes.

## 4.0.7

### Patch Changes

- fix: update deepgram brand color to E042FF ([#1541](https://github.com/glincker/thesvg/issues/1541))

## 4.0.6

### Patch Changes

- feat: add icons for projects that use thesvg ([#1535](https://github.com/glincker/thesvg/issues/1535))

## 4.0.5

### Patch Changes

- feat: add gong symbol variant ([#1531](https://github.com/glincker/thesvg/issues/1531))

## 4.0.4

### Patch Changes

- feat: add lumin icon ([#1493](https://github.com/glincker/thesvg/issues/1493))

## 4.0.3

### Patch Changes

- feat: add 27 self-hosted app icons ([#1483](https://github.com/glincker/thesvg/issues/1483))

## 4.0.1

### Patch Changes

- feat: add Astro, Solid, Preact, plain JS and static packages ([#1430](https://github.com/glincker/thesvg/issues/1430))
