---
'@primer/react': minor
---

Dialog: `Dialog` and `Dialog.CloseButton` accept HTML attributes. With `primer_react_consistent_id_references` on, they forward them, consumer `aria-label`, `aria-labelledby` and `aria-describedby` apply, and a composed `Dialog.Title` and `Dialog.Subtitle` label and describe the dialog. Dialog only sets `aria-describedby` when a description can render.
