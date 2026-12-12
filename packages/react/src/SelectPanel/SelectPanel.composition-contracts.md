# SelectPanel composition contracts

The new parts API follows [ADR-026](../../../../contributor-docs/adrs/adr-026-parts-based-composition.md).
The existing configured `<SelectPanel items={...} />` API keeps its callbacks and behavior.
These contracts must land before the parts API is released.

## Rendering

Every rendered part accepts either `as` or `render`. Passing both throws an error.
`Root` only provides state and context; it accepts neither prop nor a DOM ref.

```tsx
<SelectPanel.Header as="header">
  <SelectPanel.Title as="h2">Fruit</SelectPanel.Title>
</SelectPanel.Header>

<SelectPanel.Trigger render={<Button variant="primary" />}>
  Choose fruit
</SelectPanel.Trigger>

<SelectPanel.Trigger
  render={(props, {open}) => (
    <button {...props}>{open ? 'Close fruit' : 'Choose fruit'}</button>
  )}
/>
```

A custom component must spread the supplied props and forward its ref to the same DOM element.
Render functions receive DOM props, including `ref`, and the state listed below.
Element targets retain their own refs as well as the part's ref. Fragments cannot be targets.
Changing the target's element type can remount it; changing only props or state does not.

| Part          | Default element / props and ref destination                      | Render state           | Supplied behavior and attributes                                                                                        |
| ------------- | ---------------------------------------------------------------- | ---------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| `Trigger`     | `button`                                                         | `open`, `disabled`     | Toggles the panel; `type="button"`, `aria-haspopup="dialog"`, `aria-expanded`, and `aria-controls`.                     |
| `Overlay`     | Panel `div`, not the portal or backdrop                          | `open`                 | Dialog role, modal semantics, panel ID, title/description relationships, positioning, dismissal, and focus restoration. |
| `Content`     | `div`                                                            | `{}`                   | Content layout and `data-component="SelectPanel.Content"`.                                                              |
| `Header`      | `div`                                                            | `{}`                   | Header layout and `data-component="SelectPanel.Header"`.                                                                |
| `Title`       | `h1` inside the overlay; otherwise `h2`                          | `{}`                   | Registers its rendered ID as the panel and list's accessible name.                                                      |
| `Description` | `div`                                                            | `{}`                   | Registers its rendered ID as the panel's description.                                                                   |
| `SearchInput` | The `input`, inside the existing TextInput wrapper               | `value`, `disabled`    | Query, input ref, list relationship, and keyboard navigation. Uses combobox semantics with active-descendant focus.     |
| `List`        | `ul`                                                             | `{}`                   | Listbox role, ID, accessible name, multiple-selection state, and keyboard navigation.                                   |
| `Item`        | Outer `li`; existing content and selection indicator stay inside | `selected`, `disabled` | Option role, ID, `data-id`, selection and disabled attributes, and activation.                                          |
| `Group`       | Outer `li`; the labelled group remains inside                    | `{}`                   | Existing ActionList group heading and nested group semantics.                                                           |
| `Footer`      | `div`                                                            | `{}`                   | Footer layout and `data-component="SelectPanel.Footer"`.                                                                |
| `CloseButton` | `button`                                                         | `open`, `disabled`     | Requests closing, with an accessible label and close icon.                                                              |
| `Loading`     | Outer `div`                                                      | `{}`                   | Spinner and existing loading announcement.                                                                              |
| `Message`     | Outer `div`                                                      | `{}`                   | Existing message content. Announcements and inline layout still require the adapter flag.                               |

Layout parts can use suitable structural elements. Interactive targets must preserve their semantics:
triggers and close controls need button behavior, search needs a text input, and list items need
focusable option behavior. Keep valid list markup when changing `List`, `Item`, or `Group`.
Use a heading element for `Title`. An overlay target must support positioning, focus, and dialog semantics.

Props on a render element override the part's attributes, including IDs, roles, and ARIA attributes.
The caller is responsible for accessibility when overriding them. Set `CloseButton`'s label on the
part to keep its tooltip and accessible name in sync; if replacing its labelling on a render target,
also remove conflicting `aria-labelledby` and opt out of the default tooltip with `unsafeDisableTooltip`.

`SearchInput` keeps TextInput's existing `className` destination on the wrapper; attributes and ref
go to the input. A class on its render target goes to the input. Render targets receive the existing
styles and DOM state attributes, not a new styling system. No new `data-*` state convention is introduced.

## Prop merging

Parts use ADR-025's component-first order. Primer's event handler runs first, then the handler
on the part, then the handler on an element render target. `preventDefault()` skips later handlers;
`stopPropagation()` alone does not. An undefined handler does not remove Primer's handler.
Use a change callback to veto state changes, rather than a consumer-first click handler.

Classes are combined and styles are shallow-merged. The render target's style values win.
Other render-target props win even when explicitly set to `undefined`. Render functions must
forward their props and ref, and preserve these rules if adding handlers or styles themselves.

## Change callbacks

```tsx
<SelectPanel.Root
  selected={selected}
  onSelectedChange={({selected}) => setSelected(selected)}
  filterValue={query}
  onFilterChange={({value}) => setQuery(value)}
  onOpenChange={change => {
    if (!change.open && hasUnsavedChanges) change.cancel()
  }}
>
  {/* parts */}
</SelectPanel.Root>
```

| Callback               | Proposed value                    | Reasons                                                                                                                                            | Cancellable                         |
| ---------------------- | --------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------- |
| `onOpenChange`         | `open`                            | `toggle-popover`, `trigger-keydown`, `escape-key`, `outside-press`, `close`, `selection`; internal actions also reserve `back`, `submit`, `cancel` | Yes                                 |
| `onSelectedChange`     | `selected`                        | `selection`, `clear`                                                                                                                               | Yes                                 |
| `onFilterChange`       | `value`                           | `input`                                                                                                                                            | Yes                                 |
| `onDismiss`            | None; reports a dismissal request | `toggle-popover`, `escape-key`, `outside-press`, `close`, `back`                                                                                   | No; cancel through `onOpenChange`   |
| `onSubmit`, `onCancel` | Submission includes `selected`    | `submit`, `cancel`                                                                                                                                 | No; reserved for later action parts |

Each callback receives one object, including `reason` and `event`. User interactions supply their
event; internal calls without an originating event leave it undefined (`null` for programmatic filtering).
The reason names describe the interaction, with `toggle-popover` matching the invoker command name.
The configured API retains its existing reason names and positional arguments.

`cancel()` is synchronous: it prevents the pending internal update. Cancelling selection also
prevents `closeOnSelect`; cancelling only closing leaves an accepted selection intact.
Controlled callbacks still require the owner to update the corresponding prop. Calling `cancel()`
does not undo a state update the owner already made. Dismissal notification reports a request,
even if closing is subsequently cancelled. Closing does not roll back application-owned drafts.

## API review scorecard

Manual checklist against ADR-026 (updated 2026-12-01), checklist revision 1.
This accompanies the API proposal; it is not an accessibility certification.

| Contract                                               | Evidence / review status                                                                                                         |
| ------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------- |
| Context-only root; extracted parts work                | `SelectPanel.composition.test.tsx` covers an extracted trigger and custom panel layout.                                          |
| Both rendering forms; refs; no competing `as`/`render` | Composition behavior and `SelectPanel.types.test.tsx` cover rendering, ref destinations, custom props, and invalid combinations. |
| Component-first handlers and target prop merging       | Composition tests cover handler order, consumed keys, classes, styles, and target attributes.                                    |
| Object callbacks and cancellation                      | Hook and composition tests cover controlled updates, cancellation, and selection/close independence.                             |
| Existing configured API                                | Existing configured SelectPanel suite remains unchanged.                                                                         |
| Working example                                        | `CustomRendering` story shows a custom trigger, filtering, controlled selection, and a two-selection limit.                      |
| Keyboard and ARIA relationships                        | Composition tests cover keyboard selection, focus return, and changing custom IDs.                                               |
| Assistive technology and MAS grade                     | Human review required before release; no new grade or assistive-technology sign-off is claimed.                                  |
