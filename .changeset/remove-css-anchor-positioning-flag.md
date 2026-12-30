---
'@primer/react': minor
---

AnchoredOverlay: Remove the `primer_react_css_anchor_positioning` feature flag. CSS anchor positioning is now enabled by default when the browser supports it natively (and no `portalContainerName` is provided), so consumers no longer need to opt in via the feature flag.

Explicit `align`, `anchorOffset`, `alignmentOffset`, or `onPositionChange` props, and `inside-*` sides, retain JavaScript positioning to preserve existing placement and callback behavior. These overlays do not use the Popover API, even with `renderAs="popover"`. Consumers can also opt out of native positioning with `cssAnchorPositioningSettings={{disable: true}}`.

Portal anchors no longer cancel click events when native positioning is active, so opening a picker from a menu item still closes the parent menu. Native popover anchors continue to prevent the browser's default toggle.

Focus management waits until the overlay is ready, preserving initial focus and focus trapping in both positioning modes. `ActionMenu.Overlay` now accepts `cssAnchorPositioningSettings` to control CSS fallbacks or disable native positioning for one menu.

Pinned JavaScript-positioned overlays retain their height when content shrinks, including under React canary runtimes that defer state updater execution.
