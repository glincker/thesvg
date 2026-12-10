# Contributing to theSVG

Thank you for your interest in contributing to theSVG! This guide will help you
get started.

## Ways to Contribute

### Submit a New Icon

You have two options:

**A. Via the submit form** (easiest):

1. Go to [thesvg.org/submit](https://thesvg.org/submit)
2. Upload the SVG, fill in the brand name, category, and website URL
3. Submit — this opens a triaged issue

**B. Via a direct PR** (faster if you're comfortable with git):

1. Fork the repo and branch off `main`: `git checkout -b feat/icon-{slug}`
2. Drop the SVG at `public/icons/{slug}/default.svg`
3. Add an entry to `src/data/icons.json` at the correct alphabetical position, following the schema:
   ```json
   {
     "slug": "your-brand",
     "title": "Your Brand",
     "aliases": [],
     "hex": "F97316",
     "categories": ["DevTool"],
     "variants": { "default": "/icons/your-brand/default.svg" },
     "license": "CC0-1.0",
     "url": "https://yourbrand.com",
     "collection": "brands",
     "dateAdded": "2026-05-16"
   }
   ```
4. Open a PR titled `feat: add {slug} icon`. The triage workflow will auto-label it; if everything passes (`Validate SVG`, `Lint & Build`), it'll auto-merge.

**Requirements for icon submissions (both paths):**

- SVG format only (no PNG, JPG, etc.)
- Must be an official brand logo or icon
- Must have a valid `viewBox` attribute
- File size under 50KB
- No embedded `<script>` tags, event handlers, or `javascript:` URIs
- No raster images embedded in the SVG
- Brand domain at least 30 days old (we reject fresh-spun-up sites)
- One valid category from the [issue template's dropdown](.github/ISSUE_TEMPLATE/icon_request.yml)
- Preferably optimized with [SVGO](https://github.com/svg/svgo)

You can add a reviewed variant to [`src/data/variant-artwork-types.ts`](src/data/variant-artwork-types.ts). Use its slug and variant key from `icons.json`. Review the actual SVG to choose `symbol`, `wordmark`, or `combination`. Update the classification if you replace the artwork.

### Report an Issue

- **Incorrect icon data** - wrong brand name, color, category, or URL
- **Missing variants** - brand has a dark/light/mono version we don't have
- **Broken icon** - SVG doesn't render correctly
- **Package bug** - import errors, TypeScript issues, build problems

Use the appropriate [issue template](https://github.com/glincker/thesvg/issues/new/choose).

### Add or Improve a UI Icon

UI icons are the interface icons we draw ourselves (a separate section from brand icons). See [UI icons](#ui-icons) below.

### Improve the Code

1. Fork the repository
2. Create a feature branch: `git checkout -b feat/my-feature`
3. Make your changes
4. Run the build: `cd packages/icons && npm run build`
5. Run audits: `npm run audit && npm run validate`
6. Commit with conventional commits: `feat: add new feature`
7. Open a pull request

## Development Setup

```bash
# Clone the repo
git clone https://github.com/glincker/thesvg.git
cd thesvg

# Install dependencies
pnpm install

# Run the website
pnpm dev

# Build the icon package
cd packages/icons
npm run build
npm run audit
npm run validate
```

Brand icons and UI icons are tested separately, so run only what your change affects:

```bash
pnpm test:brand   # brand icon code, data and the brand packages
pnpm test:ui      # UI icon data, generated files, the quality score and the @thesvg/ui* packages
pnpm test         # both
pnpm lint         # also enforces the brand and UI import boundary
```

CI does the same: it looks at which files a pull request changes and runs only the matching test jobs. A change outside both areas (shared components, config, the lockfile) runs everything.

## UI Icons

UI icons live apart from brand icons, with their own data, tests and packages (`@thesvg/ui*`).

### Where things live

| Path | What it is | Edit by hand? |
|------|------------|---------------|
| `src/data/ui/sets/<set-id>.json` | One file per release set, one line per icon: slug, tags, geometry | Yes, this is the source |
| `src/data/ui/popular.json` | Slugs shown first on the UI icons home | Yes |
| `src/data/ui-icons.json` | Manifest the packages, CLI, MCP server and extensions read | No, generated |
| `src/data/ui/looks/<look>.json` | Every icon in one look, slug to SVG text | No, generated |
| `src/lib/ui-icons/sets.generated.ts` | The site's import list for the set files | No, generated |
| `src/lib/ui-icons/`, `src/components/ui-icons/`, `src/app/ui/` | The UI icons code | Yes |

The per-icon `.svg` files (`public/ui`) are build artifacts for hotlinking and are not committed.

### Adding an icon

1. Draw it on a 24 by 24 grid, inside the 1 to 23 live area. Only submit icons you drew yourself. Do not trace, convert or adapt icons from another set.
2. Add one line to a set file. Geometry is a list of `[tag, attributes]` pairs (`path`, `circle`, `line`, `rect`, `polyline` and so on):

   ```json
   {"slug":"bell","tags":["notification","alert","ring"],"nodes":[["path",{"d":"M6 17V11a6 6 0 0 1 12 0v6Z"}],["path",{"d":"M10 20h4"}]]}
   ```

   A new drop is a new file in `src/data/ui/sets/`. The file name must equal the set id and it needs a `releaseDate`.
3. Run `pnpm ui:build`. It renders all seven looks, writes the manifest and look files and prints the lowest quality score.
4. Run `pnpm test:ui`, then commit the set file together with everything `ui:build` changed.

Slugs are kebab-case and unique across all sets. Give every icon at least two tags, four for full marks, and a real category (the category comes from the slug, see `src/lib/ui-icons/style.ts`).

### Quality score

Every icon is scored out of 100 when the set is built: grid fit (inside the live area and centered), looks (all seven render cleanly), visual weight (against the median of the set) and metadata (tags and category). The build fails if any icon scores below the minimum. Thresholds are read from the environment and have defaults in `src/lib/ui-icons/quality.ts`: `UI_QUALITY_MIN_SCORE` (70), `UI_QUALITY_LIVE_MIN`, `UI_QUALITY_LIVE_MAX`, `UI_QUALITY_CENTER_TOLERANCE`, `UI_QUALITY_WEIGHT_LOW` and `UI_QUALITY_WEIGHT_HIGH`.

### Keeping brand and UI apart

- UI code (`src/lib/ui-icons`, `src/components/ui-icons`, `src/app/ui`) does not import brand code, and brand code does not import UI code. ESLint enforces both directions. The few shared building blocks and the files allowed to cross are listed at the top of `eslint.config.mjs`. Do not widen those lists to silence an error.
- The npm packages `@thesvg/ui-react`, `-vue`, `-svelte` and `-react-native` are built by one shared builder in `scripts/ui`. Do not copy a generator into a package.
- Icons in site chrome use our own UI icons: `<UiGlyph name="arrow-right" />` from `@/components/ui-glyph`. Do not add Lucide or Phosphor imports. If an icon you need is missing, add it to a set file.

## Flags

Country and region flags are generated, not hand-edited. To add a missing flag or fix a wrong one, open a [missing or wrong flag issue](https://github.com/glincker/thesvg/issues/new?template=flag_fix.yml) with the source and its license, or send a PR that edits the source mapping in `scripts/flags/generate-flags.mjs` and reruns the generator. Accepted licenses are MIT, CC0, public domain with proof and Apache 2.0. The full guide, checklist and the rules about attribution (kept at package level, never inside the SVG files) are in [docs/flags-contributing.md](./docs/flags-contributing.md).

## Commit Convention

We use [conventional commits](https://www.conventionalcommits.org/):

- `feat: add new feature` - triggers a minor release
- `fix: fix a bug` - triggers a patch release
- `feat!: breaking change` - triggers a major release
- `docs: update readme` - no release
- `chore: maintenance` - no release

## Collections

theSVG organizes icons into collections. Each icon belongs to exactly one collection:

| Collection | Slug prefix | Source | License |
|------------|------------|--------|---------|
| Brand Icons | *(none)* | Community submissions | Per-brand |
| AWS Architecture | `aws-` | Official AWS icon package | [CC BY-ND 2.0](https://creativecommons.org/licenses/by-nd/2.0/) |
| GCP *(planned)* | `gcp-` | Google Cloud icons | TBD |
| Azure *(planned)* | `azure-` | Microsoft Azure icons | TBD |

### Submitting brand icons

Use [thesvg.org/submit](https://thesvg.org/submit) or open a PR. Brand icons go in `public/icons/{slug}/` and get `"collection": "brands"` in icons.json.

### Architecture icon collections (AWS, GCP, Azure)

Architecture icons are imported in bulk from official icon packages using scripts in `scripts/`. These icons are **not modified** -- all SVG files (including size variants like 16/32/64px) are provided by the official package and copied verbatim to comply with their respective licenses. Do not submit individual architecture icons through the submit form.

To update an architecture collection (e.g., when AWS releases a new quarterly icon set):

1. Download the latest official icon package
2. Run the import script: `npx tsx scripts/import-aws-icons.ts`
3. Verify the import: check `src/data/icons.json` and `public/icons/aws-*/`
4. Open a PR with the updated icons

## Icon Data Structure

Icons are stored in `src/data/icons.json`. Each entry:

```json
{
  "slug": "github",
  "title": "GitHub",
  "aliases": ["gh"],
  "hex": "181717",
  "categories": ["DevTool", "VCS"],
  "variants": {
    "default": "/icons/github/default.svg",
    "mono": "/icons/github/mono.svg"
  },
  "license": "MIT",
  "url": "https://github.com",
  "collection": "brands",
  "dateAdded": "2026-03-07"
}
```

For architecture icons, additional fields:

```json
{
  "slug": "aws-amazon-s3",
  "title": "Amazon S3",
  "collection": "aws",
  "collectionVersion": "2026-Q1",
  "collectionMeta": {
    "type": "service",
    "parent": "Storage"
  }
}
```

SVG files live in `public/icons/{slug}/{variant}.svg`.

### Version lineage (rebrands and legacy marks)

When a brand replaces its logo (Microsoft 2012 to 2026, Twitter to X, Slack 2019, etc.) we keep the previous mark in the catalog as a separate slug instead of overwriting history. Two optional fields document the relationship:

- `supersedes` on the current entry, pointing to the older slug
- `supersededBy` on the older entry, pointing to the current slug

Both sides MUST agree. The validator script `tools/validate-lineage.mjs` (run automatically in CI) fails the build if a `supersedes` link is not mirrored by a `supersededBy` link on the other entry.

```jsonc
// new canonical entry
{
  "slug": "thesvg",
  "title": "theSVG",
  "supersedes": "thesvg-legacy"
}
// archived predecessor entry
{
  "slug": "thesvg-legacy",
  "title": "theSVG (legacy)",
  "supersededBy": "thesvg"
}
```

When you ship a rebrand:

1. Move the existing entry to a new slug `{slug}-legacy` (or `{slug}-{year}-q{n}` for a more specific archive label) and copy its SVG files to `public/icons/{slug}-legacy/`.
2. Add the new mark under the original `{slug}` slug.
3. Set `supersedes` on the new entry and `supersededBy` on the legacy entry.
4. `dateAdded`: the legacy entry keeps its original date; the new entry takes the rebrand date.

The icon detail page renders a cross-link card between the two automatically, so a user landing on the legacy version sees "Current version" and vice versa.

This also applies to icon update PRs, not just maintainer-led rebrands. If your submission replaces an existing brand's mark with a newer one, please do not delete or overwrite the old SVG files in place. Split the change into a current entry (the new mark, what the site shows by default) and a `{slug}-legacy` entry (the old mark, old metadata, still searchable for anyone who needs it), linked with `supersedes` and `supersededBy` as described above. The Okta, Jaguar, KFC, and Google Search Console entries in `icons.json` are existing examples of this split if you want a reference to copy.

## Brand Icon Guidelines

- We only include official brand assets - no fan-made or modified logos
- Icons should represent the brand accurately as it appears in official materials
- Do not modify brand colors unless providing a mono variant
- Check the brand's public guidelines or press kit before submitting
- If a brand has explicit restrictions on third-party use, note it in the PR

### Brands that restrict distribution

Some companies actively enforce trademark restrictions on third-party icon
distribution. Before submitting, check whether the brand allows it. If you are
unsure, submit anyway and we will review.

If a brand owner requests removal, we comply within 24 hours. See our
[Trademark Policy](./TRADEMARK.md) for details.

## Legal

By contributing, you agree that your contributions will be licensed under the
project's [MIT License](./LICENSE). The exception is UI icons: a UI icon you
contribute is licensed under
[CC BY 4.0](./licenses/thesvg-ui-icons-license.md). By contributing it you confirm that you drew it
yourself and you grant GLINR Studios a perpetual, worldwide, irrevocable license
to use, modify, sublicense and distribute it under this or any other license.

All brand icons remain the property of their respective owners. Icons are
provided for identification and development purposes only, consistent with
nominative fair use of trademarks. thesvg is not affiliated with, endorsed by,
or sponsored by any of the brands whose icons appear in our library.

AWS Architecture Icons are distributed unmodified under [CC BY-ND 2.0](https://creativecommons.org/licenses/by-nd/2.0/). Amazon
Web Services and all related marks are trademarks of Amazon.com, Inc.

For trademark concerns, see [TRADEMARK.md](./TRADEMARK.md) or contact
[support@glinr.com](mailto:support@glinr.com).

## Become a Moderator

thesvg runs on triage: labeling issues, checking SVG submissions against the
requirements above, and reviewing incoming PRs. If you've been doing that
informally, we'd like to make it official.

**What moderators get**: write access to the repo via the `@glincker/moderators`
team - you can push branches, label/close/reopen issues, and review and merge
PRs on your own. The one carve-out: infra and config paths (CI workflows,
`package.json`, lockfiles, `tsconfig.json`, root config files - see
[CODEOWNERS](./.github/CODEOWNERS)) always require a review from
`@glincker/glinr-owners` before merging, regardless of who else approved.
Everything else - icon submissions, UI, docs - is yours to review and merge
without waiting on a maintainer. GitHub also never lets you approve your own
PR, so your own non-infra changes still need a second moderator or an owner
to sign off.

**What we look for**:

- At least one merged icon or code contribution, or a track record of helpful
  triage on issues/discussions
- Familiarity with the [icon submission requirements](#submit-a-new-icon) so
  you can sanity-check incoming requests (SVG validity, size, domain age,
  category)
- Enough time to check in on new issues/PRs at least weekly

**How to apply**: open a
[Moderator Application](https://github.com/glincker/thesvg/issues/new?template=moderator_application.yml)
issue with links to your prior contributions. We review applications as they
come in and follow up in the issue.

## Questions?

- [Open a discussion](https://github.com/glincker/thesvg/discussions)
- [Browse existing issues](https://github.com/glincker/thesvg/issues)
- [Contact us](https://thesvg.org/contact)
