# Consumer-owned SelectPanel virtualization

`SelectPanel.List` accepts an opt-in `virtualization` contract. Primer owns
keyboard navigation, activation, selection, and accessible focus. The consumer
owns filtering, row rendering, measurement, and scrolling. Lists without this
option keep their existing behavior.

```tsx
import {SelectPanel, type SelectPanelVirtualization} from '@primer/react'

const virtualization: SelectPanelVirtualization = {
  items: filteredRefs, // Complete display order: {value: string | number, disabled?: boolean}[]
  onRequestVisible: ({value}) => {
    virtualizer.scrollToIndex(filteredRefs.findIndex(item => Object.is(item.value, value)))
  },
  getPageValue: ({value, direction}) => {
    // Resolve a viewport-sized move using the virtualizer's measured/estimated geometry.
    return findValueOneViewportAway(value, direction)
  },
}

<SelectPanel.List key={activeTab} virtualization={virtualization} aria-label="Refs">
  {({activeValue, pendingValue}) => (
    <VirtualRows
      items={filteredRefs}
      activeValue={activeValue}
      pendingValue={pendingValue}
    />
  )}
</SelectPanel.List>
```

`VirtualRows` and `findValueOneViewportAway` above are consumer code, not Primer
exports. For a complete implementation, see
[RefSelectorExample.tsx](./RefSelectorExample.tsx). It uses only public Primer
entrypoints, with one search above Branches/Tags tabs, a single mounted list,
1,000 refs per tab, wrapping names, a default-branch badge, and TanStack Virtual.
Its relative entrypoint imports correspond to `@primer/react` and
`@primer/react/experimental` in an application.

## Contract

- Supply the **entire filtered collection**, including disabled options, in display
  order. Values must be stable and unique using `SelectPanel.Item`'s `Object.is`
  identity: numeric `1` and string `"1"` are different options. Use the same values
  for rendered `SelectPanel.Item`s. Represent unavailable options in the data's
  `disabled` field as well as any row-specific loading/inactive presentation.
- Render `SelectPanel.Item` for each mounted option and forward its ref if wrapping
  it. Primer registers the actual element; a scroll request is never mount
  confirmation. Primer supplies `aria-posinset` and `aria-setsize` from the full
  filtered set, and applies the data's disabled state.
- The typed child function exposes `activeValue` and `pendingValue`. Both can be
  `undefined`. Add both to the virtualizer's range, deduplicate, and render in
  collection order. Do not mount the entire collection as a focus workaround.
  Keep the active row mounted until the pending row mounts, including during
  manual scrolling.
- `onRequestVisible({value})` should scroll the corresponding index into view.
  Measurements may refine the scroll offset afterward. No Promise, fixed row
  height, particular virtualizer, or consumer keyboard handler is required.
- `getPageValue({value, direction})` returns a value in the current filtered set,
  using measured or estimated offsets and viewport size. `direction` is
  `'previous'` or `'next'`. Primer skips disabled destinations in that direction,
  clamping to the first/last enabled option at the boundary.
- Use a new keyed List instance for a different collection, such as a tab.
  Filtering the same collection does not require remounting. Only one List and
  one SearchInput may be mounted under a Root.
- The virtualized collection navigates while the Root is open. Dismissal,
  unmounting, explicit blur, another focused control, or an invalid destination
  cancels pending activation. Only the latest valid request may complete.
  A removed or disabled active option is repaired while focus belongs to the collection,
  without clearing selection. Consumers still own removal of obsolete
  selections when their product requires it.

## Keyboard and focus

Arrow keys wrap through the full data, skipping disabled items. Home/End reach
the first/last enabled option; PageUp/PageDown use the consumer's geometry.
Navigation never selects. Enter activates once through the existing Item path,
including single/multiple selection and `closeOnSelect`. Enter pressed before
mount queues activation for that destination, not the previously focused row.
Another navigation or cancellation supersedes it.

- **Active descendant:** DOM focus stays in SearchInput; `aria-activedescendant`
  only references a mounted, enabled Item in the current List.
- **Roving:** focus stays on the current mounted row until the destination mounts.
  The active row remains a tab stop alongside search. Search can enter the full
  collection, including an offscreen destination.

Virtualization intentionally opts unmodified Home/End in SearchInput into list
navigation. Modified navigation keys, composition, and ordinary typing retain
input editing behavior. Non-virtualized SearchInput still reserves Home/End for
text editing. Space selects only when DOM focus is on an option, not in search.

## Accessibility responsibilities

Reference: [APG listbox pattern](https://www.w3.org/WAI/ARIA/apg/patterns/listbox/).

| Requirement                                              | Primer                                             | Consumer                                                                        |
| -------------------------------------------------------- | -------------------------------------------------- | ------------------------------------------------------------------------------- |
| Dialog name, dismissal, initial/return focus             | Existing SelectPanel parts                         | Provide Title/CloseButton and meaningful labels                                 |
| Full-set navigation and disabled skipping                | List's virtual navigation                          | Supply ordered data and page destination geometry                               |
| Option semantics, selection and full-set positional ARIA | List and Item                                      | Render Item with the matching stable value                                      |
| Focus handoff and valid active descendant                | Collection-scoped registration and pending request | Keep active and pending rows mounted                                            |
| Scrolling, height, resize, overlap and wrapping          | No layout/virtualizer assumptions                  | Measure rows, invalidate measurements on width changes, reveal requested values |
| Filtering and empty states                               | SearchInput emits filter changes                   | Filter data and render appropriate messages                                     |
| Row content and labels                                   | Existing Item composition                          | Avoid nested interactive controls; provide meaningful names                     |

This contract covers flat collections. Group semantics, range selection,
selection-follows-focus, and printable-key typeahead are not added. The example
does not provide Git fetching, ref creation, result-count policy, or production
RefSelector parity.

## Existing experiment and validation

The original [VirtualizedSelectPanelCollection](./VirtualizedSelectPanelCollection.tsx)
and its 10,000-item story remain internal, fixed-32px, roving-only demo code. They
are **not exported**. Their existing tests remain as regression coverage.

The new public-contract browser tests cover delayed mount and queued activation,
both focus strategies, list replacement with shared values, cancellation,
typed identity, filtering, variable-height visibility, resize without overlap,
bounded mounting, and close-on-select. Run these with the existing focus and
selection regressions:

```sh
VITEST_FAIL_ON_CONSOLE=true npm test -- SelectPanel.virtualization.test.tsx SelectPanel.focus.test.tsx SelectPanel.capabilities.test.tsx VirtualizedSelectPanelCollection.test.tsx
```

Chromium browser tests are not assistive-technology validation. VoiceOver/Safari,
NVDA/Firefox/Chrome, and other supported browser/AT combinations still need manual
review, particularly deferred announcements and variable-height scrolling.
