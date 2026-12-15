---
applyTo: 'packages/react/src/**/*'
---

# ADR-backed component authoring and review

Apply these rules while authoring and reviewing behavior or contracts introduced
or expanded by the change. During authoring, satisfy each applicable rule before
requesting review. During review, report concrete impact, cite the rule ID, and
do not report pre-existing migration debt.

## `component-review.children-as-api`

- **Check:** Content uses React children when consumers own the rendered
  elements or need free-form composition.
- **Prefer:** Use data props when the component must own, transform, order, or
  constrain the rendered elements. Do not support equivalent children and data
  APIs without a concrete need.
- **Authority:** `contributor-docs/adrs/adr-004-children-as-api.md`

## `component-review.file-structure`

- **Check:** New components use a PascalCase directory and colocate
  applicable implementation, styles, tests, stories, docs metadata, and exports
  according to repository conventions.
- **Prefer:** Name subcomponent files with the parent component prefix for
  discoverability.
- **Authority:** `contributor-docs/adrs/adr-013-file-structure.md`

## `component-review.internal-modules`

- **Check:** New shared modules that are not public API are not exported from
  public entrypoints (`src/index.ts`, `experimental`, `deprecated`, `next`, or
  `test-helpers`). Do not add them to `src/internal`; that folder was removed.
- **Prefer:** Keep implementation details internal until a supported public API
  is intentionally designed. Colocate them with their component, or place
  shared hooks in `src/hooks` and shared utilities in `src/utils`.
- **Authority:** the `"exports"` field in `packages/react/package.json`

## `component-review.stable-identifiers` (advisory)

- **Check:** Newly added component roots, public subcomponents, and meaningful
  structural parts follow the established `data-component` naming contract.
- **Prefer:** Use PascalCase component API names, keep state in separate data
  attributes, and test stable identifier values.
- **Authority:** `contributor-docs/adrs/adr-023-stable-selectors-api.md`
