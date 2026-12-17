# TextInput

Use the [Default (With Parts)] and [Find Bar] stories for native input examples. The [Custom Editor] story shows a contenteditable input with a character counter.

```tsx
import {TextInput} from '@primer/react/experimental'
```

## Parts

| Part                              | Use                                                                                                                                  |
| --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| `Root`                            | Set field options, `disabled`, `required`, and character limits. Put it directly in `FormControl` to connect its label and messages. |
| `InputGroup`                      | Wrap the input, visuals, and actions. It draws the border and focus ring.                                                            |
| `Input`                           | Set the value, change handlers, and other native input props. Use one per `Root`.                                                    |
| `LeadingVisual`, `TrailingVisual` | Show an icon or status text.                                                                                                         |
| `TrailingAction`                  | Add an action button. Actions inherit the field's disabled state; set `disabled={false}` to keep one enabled. `Action` is an alias.  |
| `CharacterCounter`                | Show the count below `InputGroup`. Requires `characterLimit` on `Root`.                                                              |

`FormControl` wins over `Root` for `disabled` and `required`; `Root` wins over `Input`. Explicit `false` counts. Development builds warn about conflicts. Set field-wide flags on `FormControl` or `Root`.

Uncontrolled native inputs count after mount. Controlled inputs and custom editors need `characterCount` on `Root`; development builds warn when it is missing. This also supplies the initial server-rendered count and drives over-limit validation.

Put parts directly in their parent. To wrap a part, use `asSlot(Wrapper, TextInput.TrailingVisual)` so it remains discoverable. Custom visuals must pass through `children` to support the loading spinner.

Mount the whole visual conditionally to remove its spacing: `{hasMatches && <TextInput.TrailingVisual>{matchCount}</TextInput.TrailingVisual>}`.

## Use a custom editor

```tsx
<TextInput.Root characterLimit={80} characterCount={editorState.doc.length}>
  <TextInput.InputGroup>
    <TextInput.Input render={renderEditor} />
  </TextInput.InputGroup>
  <TextInput.CharacterCounter />
</TextInput.Root>
```

`render` replaces the element; `as` changes its type. See the [Custom Editor] story for the adapter, refs, and accessibility props.

## Use an action with its own tooltip

```tsx
<TextInput.TrailingAction render={<CopyButton aria-label="Copy" />} />
```

The target's accessible name suppresses the built-in tooltip. Forward the part's props and ref to its button.

## Style the field

Set `className` on `InputGroup` for the border and layout, or on `Input` for the control. Native elements get a `data-component` attribute; custom targets don't.

Configured `<TextInput>` keeps its existing behavior, including wrapper `className` and the input ref.

[Default (With Parts)]: ./TextInput.stories.tsx
[Find Bar]: ./TextInput.features.stories.tsx
[Custom Editor]: ./TextInput.features.stories.tsx
