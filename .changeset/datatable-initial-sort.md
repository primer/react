---
'@primer/react': patch
---

DataTable: Sort rows on the first render when `initialSortColumn` or `initialSortDirection` is set. Columns with a custom `sortBy` and no `field` now sort too, and rows with a missing nested value sort last.
