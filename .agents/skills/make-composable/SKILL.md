---
name: make-composable
description: >-
  Use when adding ADR-026 parts to an existing Primer React component or splitting it
  into composable parts like Root, Title, and Close while keeping its configured API
  working. Do not use for designing a new component, grading an API (use
  component-api-design), ordinary component usage, showcase work, or isolated bug fixes.
---

# Make a Primer component composable

Keep Primer's configured API working while adding flexible parts that share its
behavior. Follow the [style guide](../../../contributor-docs/style.md) and these
ADRs:

- [ADR-026: Parts-based composition](https://github.com/primer/react/blob/main/contributor-docs/adrs/adr-026-parts-based-composition.md#appendix-composition-contract)
  defines the parts contract and rollout requirements.
- [ADR-025: Prop merging](../../../contributor-docs/adrs/adr-025-prop-merging.md)
  defines merge order and cancellation.
- [ADR-023: Stable selectors](../../../contributor-docs/adrs/adr-023-stable-selectors-api.md)
  defines `data-component`.

## Migration checklist

Copy and check off these steps while working:

1. [ ] Inspect the target's stories, types, implementation, tests, and consumers.
   Use the `storybook` skill for API discovery; do not infer requirements from JSX alone.
2. [ ] Record the configured contract: props/defaults, callbacks and cancellation,
   controlled state, refs, DOM forwarding, semantics, focus, and styling. Include
   the configured DOM, grid placement, class names, and `data-component` values.
3. [ ] Sketch three uses: the unchanged configured call, a composition with
   reordered/omitted/wrapped parts, and another consumer of shared behavior.
   Choose the smallest reusable boundaries that support those uses.
4. [ ] Assign state, accessibility, and product-policy ownership. List state the
   configured root derives from props or children (for example, Banner's `hasActions`).
   Have the matching part register it through context when mounted. If it cannot,
   document the root prop and flag the gap.
5. [ ] Build a minimal composition using the guardrails below, then adapt the
   configured API onto it. Use a default-off adoption flag when compatibility
   risk warrants it, with parity tests and a rollback path.
6. [ ] Add stories for the three uses. Verify configured parity, controlled and
   uncontrolled updates, cancellation, mounted and omitted parts, interaction,
   focus, accessibility, and visuals. Add type tests for `as`, both `render`
   forms, and refs. Compare a prerelease build with the released version in a
   consumer app.
7. [ ] Update docs, exports/types, and changesets for the final published scope.
   Summarize the preserved contract, new parts, demonstrated reuse, removed
   machinery, fallbacks, and checks performed.

## Design guardrails

- Give state one owner. Use `useControllableState` where applicable; descendants
  consume shared state rather than creating independent copies.
- Let consumers place parts with ordinary children, preserving order, wrappers,
  and conditional rendering. Connect parts through context, not `Children`,
  `cloneElement`, or slots. Preserve existing slots on the configured API.
- Give each rendered part `as` and `render` through the shared `RenderPart`
  helper. Wrap rendered parts in `forwardRef`, including Title and Description,
  and type refs by the default element. Roots that only provide state and context
  don't take `as`, `render`, or a DOM ref. Keep exported props extendable by
  putting the `as`/`render` union in a separate polymorphic type.
- Merge props in ADR-025 order, with Primer's handler first. When `render`
  replaces the default element, preserve applicable `type="button"`, disabled
  handling, tooltip behavior, and accessible labels.
- Assign accessibility responsibilities explicitly. Parts own wiring and
  behavior; consumers provide meaningful content and required structure. Document
  which parts can be omitted, and use the
  [accessibility contract](../modular-ds-accessibility-contract/SKILL.md#applying-this-to-other-aria-patterns)
  for the target pattern.
- Separate reusable mechanics from product policy. Extract by shared behavior,
  not just the original component's name; leave fetching and commit/rollback
  policy to the caller.
- Keep shared implementation details in `src/internal` following local
  conventions. Keep component-specific logic colocated. Public reuse needs a
  demonstrated consumer; do not invent a package entry point.
- Do not copy Base UI's API or add every API type. Derive parts, names, props,
  and behavior from Primer conventions, the existing contract, and demonstrated
  consumer needs. See the migration lessons reference for boundary and browser
  behavior examples.

## References

Select only the guidance relevant to the decision at hand; do not load every
modular-ds skill by default. For the migration lessons reference, read its table
of contents first and then only the relevant sections. Follow the ADRs and
style guide over historical examples; report conflicts rather than silently
changing an existing API or other guidance.

| Reference                                                                                                                | When to use                                                                                                |
| ------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------- |
| [Spectrum: choosing API types](../modular-ds-spectrum-model/SKILL.md#deciding-which-api-types-a-component-needs)         | Deciding which API types the migration actually needs.                                                     |
| [Presentational: composition rules](../modular-ds-presentational-components/SKILL.md#composition-rules)                  | Designing children, wrappers, and independently placeable parts.                                           |
| [Base: deciding which parts](../modular-ds-base-components/SKILL.md#deciding-which-parts-need-a-base-equivalent)         | Deciding whether a part earns an unstyled base equivalent.                                                 |
| [Utilities: controlled component contract](../modular-ds-utilities/SKILL.md#controlled-component-contract)               | Reconciling native behavior with React-controlled state.                                                    |
| [Config: adoption surfaces](../modular-ds-config-components/SKILL.md#adoption-surfaces)                                  | Adapting the existing configured API onto shared parts.                                                    |
| [Accessibility: applying the matrix](../modular-ds-accessibility-contract/SKILL.md#applying-this-to-other-aria-patterns) | Assigning accessibility responsibilities for the target pattern.                                           |
| [Migration lessons](./references/lessons.md)                                                                             | SelectPanel evidence, boundary and native-behavior guidance, caveats, and the Pagination example.          |
