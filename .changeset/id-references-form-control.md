---
'@primer/react': patch
---

FormControl, CheckboxGroup and RadioGroup: With `primer_react_consistent_id_references` on, a consumer `aria-describedby` merges with the caption and validation IDs, references follow a consumer `id` on `FormControl.Caption` and `FormControl.Validation`, and a consumer `aria-labelledby` replaces a group legend.
