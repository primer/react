# Update Timeline for ordered list semantics

[`38.47.0`](https://github.com/primer/react/blob/6cbc32d298006afb8bd3170433f02a04e98bbcc8/packages/react/CHANGELOG.md#38470)
removes the `primer_react_timeline_list_semantics` flag. `Timeline` always renders
an `<ol role="list">`, `Timeline.Item` an `<li>`, and `Timeline.Break` a
decorative `<li role="presentation">`. Imports do not change.

Before (`<38.47.0`, without the opt-in flag):

```jsx
<Timeline>
  <div>
    <Timeline.Item>
      <Timeline.Body>Opened the issue</Timeline.Body>
    </Timeline.Item>
  </div>
</Timeline>
```

After (`38.47.0+`):

```jsx
<Timeline>
  <Timeline.Item>
    <Timeline.Body>Opened the issue</Timeline.Body>
  </Timeline.Item>
</Timeline>
```

- Change root refs to `HTMLOListElement` and item and break refs to
  `HTMLLIElement`. Update selectors and tests that assume `div` elements.
- Remove DOM wrappers around items or replace them with fragments. Move
  headings, loading indicators, and empty states outside the list unless they
  belong in a direct `li`. Keep controls such as Load more in a regular `li`
  if they belong in the list. Keep `Timeline.Break` empty and decorative.
- Remove the retired flag after upgrading, preserving any other `FeatureFlags`
  settings. If you had already opted in, the markup stays the same.

## Verification

- Run the consuming project's type check and affected tests.
- Check that events are direct list items and that assistive technology exposes
  list navigation without counting decorative breaks as events.
- Check loading, empty, and pagination states for valid markup and keyboard
  access.
