import type React from 'react'
import type {TextInputNonPassthroughProps} from '../../TextInput/TextInput'
import {getRenderElement, getRenderElementProps} from '../../internal/utils/renderPart'

export type LoadingSide = 'leading' | 'trailing'

export function getLoadingSide(
  loading: boolean | undefined,
  position: TextInputNonPassthroughProps['loaderPosition'],
  hasLeadingVisual: boolean,
): LoadingSide | undefined {
  if (!loading) return undefined
  if (position === 'leading' || position === 'trailing') return position
  return hasLeadingVisual ? 'leading' : 'trailing'
}

const segmentedInputTypes = ['date', 'time', 'datetime-local']

export function focusInputOnClick(target: EventTarget | null, input: HTMLElement | null) {
  // Refocusing a segmented input moves focus away from the segment that was clicked.
  if (target === input && segmentedInputTypes.includes(input?.getAttribute('type') ?? '')) return
  input?.focus()
}

const interactiveSelector = 'button, a, input, textarea, select, [contenteditable], [tabindex]'

/** Whether a click landed on a control other than the input, or in content portaled out of the group. */
export function isOtherControlClick(target: EventTarget | null, group: Element, input: Element | null) {
  if (!(target instanceof Element) || !group.contains(target)) return true
  const control = target.closest(interactiveSelector)
  return control !== null && control !== input && control !== group && group.contains(control)
}

/** Whether a click activates the FormControl label of a control that the label can't focus natively. */
export function isLabelClick(target: EventTarget | null, labelId: string, controlId: string) {
  if (!(target instanceof Element)) return false
  const label = target.closest('label')
  if (!label || label.id !== labelId || label.htmlFor !== controlId) return false
  // Controls nested in the label handle their own clicks.
  const control = target.closest(interactiveSelector)
  return !control || control === label || !label.contains(control)
}

/** The tag a part renders, or undefined when a component or render function chooses it. */
export function getIntrinsicTag(as: React.ElementType, render: unknown): string | undefined {
  const type = render === undefined ? as : getRenderElement(render)?.type
  return typeof type === 'string' ? type : undefined
}

const labelableTags = ['input', 'textarea', 'select', 'button', 'output', 'meter', 'progress']

/** Whether a `<label for>` names and focuses the element without help. */
export function isLabelable(tag: string | undefined) {
  return tag !== undefined && labelableTags.includes(tag.toLowerCase())
}

/** The length of a native control's value or a custom editor's text, including its line breaks. */
export function getInputLength(element: HTMLElement | null) {
  if (!element) return 0
  if ('value' in element) return String(element.value).length
  return getEditorText(element).length
}

const blockTags = new Set(
  'ARTICLE BLOCKQUOTE DIV FIGURE H1 H2 H3 H4 H5 H6 HR LI OL P PRE SECTION TABLE TR UL'.split(' '),
)

/** An editor's text as the user sees it: blocks are lines, a `<br>` that ends a block only keeps an empty line open, and `aria-hidden` widgets such as placeholders are skipped. */
function getEditorText(node: Node, endsLine = true): string {
  let text = ''
  let previous: {block: boolean; text: string} | undefined
  for (const child of node.childNodes) {
    if (isHidden(child)) continue
    const block = blockTags.has(child.nodeName)
    const childText = getNodeText(child, block)
    if (previous && (previous.block || (block && previous.text))) text += '\n'
    text += childText
    previous = {block, text: childText}
  }
  return endsLine && endsWithBreak(node) ? text.slice(0, -1) : text
}

function getNodeText(node: Node, block: boolean) {
  if (node.nodeName === 'BR') return '\n'
  if (node.nodeType === Node.TEXT_NODE) return node.textContent ?? ''
  return getEditorText(node, block)
}

function endsWithBreak(node: Node): boolean {
  let last = node.lastChild
  while (last && isHidden(last)) last = last.previousSibling
  if (!last || blockTags.has(last.nodeName)) return false
  return last.nodeName === 'BR' || endsWithBreak(last)
}

function isHidden(node: Node) {
  return node instanceof Element && node.getAttribute('aria-hidden') === 'true'
}

/** The value a composed input starts with. Input props, then its render element's props, replace Root props even when explicitly `undefined`, like the input's own prop merge. */
export function getInitialValue(root: InitialValueProps, input: (InitialValueProps & {render?: unknown}) | undefined) {
  const target = getRenderElementProps(getRenderElement<InitialValueProps>(input?.render))
  const {value, defaultValue} = {...root, ...input, ...target}
  return value ?? defaultValue
}

type InitialValueProps = {value?: unknown; defaultValue?: unknown}

function isEmpty(children: React.ReactNode) {
  return children === undefined || children === null || children === false || children === ''
}

type ActionTargetProps = Pick<
  React.ButtonHTMLAttributes<HTMLElement>,
  'children' | 'disabled' | 'aria-label' | 'aria-labelledby'
>

/** How a TrailingAction rendered with `as` or `render` shows its icon and tooltip. */
export function getCustomActionState({
  as,
  render,
  hasIcon,
  children,
  label,
  disabled,
}: {
  as: React.ElementType
  render: unknown
  hasIcon: boolean
  children: React.ReactNode
  label: string | undefined
  disabled: boolean | undefined
}) {
  const target = getRenderElementProps(getRenderElement<ActionTargetProps>(render))
  const renderedChildren = target && 'children' in target ? target.children : children
  // Render element props win when the part merges them, so they decide the rendered state too.
  const isDisabled = target && 'disabled' in target ? target.disabled : disabled
  // Render functions and labelled targets supply their own tooltip.
  const ownsTooltip = typeof render === 'function' || Boolean(target?.['aria-label'] ?? target?.['aria-labelledby'])
  return {
    iconOnly: hasIcon && isEmpty(renderedChildren),
    disabled: isDisabled,
    tooltip: ownsTooltip || isDisabled ? undefined : label,
    nativeButton: getIntrinsicTag(as, render) === 'button',
  }
}
