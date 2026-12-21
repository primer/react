---
"@primer/react": patch
---

Fix missing focus outline in Safari for `ActionList.Item` (and components built on it, such as `ActionMenu`) when focus is moved programmatically without passing through a text input, e.g. when a menu opens and focus lands on the first item. Safari does not always apply native `:focus-visible` in that case, so we now also honor the `focus-visible` polyfill's class as a fallback.
  