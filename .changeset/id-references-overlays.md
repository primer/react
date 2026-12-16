---
'@primer/react': patch
---

Autocomplete, AnchoredOverlay, FilteredActionList and SelectPanel: Autocomplete's `aria-controls` points at the popup that renders, and the FilteredActionList select-all checkbox no longer uses a hard-coded ID. With `primer_react_consistent_id_references` on, AnchoredOverlay follows a consumer overlay `id`, and FilteredActionList and SelectPanel merge consumer descriptions and let consumer labelling replace their own.
