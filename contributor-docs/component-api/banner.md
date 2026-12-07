# Banner composition

Configured Banner remains supported. `leadingVisual={null}` or `false` omits visuals for every variant; custom configured visuals remain limited to `info` and `upsell`. See [DefaultWithParts](../../packages/react/src/Banner/Banner.stories.tsx) for composition and [feature stories](../../packages/react/src/Banner/Banner.features.stories.tsx) for customization.

Parts work through wrappers and retain authored order. Root never inserts optional parts. Container provides the configured Content/Actions layout; direct Root children place Actions on a separate row. Actions renders children once, or preserves configured responsive ordering with `primaryAction`/`secondaryAction`. `actionGroupClassName` styles both configured responsive groups.

Set Root's `hasActions` when including actions to retain configured spacing and layout. `hideTitle` visually hides Title while retaining its accessible name. Both default to `false`.

`BannerProps` remains an interface-extensible section type supporting `Partial` updates. Use `BannerPolymorphicProps<As>` for `as`/`render` wrappers.

## Rendered elements and accessibility

| Part            | Default element       | Supplied semantics and attributes                                                                                                             |
| --------------- | --------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| Root            | `section`             | Region named by Title's generated ID; `tabIndex=-1`. Accepts `aria-label` or `aria-labelledby` overrides.                                     |
| Visual          | `div`                 | Decorative `aria-hidden=true` wrapper, variant icon by default. Omit it for no visual or provide children for a custom visual in any variant. |
| Container       | `div`                 | Responsive Content/Actions layout; no additional ARIA.                                                                                        |
| Content         | `div`                 | Body typography and content group; no additional ARIA.                                                                                        |
| Title           | `h2`                  | Generated title ID and `data-banner-title`; `as` accepts `h2`–`h6`. Root's `hideTitle` adds a VisuallyHidden wrapper.                         |
| Description     | `div`                 | Description content; no automatic `aria-describedby`.                                                                                         |
| Actions         | `div`                 | Action group; no additional ARIA.                                                                                                             |
| PrimaryAction   | Button (`button`)     | Existing default Button styling and behavior.                                                                                                 |
| SecondaryAction | Button (`button`)     | Existing invisible Button styling and behavior.                                                                                               |
| Close           | IconButton (`button`) | X icon, `type=button`, “Dismiss banner” label and tooltip, click calls Root's `onDismiss()`.                                                  |

Every part renders an element; Root also provides context. Attributes and refs reach the listed element. Provide Title or an accessible name; a custom Title ID requires matching Root `aria-labelledby`. Existing Title, Description and action buttons remain usable without Root. `onDismiss()` only notifies: consumers own removal and focus restoration. No new state-change callbacks are introduced.

## `as`, `render` and prop merging

Parts follow [ADR-026's render and prop-merging contract](../adrs/adr-026-parts-based-composition.md#appendix-composition-contract). Render functions receive `{variant, layout, actionsLayout, flush, hideTitle, hasActions}`. Custom targets must preserve region naming, heading and interactive semantics; replacing an action's Button with `render` also replaces its Button-specific styling and behavior.

Root exposes `data-variant`, `data-layout`, `data-actions-layout`, `data-flush`, `data-dismissible`, `data-has-actions` and `data-title-hidden`. Layout classes and component CSS variables remain internal. Owned parts use `data-component="Banner.Part"`; configured output retains `Banner`, `Banner.Icon` and `IconButton`. Render callbacks supply their own identifiers.

The existing accessibility review covers configured usage. Parts require a manual assistive-technology review before rollout.
