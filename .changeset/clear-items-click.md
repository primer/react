---
'@primer/react': minor
---

ActionList.Item: Call both `onClick` and `onSelect` on click, and add `closeOnSelect` to keep an enclosing ActionMenu open. `onClick` runs first and can call `event.preventDefault()` to skip selection. Disabled, inactive and loading items no longer call `onClick`.
