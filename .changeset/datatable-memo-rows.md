---
'@primer/react': patch
---

DataTable: Improve rendering performance when selecting rows. Only the rows whose selection changed render again when `data` and `columns` are stable.
