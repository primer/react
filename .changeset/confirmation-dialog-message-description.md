---
'@primer/react': patch
---

fix(ConfirmationDialog): use the message as the dialog's accessible description. Dialog now accepts an `aria-describedby` prop, falling back to the subtitle when it is not provided.



