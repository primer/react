---
'@primer/react': patch
---

Restore the `process.env.NODE_ENV` check around development-only code in the published build, so production bundles strip development warnings and checks again.
