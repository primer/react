---
name: migration-docs
description: 'Use when a public Primer React package change requires or recommends updating consumer code, such as a deprecation with a replacement, a removal, or a change to an import, prop, type, or behavior. Do not use for internal-only changes, additions with no migration, or upgrades in consuming repositories.'
---

# Write migration docs

Write a guide in the same PR as the public change so consumers can find it in
the release that introduces the migration. A guide complements the changeset
and deprecation notice; it does not replace either.

## Decide what consumers need to change

1. Compare the old and new public contracts. Check the package entrypoints,
   exported types, and relevant examples or tests. Identify the affected
   imports and usage patterns, including props or behavior that change without
   an import change.
2. Separate required changes from recommended migrations. For a deprecation,
   say whether the old API still works. Verify that the recommended replacement
   is available in the target release. If no supported replacement exists,
   document the limitation and any supported interim option; do not invent one.
3. Check for an existing guide. Update it if it covers the same migration. If a
   later release introduces another migration step, index it separately so
   consumers can find it when upgrading from a version that already included
   the original change.

## Write and index the guide

For `@primer/react`, use `packages/react/docs/migration/`:

- Write the guide under `guides/`. Use `guides/flash.md` as an example of a
  deprecation with a replacement.
- State what changed, who is affected, and when they need to act. Show minimal
  before and after examples with real imports from the affected entrypoints.
  Explain mappings, cases that are not drop-in replacements, and how to
  preserve relevant behavior, styling, and accessibility.
- Add a **Verification** section with checks the consumer can run to confirm
  the migration. Label compatibility workarounds as temporary rather than
  presenting them as completed migrations.
- Add or update the row in `README.md` in the same directory. Include the
  version that introduces the change, the affected entrypoint and exports,
  and a relative link to the guide. Use `**Unreleased**` if the version is
  not known; do not guess the next version. `npm run version-packages`
  replaces each `**Unreleased**` marker in `docs/migration` with the released
  `@primer/react` version.

For another public package, check its documentation and publishing conventions.
Do not add its guide to the `@primer/react` index or assume that package ships
the same docs layout.

## Verify the guide

- Check the examples against the old and new public APIs. Check relative
  links from the shipped file locations, not just from the repository root.
- Confirm the guide and index are covered by the package's published files.
  If packaging changes, verify the paths in the package archive using the
  existing pack workflow.
