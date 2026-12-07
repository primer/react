# Banner composition

The configured `<Banner title description primaryAction secondaryAction onDismiss />` API remains supported. `leadingVisual={null}` or `leadingVisual={false}` omits the visual for every variant. `undefined` retains the variant icon; custom configured visuals remain limited to `info` and `upsell`.

Use parts when you need custom content or layout. Omit any optional part; the root never inserts visuals, actions or a close button. `Container` groups `Content` and `Actions` using the existing responsive layout. Direct `Content` and `Actions` children of the root are also supported, with actions on a separate row.

```tsx
<Banner.Root hasActions onDismiss={dismissNotification}>
  <Banner.Visual />
  <Banner.Container>
    <Banner.Content>
      <Banner.Title>Protect your account</Banner.Title>
      <Banner.Description>Enable two-factor authentication.</Banner.Description>
    </Banner.Content>
    <Banner.Actions>
      <Banner.PrimaryAction as="a" href="/settings/security">
        Open security settings
      </Banner.PrimaryAction>
    </Banner.Actions>
  </Banner.Container>
  <Banner.Close />
</Banner.Root>
```

Parts work through consumer wrappers and retain authored child order. `Actions` renders children once; configured `primaryAction` and `secondaryAction` retain their existing responsive ordering. Flat `BannerRoot`, `BannerVisual`, `BannerContainer`, `BannerContent`, `BannerTitle`, `BannerDescription`, `BannerActions`, `BannerPrimaryAction`, `BannerSecondaryAction` and `BannerClose` exports support imports without client-reference property access.

Set Root's `hasActions` when including actions so its container, spacing and dismiss button retain the configured responsive layout. Root's `hideTitle` visually hides its Title, including through consumer wrappers, while retaining the accessible name. Both states default to `false` and are available during server rendering without inspecting children or registering parts after hydration. `Actions.actionGroupClassName` styles both responsive groups when using its configured action props; use `Actions.className` and children for an authored group without those wrappers.

The exported `BannerProps` remains an object-shaped configured-section type that supports interface extension and `Partial` updates. Use `BannerPolymorphicProps<As>` when declaring a wrapper that also supports the new `as` or `render` API; the component enforces their mutual exclusion.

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
| Close           | ButtonBase (`button`) | X icon, `type=button`, “Dismiss banner” accessible name, click calls Root's `onDismiss()`.                                                    |

Every part renders an element; Root also provides context. Native attributes and refs reach the documented element. Provide a Title or explicit accessible name. A custom Title ID must also be supplied as Root's `aria-labelledby`. Title and Description remain usable without a root, as before. Dismissal only notifies the consumer; it does not remove the root or move focus. Consumers own removal and focus restoration. Existing `onDismiss()` keeps its signature; no new state-change callbacks, cancellation methods or reason values are introduced.

## `as`, `render` and prop merging

Every rendered part accepts either `as` or `render`, never both (enforced in types and validated in development). `as` selects an element or ref-forwarding component and infers that target's props and ref type. Title restricts `as` to heading elements. `render` accepts an element or a function receiving the merged props, including `ref`, and `{variant, layout, actionsLayout, flush, hideTitle, hasActions}`. Return one element, spread its props and forward its ref; fragments cannot receive them.

Element targets merge component props, part props, then target props. Handlers run component-first, then consumer handlers unless `defaultPrevented`. `stopPropagation()` alone does not skip handlers. Class names concatenate; styles merge shallowly; consumer styles and other attributes win, including explicit `undefined`. All refs receive the rendered element. Function targets receive the merged part props and must follow these conventions when merging their own props.

Custom targets must preserve region naming, heading semantics and keyboard-operable button or link semantics as appropriate. Replacing an action's Button with `render` also replaces its Button-specific styling and behavior. Consumers overriding roles, ARIA, disabled handling or keyboard semantics are responsible for the resulting accessibility.

Root exposes `data-variant`, `data-layout`, `data-actions-layout`, `data-flush`, `data-dismissible`, `data-has-actions` and `data-title-hidden`. The configured API derives the latter two from its action props and `hideTitle`. Layout classes and component CSS variables remain internal. New parts use `data-component="Banner.Part"` on owned elements, including `Banner.Root`, `Banner.Visual` and `Banner.Close`. Configured usage retains `Banner`, `Banner.Icon` and `IconButton`; the existing action parts retain their identifiers. Custom render targets can override attributes and must preserve identifiers where needed. Render callbacks do not receive an automatically generated identifier; add one when needed.

The existing accessibility review date covers the configured API. Parts need a new manual assistive-technology review before rollout; automated accessibility checks do not replace that review.
