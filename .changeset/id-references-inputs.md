---
'@primer/react': patch
---

TextInput, ToggleSwitch and Button: With `primer_react_consistent_id_references` on, consumer `aria-describedby` IDs come before the component's own, and a loading Button keeps a consumer `aria-label` or `aria-labelledby` as its name. ToggleSwitch no longer uses a hard-coded ID, and TextInputWithTokens no longer repeats description IDs.
