---
'@primer/react': patch
---

FilteredActionList: Use a stable ref for virtualized rows so they are not re-measured on every render, avoiding "Maximum update depth exceeded" errors
