---
'@primer/react': patch
---

Fix `AnchoredOverlay` announcing a menu for every overlay: the anchor's `aria-haspopup` now matches the overlay role (for example `dialog` for `LabelGroup`), falling back to `true` when no role is set.
