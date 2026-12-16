# TextInput

TextInput supports custom editors, status text, and multiple actions in the field.

## Find in file

```tsx
import {TextInput} from '@primer/react/experimental'
```

```tsx
<FormControl>
  <FormControl.Label>Find in file</FormControl.Label>
  <TextInput.Root>
    <TextInput.InputGroup>
      <TextInput.Input onChange={handleChange} />
      <TextInput.TrailingVisual>3 of 12</TextInput.TrailingVisual>
      <TextInput.TrailingAction icon={ChevronUpIcon} aria-label="Previous match" onClick={previous} />
      <TextInput.TrailingAction icon={ChevronDownIcon} aria-label="Next match" onClick={next} />
    </TextInput.InputGroup>
  </TextInput.Root>
</FormControl>
```

Put `Root` directly in `FormControl` to connect the label, caption, and validation message to the input. Use one `Input` per `Root`. Put `size` and `validationStatus` on `Root`. Inside `FormControl`, set `disabled` and `required` on `FormControl`; outside it, set them on `Root`. Put native input props such as `placeholder` and `onChange` on `Input`.

`InputGroup` draws the border and focus ring. Use `LeadingVisual` and `TrailingVisual` for icons or status text, and `TrailingAction` for buttons. Clicking the group focuses the input. When focus moves to an action, the input's focus ring clears.

If you render a visual with a custom component or render function, pass through `children` so the visual can show its loading spinner.

Put visuals and actions directly in `InputGroup`, and `CharacterCounter` directly in `Root`. If you wrap a part in your own component, wrap it with `asSlot` so `InputGroup` and `Root` still find it, for example `asSlot(MatchCount, TextInput.TrailingVisual)`.

Set `characterLimit` on `Root` and place `CharacterCounter` after `InputGroup` to show the count below the border. Pass `value` or `defaultValue` to `Root` or `Input`, and handle edits on `Input`.

## Use a custom editor

Use `as` to change the element a part renders. Use `render` to supply an element or a function that receives the part's props and state. Pass one of these props at a time.

```tsx
<TextInput.Input
  render={({ref, type: _type, className: _className, disabled, ...props}) => (
    <Editor
      readOnly={Boolean(disabled)}
      contentAttributes={props}
      // Return the callback's cleanup so React 19 can run it.
      ref={handle => (typeof ref === 'function' ? ref(handle?.view.contentDOM ?? null) : undefined)}
    />
  )}
/>
```

Here, `Editor` is an adapter that passes the supplied ID, ARIA attributes, and event handlers to the focusable content node. It exposes that node as `view.contentDOM`. Point the part's ref there so clicking the label or the group can focus it. For a contenteditable editor, use `onInput` for edits and map `disabled` to the editor's read-only API. Give the editor `role="textbox"` and use `FormControl.Label` or supply an accessible name.

The adapter skips `type` and `className` because the editor supplies its own styles and padding. Let `InputGroup` draw the focus ring. See the **Custom Editor** story for a working example.

## Use an action with its own tooltip

```tsx
<TextInput.TrailingAction render={<CopyButton aria-label="Copy" />} />
```

Put the accessible label on `CopyButton` to suppress the built-in tooltip. Forward the props and ref to its button, including `aria-disabled` and the click handlers. If you use a render function, provide the label and tooltip in that function.

## Style the field

Set `className` on `InputGroup` to style the border or layout. Set it on `Input` to style the control. Each part sets its name as `data-component` on native elements, for example `TextInput.InputGroup`. Render functions receive it in their props and need to forward it. Component targets, such as `render={<CopyButton />}` or `as={Editor}`, don't receive it.

Configured `<TextInput>` still applies `className` to its wrapper and forwards the ref to its native input. `TextInput.Action` remains available as an alias for `TextInput.TrailingAction`.
