---
name: make-composable
description: Use when adding ADR-026 parts to an existing Primer React component, making it composable, or splitting it into sub-components like Root, Title and Close while keeping its configured API working. Do not use for designing a new component, grading an API (use component-api-design), or bug fixes.
---

# Make a Primer component composable

The goal is to keep Primer's convenient API, add flexible parts, and share the behavior underneath.

Success is useful new compositions with less duplicated machinery, not more exports.

[ADR-026](../../../contributor-docs/adrs/adr-026-parts-based-composition.md) defines the parts contract and rollout requirements. [ADR-025](../../../contributor-docs/adrs/adr-025-prop-merging.md) defines prop merging, and [ADR-023](../../../contributor-docs/adrs/adr-023-stable-selectors-api.md) defines `data-component`. Follow them and the [style guide](../../../contributor-docs/style.md). This skill covers the migration steps.

## Preserve the existing contract

- Read the target's stories, types, implementation, tests, and consumers. Use the
  `storybook` skill for API discovery; do not infer requirements from JSX alone.
- Record what must survive: props/defaults, callbacks and cancellation, controlled
  state, refs, DOM forwarding, semantics, stable identifiers, focus, and styling.
- Sketch three uses before editing: the unchanged configured call, a composition
  with reordered/omitted/wrapped parts, and another component using a shared
  foundation. Extract only the flexibility these uses demonstrate.

### Worked example

For Pagination, keep its existing configured API:

```tsx
function PaginationExample({pageCount}: {pageCount: number}) {
  const [page, setPage] = React.useState(1)

  function handlePageChange(event: React.MouseEvent, nextPage: number) {
    event.preventDefault()
    setPage(nextPage)
  }

  return <Pagination currentPage={page} pageCount={pageCount} onPageChange={handlePageChange} />
}
```

The following parts are **hypothetical**, not current Primer exports or a settled
Pagination proposal. They illustrate omitting page items, adding content, and
wrapping controls without forking navigation behavior:

```tsx
<PaginationRoot currentPage={page} pageCount={pageCount} onPageChange={handlePageChange}>
  <nav aria-label="Results pages">
    <PaginationPrevious />
    <span>
      Page {page} of {pageCount}
    </span>
    <PaginationNext />
  </nav>
</PaginationRoot>
```

The configured version should compose the same foundations. A table footer could
also reuse page-range calculation without needing Pagination's context or markup.

## Choose reusable boundaries

- Give the root one state owner. Use `useControllableState` where applicable;
  descendants consume context rather than create independent copies of state.
- List state the configured root derives from its props or children, like Banner's `hasActions`. Have the matching part register it through context when it mounts. If it can't, document the root prop and flag the gap.
- Make parts independently placeable through ordinary children. Preserve order,
  wrappers, and conditional rendering. Do not bake optional sibling parts into
  one another. Use slots only for actual child identification/extraction.
- Assign accessibility responsibilities explicitly: parts own wiring/behavior,
  consumers supply meaningful content and any required structure. Document which
  parts can be omitted. Use the [accessibility contract](../modular-ds-accessibility-contract/SKILL.md#applying-this-to-other-aria-patterns)
  to build the responsibility matrix.
- Separate reusable mechanics from product policy. Extract by shared behavior
  (selection, navigation, dismissal), not just the original component's name.
  Leave fetching and commit/rollback policy to the caller.
- Prove reuse outside the original component. A generic helper must not require
  its feature-specific context, labels, or layout. Moving code into a `Base` file
  is not proof; a state-connected wrapper should compose the reusable foundation.
- Keep shared implementation details in `src/internal`, following local placement
  conventions. Keep component-specific logic colocated. Public reuse may justify
  an export; internal reuse does not. Do not invent a new package entry point.

## Does this need a base primitive?

Not every presentational part needs a base counterpart. Before adding one, ask:

- **Does it own behavior or accessibility wiring?** Interaction, ID registration,
  or a structural constraint may justify a base part; a layout wrapper alone does not.
- **Does the foundation already exist?** Reuse Primer primitives, hooks, and
  `@primer/behaviors`. Consolidate established accessibility patterns instead of
  implementing parallel versions for each component.
- **Can it stay visually neutral?** No opinionated spacing, colors, typography,
  or layout. Add Primer presentation above it. Use only necessary browser resets,
  following the [base reset convention](../modular-ds-base-components/SKILL.md#css-reset-convention).
- **Is a component the right shape?** A pure calculation may need only a function;
  stateful behavior may warrant a hook. Do not manufacture every API type.

A title registering an accessible-name relationship is not merely decorative;
plain consumer markup does not automatically register itself through context.
Judge the responsibility, not the element's tag.

When a hook and base component both exist, share one behavior implementation:
the component binds it to JSX. A hook is not mandatory, and a public hook requires
a demonstrated consumer need. Surface uncertain boundaries before expanding APIs.

## Use Base UI as inspiration, not an API template

Recommend an API informed by Base UI's composition principles, not a reproduction
of a Base UI component. Derive concrete parts, names, props, and behavior from
Primer conventions, the existing contract, and demonstrated consumer needs.

- Favor accessible parts, consumer-owned structure, explicit state, and
  customization at the actual DOM node. Keep Primer styling, naming, and existing
  APIs; composability does not require a Base UI dependency or matching its API.
- Give every rendered part `as` and `render` through the shared `RenderPart` helper, per the [ADR-026 composition contract](../../../contributor-docs/adrs/adr-026-parts-based-composition.md#appendix-composition-contract). Only roots that provide state and context skip them.
- Wrap every part in `forwardRef`, including text parts like Title and Description, and type each ref by its default element.
- Merge props in [ADR-025](../../../contributor-docs/adrs/adr-025-prop-merging.md) order, with Primer's handler first.
- Connect parts through context. Don't find parts with `Children`, `cloneElement` or slots.
- When `render` replaces the default element, keep `type="button"`, `disabled` handling, the tooltip and the accessible label.
- Add type tests for `as`, both `render` forms and refs.
- Preserve existing exports; follow local conventions for additions, prefer
  flat exports in new areas, and keep context private.

## Prefer browser behavior over custom machinery

For each custom mechanism, ask: **what could we delete, who would own it instead,
and which compatibility test proves the replacement?**

- Prefer native links/buttons, form submission and validation, and native
  dialog/popover capabilities when they meet the required semantics and browser
  support. Do not rebuild browser behavior just to expose it as a part.
- Native does not mean policy-free. Assign one owner per responsibility:
  `showModal()` handles modality; a non-modal popover does not. Naming, controlled
  state, dismissal, scroll locking, and positioning still need explicit ownership.
- Test browser-initiated transitions when controlled state accepts **and rejects**
  them. Keep optional invokers and anchored-dismissal policy out of core state.
  Use capability checks and narrow fallbacks rather than two competing owners.
- Use actual DOM relationships where relevant: `button.form`, `ownerDocument`,
  and callback-ref registration for mounted title/description IDs. Account for
  portals, nesting, conditional parts, and SSR; avoid global DOM probing.

## Migrate and verify

- Build a minimal useful composition first, then adapt the configured API onto
  shared parts. Preserve old behavior; use a default-off adoption flag when
  compatibility risk warrants it, with explicit parity tests and a rollback path.
- Separate core composition, optional capabilities, and platform enhancements.
  Do not couple the migration to native hosting, invokers, or virtualization.
- Test configured parity, controlled/uncontrolled state, cancellation, refs/props,
  mounted/unmounted parts, keyboard/focus behavior, and relevant native fallbacks.
  Derive accessibility requirements from the target pattern, not SelectPanel's.
  Test names, relationships, required controls, and custom structures explicitly.
- Keep exported props types extendable. Put the `as` and `render` union in a separate polymorphic type.
- Keep the configured DOM, grid placement, class names and `data-component` values. Compare a prerelease build against the released version in a consumer app.
- Add stories showing the three compositions. Verify actual interactions and
  visuals, not only rendered markup. Update docs, exports/types, and changesets
  according to the final published scope.
- Hand off a short summary: preserved contract, new parts, demonstrated reuse,
  custom machinery removed, remaining fallbacks, and checks performed.

## References

Use the decision at hand to select the relevant modular-ds skill. Invoke it when
applicable; use the section links for targeted reference. Do not load every
modular-ds skill by default.

For the migration lessons reference, read its table of contents first, then only the
relevant sections. Retain the style guide's precedence and the
[known guidance caveats](./references/lessons.md#do-not-copy-blindly).
Report new conflicts and propose a resolution; do not silently change an existing
API or edit other guidance as part of this migration.

| Reference                                                                                                                | When to use                                                                                                |
| ------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------- |
| [Spectrum: choosing API types](../modular-ds-spectrum-model/SKILL.md#deciding-which-api-types-a-component-needs)         | Deciding which API types the migration actually needs.                                                     |
| [Presentational: composition rules](../modular-ds-presentational-components/SKILL.md#composition-rules)                  | Designing children, wrappers, and independently placeable parts.                                           |
| [Base: deciding which parts](../modular-ds-base-components/SKILL.md#deciding-which-parts-need-a-base-equivalent)         | Deciding whether a part earns an unstyled base equivalent.                                                 |
| [Utilities: controlled component contract](../modular-ds-utilities/SKILL.md#controlled-component-contract)               | Reconciling native behavior with React-controlled state.                                                   |
| [Config: adoption surfaces](../modular-ds-config-components/SKILL.md#adoption-surfaces)                                  | Adapting the existing configured API onto shared parts.                                                    |
| [Accessibility: applying the matrix](../modular-ds-accessibility-contract/SKILL.md#applying-this-to-other-aria-patterns) | Assigning accessibility responsibilities for the target pattern.                                           |
| [Migration lessons](./references/lessons.md)                                                                             | Concrete migration evidence, native boundaries, known guidance conflicts, and a Pagination starting point. |
