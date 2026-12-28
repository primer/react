# Replace experimental SelectPanel with stable SelectPanel

[`37.19.0`](https://github.com/primer/react/blob/6cbc32d298006afb8bd3170433f02a04e98bbcc8/packages/react/CHANGELOG.md#37190)
marks `SelectPanel` from `@primer/react/experimental` as deprecated. Replace it
with `SelectPanel` from `@primer/react`. This needs more than an import change:
the stable configured API receives items and selection through props instead of
the experimental component's children. See the
[full migration guide](https://primer.style/product/getting-started/react/migration-guides/primer-experimental-selectpanel/).

The replacement guidance below targets `38.49.0`. Earlier stable versions may
not support `variant="modal"`, `secondaryAction`, or newer parts. Check the
target release's types and examples before using those options.

Before (experimental API, before `37.19.0`):

```jsx
import {ActionList} from '@primer/react'
import {SelectPanel} from '@primer/react/experimental'
;<SelectPanel title="Choose a label" selectionVariant="instant">
  <SelectPanel.Button>Choose a label</SelectPanel.Button>
  <ActionList>
    <ActionList.Item selected={selected?.id === 'bug'} onSelect={selectBug}>
      bug
    </ActionList.Item>
  </ActionList>
</SelectPanel>
```

After (stable configured API, `38.49.0`):

```jsx
import {SelectPanel} from '@primer/react'
;<SelectPanel
  title="Choose a label"
  placeholder="Choose a label"
  open={open}
  onOpenChange={setOpen}
  items={filteredItems}
  selected={selected}
  onSelectedChange={setSelected}
  filterValue={query}
  onFilterChange={setQuery}
/>
```

These snippets show the API shape. Keep state in the consuming component:
`open` is a boolean, `query` is a string, `filteredItems` contains item objects
such as `{id: 'bug', text: 'bug'}`, and `selected` is one such object or
`undefined`. Derive `filteredItems` from the query and preserve the existing
selection and persistence logic.

## Migration

- Replace item children with `items`, using `text`, `leadingVisual`, and other
  supported item fields. Keep domain data in an item's `item` field if needed.
- Replace `selectionVariant` with the shape of `selected`: an object or
  `undefined` for single selection, an array for multiple selection. With
  stable single selection, anchored panels commit immediately. For
  `variant="modal"`, choosing an item stages the selection, Save commits it,
  and Cancel discards it.
- Control opening with `open` and `onOpenChange`. Do not simply rename
  `onSubmit`: `onOpenChange` runs for opening and several closing gestures.
  Preserve when changes are saved or discarded, and handle cancellation.
- Replace `SelectPanel.SearchInput` with filter props such as `filterValue`,
  `onFilterChange`, `inputLabel`, and `placeholderText`.
- Move loading, empty/error states, and inline notices to `loading`, `message`,
  and `notice`. Move footer actions to `secondaryAction` and `onCancel`.
- For `variant="modal"`, provide `onCancel`. Review narrow-screen save/cancel
  behavior too. Patterns without a search input need a separate design decision;
  they are not an import-only migration.

## Verification

- Run the consuming project's type check and affected tests.
- Exercise filtering, single/multiple selection, and loading/error/empty states.
- Verify persistence and cancellation for selection, Escape, outside click, and
  modal or narrow-screen controls.
- Check keyboard navigation, focus restoration, and accessible input labeling.
