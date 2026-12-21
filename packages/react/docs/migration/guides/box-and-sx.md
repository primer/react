# Replace Box and sx with HTML and CSS Modules

[`38.0.0`](https://github.com/primer/react/blob/6cbc32d298006afb8bd3170433f02a04e98bbcc8/packages/react/CHANGELOG.md#3800)
removes the `Box`, `BoxProps`, `sx`, and `SxProp` exports from `@primer/react`
and removes support for the `sx` prop. Use native HTML and CSS Modules instead.
See the [original Box migration guide](https://github.com/primer/react/blob/6cbc32d298006afb8bd3170433f02a04e98bbcc8/contributor-docs/migration-from-box.md).

Before (`37.x`):

```jsx
import {Box} from '@primer/react'
;<Box as="section" sx={{p: 3, bg: 'canvas.subtle'}} minWidth={200}>
  Repository settings
</Box>
```

After (`38.0.0+`):

```jsx
import classes from './Settings.module.css'
;<section className={classes.settings}>Repository settings</section>
```

```css
.settings {
  padding: var(--base-size-16);
  background-color: var(--bgColor-muted);
  min-width: 200px;
}
```

Preserve the element selected by `as` (or use `div` when omitted). Convert
styled-system shorthands and theme values to CSS properties and Primer design
tokens; numeric spacing values such as `p: 3` are scale indices, not pixels.
Move style props such as `minWidth` into CSS too. For other Primer components,
replace `sx` with `className` and CSS Modules, or `style` for dynamic values.
Translate responsive objects or arrays into media queries rather than copying
them into `style`.

## Verification

- Search imports and wrappers for remaining `Box`, `BoxProps`, `sx`, and `SxProp`
  usage from `@primer/react`.
- Run the consuming project's type check and affected tests.
- Compare layout at the affected breakpoints and in light and dark themes.
  Confirm that element semantics, refs, and event handlers still work.
