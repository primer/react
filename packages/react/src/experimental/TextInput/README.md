# TextInput parts

Import `TextInput` from `@primer/react/experimental`. The stable import keeps its existing API and uses the new implementation only when `primer_react_text_input_parts` is enabled. The flag defaults to `false`.

```tsx
<FormControl>
  <FormControl.Label>Find in file</FormControl.Label>
  <TextInput.Root characterLimit={80}>
    <TextInput.InputGroup>
      <TextInput.LeadingVisual>
        <SearchIcon />
      </TextInput.LeadingVisual>
      <TextInput.Input onChange={handleChange} />
      <TextInput.TrailingVisual>3 of 12</TextInput.TrailingVisual>
      <TextInput.TrailingAction icon={ChevronUpIcon} aria-label="Previous match" onClick={previous} />
      <TextInput.TrailingAction icon={ChevronDownIcon} aria-label="Next match" onClick={next} />
    </TextInput.InputGroup>
    <TextInput.CharacterCounter />
  </TextInput.Root>
</FormControl>
```

## Parts

| Part                               | Default element | Props and ref                                                                                                                                                                      |
| ---------------------------------- | --------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Root`                             | None            | Provides state and context. Receives size, validation, disabled, loading, character limit, value/defaultValue, and FormControl relationships. Takes no `as`, `render`, or DOM ref. |
| `InputGroup`                       | `span`          | Border, background, size, validation and focus ring. Its ref points to the bordered element. Clicking the group focuses `Input`.                                                   |
| `Input`                            | `input`         | Native input props and ref go to the control. Supplies ID, disabled, required, `aria-required`, `aria-invalid`, descriptions, focus tracking and character counting.               |
| `LeadingVisual` / `TrailingVisual` | `span`          | Visual content and the loading indicator. Supplies an ID and `aria-hidden`. Registers its mounted ID with `Input`.                                                                 |
| `TrailingAction`                   | `button`        | Button props and ref go to the button inside the action wrapper. Defaults to `type="button"`. Supports an icon and accessible label/tooltip. `Action` is the same component.       |
| `CharacterCounter`                 | `span`          | Visible, `aria-hidden` count, an associated static description and debounced live announcement. Its ref points to the visible count. Renders only when Root has a character limit. |

Put one `Input` in each `Root`. Parts connect through context, so they can be wrapped in your own components and ordered or omitted. Put `CharacterCounter` outside `InputGroup` to keep it below the border. Put `Root` directly in `FormControl`; its slot marker connects the label, caption, validation, required and disabled props to the control.

Every rendered part supports `as` and `render`. `as` preserves the selected target's native props and ref types. `render` accepts an element or `(props, state) => element`; spread its props and forward its ref. Supply a custom target's specific handlers and refs on the target element. The two props are mutually exclusive in TypeScript. JavaScript callers supplying both get the `render` target.

Render functions receive `{size, validationStatus, disabled, focused, loading, isOverLimit}`. Root owns `value` and `defaultValue` when sharing controlled values with the counter. Native inputs report edits through their existing `onChange` callback; contenteditable targets report edits through `onInput`. Existing callback signatures are unchanged. No cancellable state-change callback is introduced.

Props on a render element merge with Primer's props. Internal handlers run first; a prevented event skips the consumer handler. Class names and refs are combined, styles merge shallowly, and the target's other attributes win. Within `FormControl`, its ID takes precedence on `Input` to keep the label connected. Render functions must forward that ID and the visual parts' IDs to their elements. Consumers overriding roles or ARIA attributes own their accessibility.

## Custom editor adapters

An editor with a non-DOM ref needs an adapter. Use the render-function form to apply the input attributes to its focusable content node. For an editor with an `EditorView`, pass `id`, `aria-invalid`, `aria-describedby` and `aria-required` through `EditorView.contentAttributes`, forward `onFocus`, `onBlur` and `onInput` through the editor's DOM event hooks, and attach the part ref to `view.contentDOM`.

```tsx
<TextInput.Input
  render={({ref, type, className, disabled, ...props}, state) => (
    <Editor
      readOnly={disabled}
      contentAttributes={props}
      ref={handle => {
        ref?.(handle?.view.contentDOM ?? null)
      }}
    />
  )}
/>
```

`Editor` in this example is an adapter that maps `contentAttributes` onto its inner contenteditable node, including its event handlers. Don't forward `type` or `className` to the editor. `className` carries the native input's styles, including up to 12px of inline padding, which would add to the editor's own content padding. The editor supplies its own padding and removes its focus outline, because InputGroup draws the focus ring. The `CustomEditor` story includes a working stand-in with that ref shape. Forwarding the editor's outer container or its imperative editor handle prevents group click-to-focus from reaching the control. A contenteditable does not implement native `disabled`; the adapter must set the editor read-only. Keep its accessible name, textbox semantics and keyboard behavior.

The focus ring follows focus inside `Input`, including a contenteditable render target. Moving focus to a trailing action removes the input ring. InputGroup paints its inset shadow above the editor surface, so custom editors can keep their own background.

## Custom actions with their own tooltip

```tsx
<TextInput.TrailingAction render={<CopyButton aria-label="Copy" />} />
```

A custom component may return a Fragment containing its tooltip, button and announcement. It must spread the received button props and forward the ref to the real button. The part preserves those siblings and never adds another button. Supplying `aria-label` or `aria-labelledby` on the render element suppresses the part's tooltip. Disabled targets also suppress it.

Render functions own their tooltip and accessible label. Use this form when a target's labeling props differ from native button props. Custom targets must forward `aria-disabled` and the returned click handlers to preserve disabled behavior. Literal Fragment render targets are rejected by the shared rendering helper because a Fragment cannot receive props or a ref.

## Styling and compatibility

Composed parts use `TextInput.InputGroup`, `TextInput.Input`, `TextInput.LeadingVisual`, `TextInput.TrailingVisual`, `TextInput.TrailingAction`, and `TextInput.CharacterCounter` as `data-component` values on their rendered elements. Custom components receive the attribute only when they forward it.

The group exposes the existing `data-block`, `data-contrast`, `data-disabled`, `data-focused`, `data-monospace`, `data-size`, `data-validation`, `data-leading-visual`, `data-trailing-visual`, `data-trailing-action` and corresponding `data-no-*` attributes. Visual and action presence is registered when the parts mount. Composed padding and description relationships become available during client mounting; server markup cannot infer parts hidden inside arbitrary wrappers.

Configured usage preserves its wrapper DOM, `.TextInput-wrapper`, `data-component="TextInput"` wrapper, `data-component="input"` control, existing props and forwarded native input ref. Its `className` applies to the wrapper; in composed usage, set `className` on `InputGroup` to style the wrapper. `TextInputProps` remains an extendable object type. Textarea, Select and TextInputWithTokens continue using the shared wrapper internals.
