---
'@primer/react': patch
---

ActionList.Item: Add the default-off `primer_react_action_list_item_compose_on_click` feature flag. When enabled, an item with both `onClick` and `onSelect` calls `onSelect` on click after `onClick`, unless `onClick` calls `event.preventDefault()`.
