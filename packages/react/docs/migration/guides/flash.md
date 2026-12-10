# Replace Flash with Banner

[`38.37.0`](https://github.com/primer/react/blob/6cbc32d298006afb8bd3170433f02a04e98bbcc8/packages/react/CHANGELOG.md#38370)
deprecates `Flash` in favor of `Banner`. This is not a drop-in replacement:
`Banner` needs an accessible title and owns its icon, actions, and internal layout.
See the [full migration guide](https://primer.style/product/getting-started/react/migration-guides/primer-flash/).

Before (`Flash`, before `38.37.0`):

```jsx
import {Flash} from '@primer/react'
;<Flash variant="danger">Unable to save settings. Try again.</Flash>
```

After (`38.37.0+`):

```jsx
import {Banner} from '@primer/react'
;<Banner variant="critical" title="Unable to save settings" description="Try again." />
```

## Migration

- Map `default` (or no variant) to `info`, and `danger` to `critical`. Keep
  `warning` and `success`.
- Give each banner a concise `title`. Put supporting content in `description` or
  children. Use `hideTitle` only to hide the title visually, not to omit it.
- Move actions to `primaryAction` and `secondaryAction`, using
  `Banner.PrimaryAction` and `Banner.SecondaryAction`. Move dismissal to
  `onDismiss` and preserve focus restoration.
- Remove manually rendered variant icons and internal layout styles. Custom
  `leadingVisual` content is supported only for `info` and `upsell`.
- Do not map every `full` prop to `flush`. Use a standard banner for page-level
  messages; use `flush` for messages inside a confined container.
- Remove `as`. `Banner` renders a `section`. Preserve appropriate live-region or
  focus behavior for dynamically inserted messages; insertion alone does not
  announce the banner.

If migration must wait, import `Flash` from `@primer/react/deprecated`.
That preserves the deprecated component; it does not migrate it to `Banner`.

## Verification

- Run the consuming project's type check and affected tests.
- Check the title, variant, actions, and narrow-screen layout.
- Verify dismissal focus and dynamic announcements without duplicate messages.
