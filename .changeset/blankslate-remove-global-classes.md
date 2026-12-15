---
'@primer/react': minor
---

Blankslate: Remove legacy global class names. Use the corresponding `data-component` selectors to target these elements.

- `.Blankslate-Visual` → `[data-component="Blankslate.Visual"]`
- `.Blankslate-Heading` → `[data-component="Blankslate.Heading"]`
- `.Blankslate-Description` → `[data-component="Blankslate.Description"]`
- `.Blankslate-Action` → `[data-component="Blankslate.PrimaryAction"]` or `[data-component="Blankslate.SecondaryAction"]`
