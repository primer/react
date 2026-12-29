---
applyTo: 'packages/react/src/**/*.ts,packages/react/src/**/*.tsx'
---

# Polymorphic component contracts

Apply these rules when introducing or changing an `as` contract. Do not migrate
unrelated components or switch polymorphic helpers solely to satisfy these rules.

## Keep native props tied to the selected element

`ForwardRefComponent` in `packages/react/src/utils/polymorphic.ts` gives its
own-props argument precedence over the selected element's props. Do not pass
inherited default-element refs or event handlers as own props.

Prefer a separate component-owned props type. When an existing props type
includes native props, use `Omit<Props, keyof React.ComponentPropsWithRef<'element'>>`
for the own-props argument, replacing `'element'` with the default element.
Keep intentional component-owned overrides explicit; do not remove their
contracts merely because their names also occur in native props.

Keep own props separate when using `PolymorphicProps` from
`packages/react/src/utils/modern-polymorphic.ts` too. Its intersection must not
retain refs or handlers from the wrong element.

## Type regression tests

Extend the component's `*.types.test.tsx` suite. Cover the default element,
an alternate intrinsic element, and a custom component when the API supports them.
Check required custom props, inferred event types, and accepted refs.
Include a negative ref case with `@ts-expect-error` so an overly broad ref type
fails the test.

Use `packages/react/src/Link/__tests__/Link.types.test.tsx` as a reference.
