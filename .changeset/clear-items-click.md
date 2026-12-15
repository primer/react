---
'@primer/react': minor
---

Add the default-off `primer_react_consumer_first_select_handlers` feature flag. With it on, ActionList.Item, NavList.Item, SegmentedControl, TreeView.Item and UnderlineNav.Item call a consumer `onClick` before their own selection and skip selection when `onClick` calls `event.preventDefault()`. Also add `closeOnSelect` to `ActionList.Item` to keep an enclosing ActionMenu open.
