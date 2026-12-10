---
'@primer/react': minor
---

Dialog: Forward consumer `data-*`, `aria-*`, `id`, and other HTML attributes from `Dialog` to the rendered `role="dialog"` element, and forward `IconButton` props (minus the fixed `icon`, `aria-label`, and `onClick`) from `Dialog.CloseButton` to the rendered close button. Dialog-owned attributes still win: `role`, `aria-labelledby`, `aria-describedby`, `aria-modal`, positioning/size data attributes, and `data-component`. `Dialog.Buttons` renders a fragment with no wrapper element, so it documents that it cannot accept or forward props; put wrapper props on `Dialog.Footer` instead. Fixes #8952.
