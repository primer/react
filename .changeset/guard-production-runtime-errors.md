---
'@primer/react': patch
---

Fix runtime crashes in FeatureFlags, menu focus hooks, Tooltip, Dialog, useAnchoredPosition, useFocusTrap during server rendering, and ThemeProvider in older browsers. Menus opened by click no longer throw when the anchor is missing; they warn in development instead.
