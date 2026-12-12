---
'@primer/react': patch
---

Components now merge consumer `aria-describedby` IDs with their own, let a consumer `aria-label` or `aria-labelledby` replace their labelling, follow consumer IDs on referenced parts, and only reference elements that render. Affects FormControl, Dialog, Button, TextInput, Textarea, TextInputWithTokens, ToggleSwitch, Tooltip, CheckboxGroup, RadioGroup, SelectPanel, Autocomplete, ActionList, AnchoredOverlay, TreeView, FilteredActionList, UnderlinePanels, Card and Banner.
