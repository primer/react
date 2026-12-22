---
'@primer/react': patch
---

useAnchoredPosition: Skip re-renders in ActionMenu, SelectPanel, Autocomplete and AnchoredOverlay when the overlay position is unchanged, and reposition when `side` or `align` changes or only the viewport height changes while open. Fix a pinned overlay being resized or erroring after it closes or is replaced, or leaving a gap above its anchor when a max height stops it from keeping its height.
