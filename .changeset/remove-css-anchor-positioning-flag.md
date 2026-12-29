---
'@primer/react': minor
---

AnchoredOverlay: Remove the `primer_react_css_anchor_positioning` feature flag. CSS anchor positioning is now enabled by default when the browser supports it natively (and no `portalContainerName` is provided), so consumers no longer need to opt in via the feature flag.

Explicit `align`, `anchorOffset`, `alignmentOffset`, or `onPositionChange` props, and `inside-*` sides, retain JavaScript positioning to preserve existing placement and callback behavior. These overlays do not use the Popover API, even with `renderAs="popover"`. Consumers can also opt out of native positioning with `cssAnchorPositioningSettings={{disable: true}}`.
