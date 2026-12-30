# Blankslate

Import `Blankslate` from `@primer/react/experimental`. `Blankslate` is the root;
there is no separate `Blankslate.Root`.

```tsx
<Blankslate narrow>
  <Blankslate.Title>No results</Blankslate.Title>
  <Blankslate.Description>Try another search or create a page.</Blankslate.Description>
  <Blankslate.Actions>
    <Blankslate.PrimaryAction href="/new">Create a page</Blankslate.PrimaryAction>
    <Blankslate.DefaultAction onClick={clearFilters}>Clear filters</Blankslate.DefaultAction>
    <Blankslate.Link href="/help">Learn more</Blankslate.Link>
  </Blankslate.Actions>
</Blankslate>
```

All content parts and actions are optional. Actions can be used independently,
including a default button without a primary action or a text link. `Actions`
provides centered, wrapping button layout and a separate row for the text link.
An empty `Actions` does not add spacing. Direct-child actions outside `Actions`
keep their existing stacked layout.

Parts render in the order supplied. Fragments and React components that return
parts work without child inspection. Additional DOM wrappers own their internal
layout; the action group's layout applies to its direct DOM children.

## Customize elements

Every rendered part supports `as`, an element-valued `render`, and a
function-valued `render`. Choose `as` or `render`, not both.

| Part                             | Default target                                                  | Native props and ref                                                            |
| :------------------------------- | :-------------------------------------------------------------- | :------------------------------------------------------------------------------ |
| `Blankslate`                     | Outer `div`                                                     | Outer container. `className` continues to apply to the inner styled blankslate. |
| `Visual`                         | `span`                                                          | Visual element                                                                  |
| `Title`, `Heading`               | `h2`                                                            | Heading element                                                                 |
| `Description`                    | `p`                                                             | Description element                                                             |
| `Actions`                        | `div`                                                           | Action group                                                                    |
| `PrimaryAction`, `DefaultAction` | Primer Button, or a button-styled anchor with a nonempty `href` | Interactive control, not its layout wrapper                                     |
| `Link`, `SecondaryAction`        | Primer Link                                                     | Interactive control, not its layout wrapper                                     |

Use `as` to retain the default Primer presentation while changing the target.
For example, `Title as="h3"` changes the heading level, and `Description as="div"`
allows multiple paragraphs. An explicit action `as` takes precedence over its
`href` shorthand.

On the root, `as` and `render` replace the outer container, not the inner grid.
The existing `id`, `style`, ARIA attributes, and event handlers stay on the outer
container. In a render callback, forward `children` to retain the styled grid.
A class on the root's `render` element is merged with the outer container class;
the root's own `className` still styles the inner grid.

For actions, `render` replaces the default Button or Link, including its styling;
the surrounding layout wrapper remains:

```tsx
<Blankslate.PrimaryAction render={<Button variant="primary" onClick={createPage} />}>
  Create a page
</Blankslate.PrimaryAction>
```

Custom components must forward received props and refs to their DOM element.
This also allows an action control to be shared with another behavior without
exposing its layout wrapper as the interactive element.

Props merge according to [ADR-026](../../../../contributor-docs/adrs/adr-026-parts-based-composition.md#appendix-composition-contract):
classes combine, styles merge with target values winning, and part handlers run
before render-element handlers. If the first handler prevents default, the
second does not run. Both refs receive the same target.

Render callbacks receive `(props, state)`. Forward `props`, including `ref`, to the
returned element. State contains the effective `size` and boolean `border`,
`narrow`, and `spacious` values. The existing compact-default feature flag can map
`small` to effective `medium`. Standalone structural parts use the default state.
There is no interaction state or new state-change callback.

Existing TypeScript wrappers keep working: exported props and
`React.ComponentProps` preserve their legacy contracts, including extendable
object props, all heading levels, and optional action destinations.

Use `BlankslatePolymorphicProps<As>` for a root wrapper exposing customization.
For parts, supply the target element to their exported props type, such as
`BlankslateDescriptionProps<'div'>` or `BlankslatePrimaryActionProps<'button'>`.
These types expose the new rendering options and refs without changing the
legacy action props inferred by `React.ComponentProps`.

`as` infers the chosen element's props and ref. For an element-valued `render`,
put target-specific handlers and refs on that element; TypeScript cannot infer
its target from JSX.

The action `href` shorthand preserves the legacy empty-string behavior: an empty
string or `undefined` renders a button, and a nonempty string renders an anchor.
A dynamic `string` or `string | undefined` therefore has a button-or-anchor
event/ref type. Use `as="a"` when the target must always be an anchor, including
for an empty destination.

## Accessibility responsibilities

Blankslate is not an ARIA widget and does not add a landmark, live region, focus
movement, or composite keyboard navigation. These remain opt-in so an ordinary
empty state does not introduce unexpected announcements or landmarks.

| Responsibility          | Primer supplies                                 | Consumer supplies                                                                 |
| :---------------------- | :---------------------------------------------- | :-------------------------------------------------------------------------------- |
| Heading                 | `h2` default; heading-level `as` choices        | Meaningful title and appropriate heading level                                    |
| Actions                 | Native Button/Link semantics and focus styling  | Button for an operation, link with a destination for navigation                   |
| Visual                  | Visual container and sizing                     | Decorative icons hidden from assistive technology, or meaningful alternative text |
| Region naming           | No region by default; native props pass through | If using a named `section` or `role="region"`, provide its accessible name        |
| Announcements and focus | No automatic announcements or focus movement    | Application-specific announcements and focus management when content changes      |
| Custom render targets   | Merged props and refs                           | Valid semantics, disabled behavior, focus styling, and prop/ref forwarding        |

For example, `as="section" aria-labelledby="results-title"` opts into a named
region; give `Title` the matching `id`. No title or description ID relationship
is generated automatically. For rich descriptions, use `as="div"` with semantic
children rather than placing block content inside the default paragraph.

## Compatibility and styling

`Title` is the preferred name; `Heading` remains supported with its existing
`Blankslate.Heading` selector and styling. `Title` uses `Blankslate.Title`.
`SecondaryAction` remains the deprecated alias of `Link`; both keep the existing
`Blankslate.SecondaryAction` wrapper selector. It is not a default-style button.

Root size, border, narrow, and spacious defaults, container-query behavior,
action wrappers, and existing selectors are unchanged. New customization is
explicitly opt-in through the new props; no replacement implementation or new
rollout flag is introduced. The compact-default sizing flag stays independent.

The root identifier `data-component="Blankslate"` remains on the inner styled
element. Action identifiers remain on their wrappers, preserving the underlying
Button and Link identifiers. Other native parts receive their part identifier.
Custom targets follow the shared rendering helper's selector rules rather than
overwriting another Primer component's identity.
