# Governance

thesvg is maintained by the glincker organization and open to contributions.

## Roles

- **Owners** (`@glincker/glinr-owners`) decide on releases, dependencies, CI and repository configuration. Changes to those paths always need an owner review (see `.github/CODEOWNERS`).
- **Moderators** (`@glincker/moderators`) review and merge icon, UI and docs pull requests.
- **Contributors** are anyone who opens an issue or a pull request.

## How decisions are made

Day to day changes are decided in the pull request by the reviewer. Larger changes (a new package, a breaking API change, a license change) are discussed in an issue or a GitHub Discussion first, and an owner makes the final call.

## Releases

Releases use changesets. Merging a change adds a changeset, a bot keeps one "version packages" pull request open, and merging that pull request publishes to npm. Icons are added without a major version bump.

## Becoming a moderator

Contribute regularly, then apply with the moderator application issue form.

## Conduct

Everyone follows the [Code of Conduct](../CODE_OF_CONDUCT.md).
