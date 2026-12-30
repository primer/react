---
'@primer/react': patch
---

FormControl: Merge consumer `aria-describedby` ids with the caption and validation ids instead of dropping one set. This applies to checkbox/radio and horizontal layouts, vertical layouts, and custom inputs using `useFormControlForwardedProps`.
