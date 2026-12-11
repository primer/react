# Move to CSS-based theming

[`38.36.0`](https://github.com/primer/react/blob/6cbc32d298006afb8bd3170433f02a04e98bbcc8/packages/react/CHANGELOG.md#38360)
adds a CSS-based `ThemeProvider` to `@primer/react/next` and deprecates the
legacy JavaScript theme. The root provider still works, so you can migrate one
provider tree at a time. See the [release migration notes](https://github.com/primer/react/pull/8212).

Before (legacy provider):

```jsx
import {ThemeProvider, useTheme} from '@primer/react'

function Note() {
  const {theme} = useTheme()
  return <p style={{color: theme?.colors.fg.muted}}>Draft</p>
}

export function App() {
  return (
    <ThemeProvider colorMode="auto">
      <Note />
    </ThemeProvider>
  )
}
```

After (`38.36.0+`):

```jsx
import {ThemeProvider} from '@primer/react/next'
import classes from './App.module.css'

export function App() {
  return (
    <ThemeProvider colorMode="auto">
      <p className={classes.note}>Draft</p>
    </ThemeProvider>
  )
}
```

```css
.note {
  color: var(--fgColor-muted);
}
```

- Before switching providers, replace reads of `useTheme().theme` and the
  imported `theme` object with CSS custom properties where they drive styling.
  Keep the base tokens and the stylesheets for every color scheme you use from
  `@primer/primitives`.
- Replace `useTheme().resolvedColorScheme` with `colorScheme` if you need the
  selected scheme name, or `resolvedColorMode` if you need the effective mode.
  The new provider does not perform legacy JavaScript theme lookups.
- Keep provider settings such as `colorMode`, `dayScheme`, and `nightScheme`
  when changing imports. `useTheme` and `useColorSchemeVar` are shared across
  entrypoints, so existing imports still work.

## Verification

- Check light, dark, and any custom schemes, including system preference changes
  when using `colorMode="auto"`.
- Check nested providers and portal content if used. Verify that CSS tokens
  resolve and no descendant still depends on legacy theme values.
