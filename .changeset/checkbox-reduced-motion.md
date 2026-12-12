---
'@primer/react': patch
---

Checkbox: honour `prefers-reduced-motion` for the checkmark animation. The wipe in/out and the visibility hide delay now only apply under `@media (prefers-reduced-motion: no-preference)`; under reduced motion the mark appears and disappears instantly.
