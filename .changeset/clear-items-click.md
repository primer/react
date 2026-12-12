---
'@primer/react': minor
---

ActionList.Item, NavList.Item, SegmentedControl, TreeView.Item and UnderlineNav.Item: Call a consumer `onClick` before the component's own selection, and skip selection when `onClick` calls `event.preventDefault()`. An ActionMenu item with `onClick` now closes the menu unless it sets the new `closeOnSelect={false}`, and disabled, inactive and loading ActionList items no longer call `onClick`. UnderlineNav.Item calls `onSelect` once per Enter or Space press, and a consumer `onKeyDown` no longer replaces it.
