---
name: primer-react-upgrade
description: Use when upgrading @primer/react, planning a version upgrade, or migrating deprecated Primer React APIs. Do not use for ordinary component usage or changes to Primer React internals that do not upgrade a consuming project.
---

# Upgrade @primer/react

Upgrade the dependency and migrate affected usage together. Use the consuming
project's package manager, workspace conventions, and existing checks.

## Choose the path

- **Replace a named API in the installed version** (no version change): open the
  installed package's `docs/migration/README.md`, read only the matching guide,
  and go to [Update and migrate](#update-and-migrate) step 3. Skip the upgrade
  range, changelog, and lockfile steps. If no guide matches, use the API's
  `@deprecated` notes and the replacement's `dist/docs` props and examples.
- **Upgrade versions**, or finish an upgrade that already changed versions:
  follow every section below.

Each guide includes the replacement's mapping, so read the replacement's
`dist/docs` only for props the guide does not cover.

## Establish the upgrade range

1. Read the consuming workspace's manifest and lockfile. Record the declared
   range and exact installed version; they are not interchangeable. Locate the
   closest installed `@primer/react` package, including hoisted installs, and
   confirm its `package.json` name and version.
2. Confirm the target version. If none is specified, resolve the latest stable
   release through the project's configured registry. Confirm scope before
   crossing a major version or choosing a prerelease.
3. Check the target's runtime and peer dependency requirements. Include related
   dependency updates only when required for compatibility. Preserve unrelated
   work and avoid broad dependency refreshes.

## Find relevant migrations

- Read `docs/AGENTS.md` and `docs/migration/README.md` from the target package.
  An older installed copy cannot describe later changes. If planning before
  installation, use the exact target release's package or versioned repository
  docs, not unversioned `main` or docs for a different version.
- Read the changelog for every release between the installed and target
  versions. The migration index is intentionally incomplete. If an older target
  has no bundled migration index, use its changelog, types, and version-matched
  guides; do not assume there are no migrations.
- Match indexed entrypoints and exports against actual imports, re-exports,
  wrappers, props, styles, and tests. Include relevant deprecated usage even
  when its deprecation predates the installed version.
- Read only applicable guides. A `>version` entry is a lower bound, not an
  exact release: check the changelog if the timing matters, and do not skip
  the guide solely because the installed version is above that bound. Apply
  guides in release order, checking that the final API still exists in the
  target version.
- Cite the specific guide or changelog entry behind each migration decision.
  Distinguish required breaking-change fixes from recommended deprecation work.
  Do not invent replacements when no supported migration exists.

## Update and migrate

1. Update `@primer/react` with the project's existing package manager in the
   owning workspace. Preserve dependency placement and version-range conventions,
   and update the lockfile with the same manager. For npm, an explicit-target
   command is `npm install @primer/react@<target-version>` (add the consuming
   workspace selector in a monorepo).
2. Re-read the installed target's `docs/AGENTS.md`, applicable migration guides,
   and component types/examples. Resolve any differences from the planning docs
   before editing usage.
3. Make the smallest changes needed for affected usages and requested
   deprecations. Preserve semantics, accessibility, state, callbacks, styling,
   and responsive behavior. An import change alone does not establish API
   compatibility.
4. Use a codemod only when its documented source/target versions and scope match.
   Inspect its diff and finish manual steps. Do not replace deprecated imports
   with `@primer/react/deprecated` and report the migration as complete; identify
   such changes as temporary compatibility measures.
5. Search again for affected APIs, including aliases and wrappers. Record any
   deferred usage and the reason. Ask before changing product behavior where a
   guide leaves multiple reasonable choices.

## Verify

- Confirm the resolved version in the lockfile and installed package.
- Run the consuming project's relevant type checks, tests, lint, and build using
  existing tooling. Add focused regression coverage for changed behavior.
- For UI migrations, exercise affected interactions, keyboard/focus behavior,
  responsive layouts, and themes using the project's existing browser setup.
  If the project has no browser tests, do not install browsers or write ad hoc
  harnesses; rely on type checks, the build, and the guide's verification list,
  and report what was not exercised.
- Review the manifest and lockfile diff for unrelated dependency changes.
- Report the old and new versions, applied migrations, required remaining work,
  and any checks that could not run. Do not claim a complete upgrade while
  required migration work is unresolved.
