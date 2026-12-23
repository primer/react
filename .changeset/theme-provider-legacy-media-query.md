---
'@primer/react': patch
---

ThemeProvider: Avoid throwing when `matchMedia` returns a list without `addEventListener` by falling back to `addListener`.
