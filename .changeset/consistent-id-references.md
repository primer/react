---
'@primer/react': minor
---

FeatureFlags: Add the `primer_react_consistent_id_references` feature flag. With it on, components merge consumer `aria-describedby` IDs with their own, let a consumer `aria-label` or `aria-labelledby` replace their labelling, follow consumer IDs on referenced parts, and `Dialog` and `Dialog.CloseButton` forward HTML attributes. Components also stop referencing elements that don't render.
