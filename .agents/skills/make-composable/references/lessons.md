# Table of contents

- [Scope and source](#scope-and-source), L:9
- [Migration lessons](#migration-lessons), L:17
- [Native behavior boundaries](#native-behavior-boundaries), L:32
- [Do not copy blindly](#do-not-copy-blindly), L:52
- [Pagination starting point](#pagination-starting-point), L:83

## Scope and source

SelectPanel is an **experimental migration precedent**, not evidence that these
APIs have shipped or that every component needs the same machinery.
The [integration snapshot](https://github.com/primer/react/tree/9bd04fa1b6909ac06ca053e84f380e270500b2a5/packages/react/src/SelectPanel)
contains the work; use its pinned files when they are absent from your checkout.
Local paths below are relative to the repository root.

## Migration lessons

| Lesson                                                | Evidence to inspect                                                                                                         | Transfer to another component                                                                                                                                                           |
| ----------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Preserve the convenient API while adding composition. | `packages/react/src/SelectPanel/SelectPanel.composition.md`, `SelectPanel.tsx`, `index.ts`                                  | Keep configured calls working; allow different content/order without a growing list of configuration switches.                                                                          |
| Keep state and application policy distinct.           | `packages/react/src/SelectPanel/useSelectPanel.ts`, `SelectPanelContext.ts`                                                 | One state owner; filtering and committed/draft rollback stay caller-owned. Expose a public hook only for a demonstrated need.                                                           |
| Adapt old rendering rather than fork behavior.        | `packages/react/src/SelectPanel/ConfiguredSelectPanelAdapter.tsx`, `SelectPanelParts.tsx`                                   | The adapter injects shared input/list/item renderers into FilteredActionList; typed identities distinguish numeric and string IDs. Preserve consumer contracts while reusing mechanics. |
| Share across real consumers.                          | `packages/react/src/internal/components/MappedActionListItem.tsx`, `packages/react/src/internal/hooks/useBodyScrollLock.ts` | The renderer serves configured collections; the per-document, reference-counted lock serves ordinary and native overlays. Closing a child must not undo the parent's lock.              |
| Register what actually mounted.                       | Title/Description in `packages/react/src/SelectPanel/SelectPanelParts.tsx`                                                  | Callback refs connect real parts to accessible naming and merge consumer refs. Test removal, explicit IDs, fallback names, and heading overrides.                                       |
| Extend independently.                                 | `packages/react/src/SelectPanel/SelectPanelActions.tsx`, `virtualization/README.md`                                         | Forms/actions and the bounded virtualization experiment build on the core; they are not prerequisites for basic composition.                                                            |

Use the [composition contract](https://github.com/primer/react/blob/9bd04fa1b6909ac06ca053e84f380e270500b2a5/packages/react/src/SelectPanel/SelectPanel.composition.md)
and adjacent composition/capabilities/compatibility tests as evidence, not a
template requiring every part or feature in the next component.

## Native behavior boundaries

The [native ownership matrix](https://github.com/primer/react/blob/9bd04fa1b6909ac06ca053e84f380e270500b2a5/packages/react/src/SelectPanel/platform/NativeHosting.md)
is the useful pattern: record browser, Primer, and consumer responsibilities.

| Opportunity               | What the browser supplies                                            | What still needs Primer policy/tests                                                                                                                               |
| ------------------------- | -------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Native modal dialog       | Top layer, background inertness, focus containment via `showModal()` | Accessible name, initial/return focus, controlled acceptance/rejection, backdrop dismissal, nested scroll ownership. No second Tab trap.                           |
| Anchored manual popover   | Top-layer display via `showPopover()`                                | Positioning, topmost Escape/outside dismissal, and focus policy. Keep it non-modal: Tab may leave, no modal scroll lock.                                           |
| Native form               | Constraint validation and submission                                 | `SelectPanelActions.tsx` checks `button.form` against its own form/root; React ancestry alone is insufficient with portals or nested roots.                        |
| Optional invoker commands | Native command default action where supported                        | `platform/useNativeSelectPanelInvokers.ts` isolates capability checks, cancellation and reconciliation. Non-button/unsupported cases retain JavaScript activation. |

Native command reconciliation in this experiment uses a task, not a microtask,
because consumer cancellation and the browser default action must settle first.
This is an event-ordering lesson, not permission to add timeouts everywhere.

`platform/configuredNativeCompatibility.ts` retains the compatibility host for
legacy Dialog nesting and unsupported focus/positioning options. Reuse existing
positioning; do not recreate it merely to force every case onto a native host.

## Do not copy blindly

- The `*Base` renderers in `SelectPanelParts.tsx` wrap **styled** Primer components;
  the name does not make them public, unstyled, component-agnostic primitives.
  Some still read panel context. Extract a narrower dependency-free responsibility
  before claiming reuse outside SelectPanel.
- `useSelectPanel` returns internal state/actions, not a complete public
  prop-getter API. Do not copy its shape as a universal requirement.
- The base-components skill describes hooks as directly available, but the
  style guide allows behavior inside components. Follow the style guide: neither
  a hook nor its public export is mandatory. Reconcile that wording separately
  with permission rather than expanding APIs to satisfy it.
- Preserve consumer-facing IDs. A wrapper must not overwrite an underlying
  Primer component's `data-component`; those identifiers are not cross-component
  CSS selectors. Keep presentation changes out of a behavior-only refactor.
- Guidance differs: the utilities skill's consumer-first getter examples and
  blanket spread-last advice differ from the current style guide and
  `packages/react/src/utils/mergeProps.ts` (component-first, then consumer unless prevented).
  Base UI's `render` merging and `preventBaseUIHandler()` are different again.
  For new work, use the current Primer contract and helper tests; for existing
  cancellation behavior, preserve and test it, and surface any required exception.
  Recommend reconciling the older skill separately with permission.
- The spectrum skill's statement that no component has been reshaped predates this
  experiment. Treat it as a warning against assuming a settled migration recipe,
  not a prohibition on additive composition. Do not treat this branch as policy.
- Generic accessibility matrix examples are not proof that parts supply required
  controls. SelectPanel's composition contract requires callers to render its
  visible close control. Reconcile ownership against the actual composition.
- SelectPanel's listbox keys, supplemental-action shortcut, and virtualization
  limits are pattern-specific. Do not import them into unrelated controls.

## Pagination starting point

Illustrative design questions, **not an existing or prescribed API**:

1. Preserve today's Pagination props, page numbering, labels, callbacks, and
   navigation semantics after inspecting its actual implementation and consumers.
2. Consider independently placed previous/next controls, page items, and ellipsis.
   Let consumers choose structure; do not require a fixed child tree.
3. Keep page-range calculation independent of rendering and routing. A table
   footer or search-results control can reuse it without mounting the Pagination
   root; prove that reuse before promoting it into a shared/public utility.
4. Prefer real links for navigation, buttons for in-place actions, and
   `aria-current="page"` for the current page. Preserve link modifiers/open-in-new-tab
   behavior. Do not add a listbox role, roving focus, or synthetic keyboard handling
   merely because SelectPanel needed them.
5. Test first/last page, empty/single-page results, changing totals, controlled
   updates, custom labels/links, and the unchanged configured call. Surface any
   boundary-policy decision instead of silently clamping or changing it.
