# Replace IssueLabelToken with IssueLabel

[`38.48.0`](https://github.com/primer/react/blob/6cbc32d298006afb8bd3170433f02a04e98bbcc8/packages/react/CHANGELOG.md#38480)
deprecates `IssueLabelToken` in favor of `IssueLabel` from
`@primer/react/experimental`. The
[deprecation notes](https://github.com/primer/react/blob/b05899093d1e33f9243faa4c98a0978f0c18f1dd/packages/react/src/Token/IssueLabelToken.tsx)
describe the prop and integration differences. The replacement is experimental,
so check its types in the target release.

Before (before `38.48.0`):

```jsx
import {IssueLabelToken} from '@primer/react'
;<IssueLabelToken id={42} text="bug" fillColor="#d73a4a" />
```

After (`38.48.0+`):

```jsx
import {IssueLabel} from '@primer/react/experimental'
;<IssueLabel id="42" fillColor="#d73a4a">
  bug
</IssueLabel>
```

Pass `text` as children and use a `#hex` value for `fillColor`, or choose a
supported `variant` for a preset color. Convert numeric IDs to strings.
By default, the replacement renders a `span`, a link when given `href`, or a
button when given `onClick`.

`size`, `isSelected`, `onRemove`, and `hideRemoveButton` do not carry over.
Provide a separate, accessible removal control where needed; do not nest a
button inside another interactive element. `IssueLabel` does not accept a ref;
if a ref is required, use a wrapper and review code that expects the ref to
point to the label itself.

Do not pass `IssueLabel` directly as `TextInputWithTokens`'s `tokenComponent`.
That integration passes `text` and `onRemove`, not children, so a direct swap
loses the label text and removal control.

Keeping `tokenComponent={IssueLabelToken}` is an acceptable end state for this
release: it is still exported and supported in that position. Import it
directly from `@primer/react` and report it as deferred. You do not need to
inspect `TextInputWithTokens` internals to keep it.

If you write an adapter, it receives each token object's fields except `id`,
plus `disabled`, `isSelected`, `onRemove`, `hideRemoveButton`, `size`,
`tabIndex`, `onFocus`, `onBlur`, `onKeyUp`, `onClick`, and `data-component`.
Render `text` as the `IssueLabel` children. Spread `tabIndex` and the focus,
key, and click handlers on one focusable root so arrow-key navigation and
Backspace removal keep working. Render a separate accessible remove button when
`onRemove` is set and `hideRemoveButton` is false.

## Verification

- Run the consuming project's type check and affected tests.
- Check label text, custom colors, and link or button behavior.
- Verify keyboard access, accessible names, removal, and any ref-dependent code.
- Exercise `TextInputWithTokens` integrations separately.
