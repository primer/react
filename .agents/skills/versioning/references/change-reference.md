# Change reference

Decision rules and examples for changes in the versioning skill's Changes table.
Translated from `contributor-docs/versioning.md`.

## Table of Contents

- [The type of a prop is broadened](#the-type-of-a-prop-is-broadened), L:17
- [The type of a prop is narrowed](#the-type-of-a-prop-is-narrowed), L:26
- [The element onto which props are spread is changed](#the-element-onto-which-props-are-spread-is-changed), L:37
- [The element type in an event handler becomes broader](#the-element-type-in-an-event-handler-becomes-broader), L:60
- [The display of the children container is changed](#the-display-of-the-children-container-is-changed), L:76
- [A component changes its usage of a CSS custom property](#a-component-changes-its-usage-of-a-css-custom-property), L:85
- [A component includes a landmark role](#a-component-includes-a-landmark-role), L:104
- [A component no longer includes a landmark role](#a-component-no-longer-includes-a-landmark-role), L:121

## The type of a prop is broadened

Bump: **minor**. All old values stay valid.

```diff
- export type Example = number
+ export type Example = number | string
```

## The type of a prop is narrowed

Bump: **major**. Some old values become invalid.

```diff
- export type Example = string
+ export type Example = 'a' | 'b' | 'c'
```

Also narrowing: a prop becomes required, or a union member is removed.

## The element onto which props are spread is changed

Bump: **potentially major**. Major when either is true:

- The new prop type does not fully overlap the old one (for example,
  `ComponentPropsWithoutRef<'input'>` becomes `ComponentPropsWithoutRef<'div'>`)
- Props that affect layout (`className`, `style`) now apply to a different
  element, such as when a new wrapper is added around the old element

```tsx
// Before: props go to <svg>
return <svg {...props} />

// After: a wrapper is added, layout props on <svg> behave differently
return (
  <div>
    <svg {...props} />
  </div>
)
```

Minor when the types overlap fully and layout is not affected.

## The element type in an event handler becomes broader

Bump: **major**. Consumers that type an extracted handler break.

```diff
 interface ItemProps {
-  onSelect(event: React.MouseEvent<HTMLDivElement>): void
+  onSelect(event: React.MouseEvent<HTMLElement>): void
 }
```

```tsx
// This consumer code no longer type-checks
function onSelect(event: React.MouseEvent<HTMLDivElement>) {}
```

## The display of the children container is changed

Bump: **potentially major**. Changing `display` (for example `block` to
`flex`) on an element that wraps `children` can change consumer layout.

- Major when whitespace or flow of children changes. Example: `flex` collapses
  the space in `Save <span>changes</span>`.
- Minor or patch when the children flow stays the same.

## A component changes its usage of a CSS custom property

Bump: **potentially major**.

- Major when the property is part of the component's public API and consumers
  set it to customize the component. Renaming
  `--example-component-gap` to `--gap` breaks consumers that set the old name.
- Not breaking when the component switches between Primer Primitives tokens that
  exist in the current major version of Primer Primitives.
- Breaking when the new token exists only in the next major version of Primer
  Primitives and no fallback is given. Fix with a fallback:

```css
margin-block: var(--base-size-6, var(--space-small, 0.375rem));
```

- Component-level custom properties are not public by default. Changes to them
  are not breaking unless docs state they are public.

## A component includes a landmark role

Bump: **potentially major**. A new landmark can cause duplicate-landmark
violations in products (for example, a second `main`).

| Role          | Bump              | Notes                                                       |
| :------------ | :---------------- | :---------------------------------------------------------- |
| banner        | potentially major | Major as global site header, minor inside sectioning element |
| complementary | minor             |                                                             |
| contentinfo   | major             | Only one per page                                           |
| main          | major             | Only one per page                                           |
| navigation    | potentially major | Must be uniquely labeled                                    |
| region        | minor             |                                                             |
| search        | minor             |                                                             |

A minor bump is allowed only when the landmark is uniquely labeled.

## A component no longer includes a landmark role

Bump: **potentially major**. Products that relied on the component for a
landmark (for example, `main`) start to fail axe rules such as
`landmark-one-main`. Treat as major unless the landmark was superfluous.
