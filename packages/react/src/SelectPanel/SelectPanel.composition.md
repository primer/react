# SelectPanel composition

The existing callable configured API is unchanged. Its established compound-export
convention is retained for the new parts. The companion state hook and contexts
remain internal. No new package entry point or speculative base API is introduced:
AnchoredOverlay, ActionList, TextInput and IconButton already provide the primitives.
Consumers extend panels through ordinary children, not child extraction or cloning.

The composable Overlay does not lock background scrolling in any variant,
including modal and fullscreen. Reusing Dialog's scroll-lock behavior is deferred
to a separate integration; this core does not provide its own scroll-lock helper.
Existing focus and dismissal behavior remain in place. The configured API's
existing scroll-lock behavior is unchanged.

## Accessibility responsibilities

Patterns: [modal dialog](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/),
[listbox](https://www.w3.org/WAI/ARIA/apg/patterns/listbox/) and
[combobox](https://www.w3.org/WAI/ARIA/apg/patterns/combobox/).

| Requirement                                       | Presentational parts                            | Consumer                                                          |
| ------------------------------------------------- | ----------------------------------------------- | ----------------------------------------------------------------- |
| Dialog role, modal state, backdrop and focus trap | Overlay via AnchoredOverlay                     | Provide an accessible name                                        |
| Title and description references                  | Registered parts via internal context           | Use Title or aria-label; omit Description for complex content     |
| Heading structure                                 | Title defaults to h1 in Overlay, h2 otherwise   | Choose `as` for the surrounding document                          |
| Focus entry and restoration                       | SearchInput initially, trigger on close         | Supply initialFocusRef for complex content or destructive actions |
| Close and Escape                                  | CloseButton and Overlay                         | Render a visible CloseButton                                      |
| Listbox and option roles, selection state         | List, Item and internal state hook              | Use stable string/number values; label a standalone List          |
| Arrow navigation and disabled item skipping       | Shared focusZone behavior                       | Do not nest arrow-key controls in options                         |
| Active descendant focus                           | SearchInput, or List when no input is available | Use one SearchInput and List per Root                             |
| Styling and focus indicators                      | Existing Primer primitives and tokens           | Preserve contrast in custom content                               |
| Query filtering                                   | SearchInput publishes query changes             | Filter rendered children; do not imply filtering if none occurs   |

Optional APG choices are deliberate: selection does not follow focus; multiple
selection uses modifier-free toggling. Home/End and PageUp/PageDown are supported
on the focused listbox; Home/End keep native editing when the input has focus.
Type-ahead is not added to the collection: use SearchInput for filtering.
Shift range selection, Ctrl+A/select-all and contiguous range shortcuts are not
provided by this compositional core. No region landmarks are added per group.
`aria-describedby` is opt-in through Description. `aria-label` is supported when
there is no visible title. A custom initial focus target is opt-in through the
existing overlay focus settings. Dialog is the only panel role; alertdialog is
not a selection-panel variant.

Composition uses `aria-activedescendant` exclusively. With an available
SearchInput, DOM focus stays in the input while arrows navigate options. Without
one, the List is the tab stop and retains DOM focus, including when empty.
Enter activates the active option; Space also activates it when the listbox,
not the input, has focus. Removing an option updates the active descendant without
moving DOM focus. A disabled, hidden, or inert input yields control to the List.
The configured SelectPanel and its private focus-management override are unchanged.

Parts composed from another Primer component retain that component's identifier
(Heading, ActionList, TextInput, IconButton). Owned wrappers carry SelectPanel
identifiers; this avoids silently replacing another component's stable selector.

`SelectPanel.Message` retains its existing markup and does not announce itself
when `primer_react_select_panel_composable_adapter` is omitted or false. This
includes keeping the title and body as direct children and retaining an empty
title element. Enabling the flag opts into the content wrapper, automatic polite
announcements, and the compact `size="inline"` layout. Import `FeatureFlags` from
`@primer/react/experimental`:

```tsx
<FeatureFlags flags={{primer_react_select_panel_composable_adapter: true}}>
  <SelectPanel.Message size="inline" variant="warning">
    Some results could not be loaded.
  </SelectPanel.Message>
</FeatureFlags>
```

The other new composable parts do not require this flag. `SelectPanel.Loading`
provides polite status announcements in both full and inline layouts.

Configured message rendering and announcements stay on their legacy path until
the compatibility adapter is introduced, using the same default-off flag.
