---
'@primer/react': patch
---

ActionList.Item: Call `onSelect` on click when the item also has an `onClick` handler. `onClick` runs first and can call `event.preventDefault()` to skip selection.
