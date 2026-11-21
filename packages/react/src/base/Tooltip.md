# Tooltip

Tooltip composes the base Popover in manual mode. It can appear inside an open
action popover without dismissing it.

Use `Tooltip.Root` to connect a `Tooltip.Trigger` and `Tooltip.Popover`. Use
`render` on the trigger to supply a custom button and positioning props on the
popover to change where it appears.

`Tooltip.Root` accepts a hover `delayMs` (50 ms by default). Tabbing to the
trigger opens its tooltip immediately. Once a tooltip opens,
others in the same document open immediately while it is visible and for
300 ms after it closes. Hovering or tabbing to the trigger can open a tooltip;
focus moved by a dialog or another script does not. Activating a trigger
dismisses its tooltip.

| [APG tooltip requirement](https://www.w3.org/WAI/ARIA/apg/patterns/tooltip/) | Responsibility                                                        |
| ---------------------------------------------------------------------------- | --------------------------------------------------------------------- |
| `role="tooltip"` and the trigger's `aria-describedby`                        | Tooltip wires both and preserves existing description IDs.            |
| Open on focus or hover; dismiss on blur, pointer exit, or Escape             | Tooltip manages visibility and leaves focus on the trigger.           |
| Focusable trigger with its own accessible name                               | The consumer supplies it. The tooltip describes it, not names it.     |
| Non-interactive content                                                      | The consumer supplies descriptive content without focusable controls. |
