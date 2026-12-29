# Banner

Use Banner to display an important message with optional actions and a dismiss button.

## Usage

Import the new Banner from `@primer/react/experimental`. This entry point always uses the new implementation, including its composable parts.

The existing `@primer/react` import keeps the legacy implementation by default. Enable `primer_react_banner_parts` through `FeatureFlags` to switch that import and its existing subcomponents to the new implementation:

```tsx
import {Banner} from '@primer/react'
import {FeatureFlags} from '@primer/react/experimental'
;<FeatureFlags flags={{primer_react_banner_parts: true}}>
  <Banner title="Account notice" description="Review your account settings." />
</FeatureFlags>
```

The stable import retains its existing props and subcomponents. New APIs such as `Banner.Root`, `as`, `render`, and React-node titles are available from the experimental import. Keep each Banner and its subcomponents from the same import.

Provide a title and description, and use `variant` to choose the message's appearance.

```tsx
import {Banner} from '@primer/react/experimental'

export default () => (
  <Banner
    title="Protect your account"
    description="Enable two-factor authentication to add another layer of security."
    variant="warning"
  />
)
```

### Hide or customize the visual

Set `leadingVisual` to `null` or `false` to hide the icon for any variant.

```tsx
<Banner title="Your changes have been saved" variant="success" leadingVisual={null} />
```

The `leadingVisual` prop accepts a custom visual for `info` and `upsell` banners. To use a custom visual with another variant, use `Banner.Visual` as shown below.

## Compose a banner

Use the individual parts when you need to customize the content, visual, or arrangement. Include only the parts you need; `Banner.Root` does not add a visual, actions, or a dismiss button for you.

```tsx
<Banner.Root variant="warning" hasActions>
  <Banner.Visual />
  <Banner.Container>
    <Banner.Content>
      <Banner.Title>Protect your account</Banner.Title>
      <Banner.Description>Enable two-factor authentication to add another layer of security.</Banner.Description>
    </Banner.Content>
    <Banner.Actions>
      <Banner.PrimaryAction as="a" href="/settings/security">
        Open security settings
      </Banner.PrimaryAction>
    </Banner.Actions>
  </Banner.Container>
</Banner.Root>
```

`Banner.Visual` displays the variant's icon by default. Omit it to show no visual, or pass children to display a custom visual with any variant.

### Arrange content and actions

Place `Banner.Content` and `Banner.Actions` inside `Banner.Container` to use the standard responsive layout. Place `Banner.Actions` directly inside `Banner.Root` to put actions on a separate row.

Set `hasActions` on `Banner.Root` when adding actions so the banner uses the correct spacing. The prop defaults to `false`.

Children of `Banner.Actions` render once, in the order you provide. To use the standard responsive action ordering, pass `primaryAction` and `secondaryAction` instead:

```tsx
<Banner.Actions
  primaryAction={
    <Banner.PrimaryAction as="a" href="/settings/security">
      Open security settings
    </Banner.PrimaryAction>
  }
  secondaryAction={<Banner.SecondaryAction onClick={remindMeLater}>Remind me later</Banner.SecondaryAction>}
/>
```

Each responsive group renders with `data-component="Banner.ActionGroup"`. To style the groups, pass `className` to `Banner.Actions` and target `[data-component='Banner.ActionGroup']` inside it. Children render without these groups.

Parts can be wrapped in your own components and keep the order you provide. You can also continue using `Banner.Title`, `Banner.Description`, and the action components with the props-based `<Banner>` API.

### Add a dismiss button

Pass `onDismiss` to `<Banner>` to show its dismiss button. When composing a banner, pass `onDismiss` to `Banner.Root` and include `Banner.Close`.

`onDismiss` tells your application that the button was clicked. Remove the banner in your handler and move focus to an appropriate element if focus was inside the banner. `Banner.Close` provides the dismiss icon and an accessible label. Use an interactive element for a custom trigger. The default button and native targets get a tooltip when enabled. Banner skips the tooltip if you supply `aria-labelledby` on `Banner.Close` or a label on the `render` element. For custom components and render functions, provide a tooltip if your trigger needs one.

See [DismissBanner](./Banner.examples.stories.tsx) for an example.

## Accessibility

Banner renders a `section` named by its title. Include a `Banner.Title` when composing a banner, or provide an accessible name with `aria-label` or `aria-labelledby` on `Banner.Root`. If you give the title a custom `id`, set the root's `aria-labelledby` to the same value.

Use `hideTitle` on `<Banner>` or `Banner.Root` to visually hide the title while keeping it available to assistive technology. It defaults to `false`.

`Banner.Title` renders an `h2` by default. Use `as="h3"` through `as="h6"` to fit the surrounding heading hierarchy.

`Banner.Visual` is decorative and hidden from assistive technology. With `<Banner>`, a custom `leadingVisual` must hide itself, for example with `aria-hidden`. Put information needed to understand the message in the title or description.

Banner does not announce updates automatically. For messages shown after a user action, see the [WithUserAction and WithAnnouncement examples](./Banner.examples.stories.tsx).

Composed banners still need manual assistive-technology testing before rollout.

## Customize rendered elements

Use `as` to change a part's element, or `render` to supply your own element or component. Keep the appropriate heading, region, link, and button semantics when replacing an element.

`Banner.PrimaryAction` and `Banner.SecondaryAction` use Button styling by default. Supplying `render` replaces that Button, including its styling and behavior.

Render functions receive the part's props and the banner state: `variant`, `layout`, `actionsLayout`, `flush`, `hideTitle`, and `hasActions`. Forward the supplied props and ref to your element. See the [feature stories](./Banner.features.stories.tsx) for examples and [ADR-026](../../../../../contributor-docs/adrs/adr-026-parts-based-composition.md#appendix-composition-contract) for prop-merging details.

For TypeScript wrappers around `<Banner>` that accept `as` or `render`, use `BannerPolymorphicProps<As>`. Wrappers around a part use that part's props type, such as `BannerRootProps<As>` or `BannerActionsProps<As>`.

## Styling

`Banner.Root` exposes its state as `data-variant`, `data-layout`, `data-actions-layout`, `data-flush`, `data-dismissible`, `data-has-actions`, and `data-title-hidden`. `<Banner>` renders `data-component="Banner"`. `<Banner.Root>` renders `data-component="Banner.Root"`. Each other part has its own `data-component` attribute, such as `data-component="Banner.Title"`. A custom component passed to `as` or `render` may not receive `data-component`, so pass it yourself if you rely on the selector. Layout classes and CSS variables are internal and may change.
