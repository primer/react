import React, {useRef, useState} from 'react'
import Button from './SegmentedControlButton'
import SegmentedControlIconButton from './SegmentedControlIconButton'
import Action, {SegmentedControlMenuAction} from './SegmentedControlAction'
import Divider from './SegmentedControlDivider'
import {SegmentedControlContext} from './SegmentedControlContext'
import type {SegmentClick, SegmentEvent, SegmentValue, SegmentVisual} from './SegmentedControlContext'
import {useSegmentedControlRegistry} from './useSegmentedControlRegistry'
import {ActionList} from '../ActionList'
import {ActionMenu} from '../ActionMenu'
import {useMergedRefs} from '../hooks/useMergedRefs'
import type {ResponsiveValue} from '../hooks/useResponsiveValue'
import {useSlots} from '../hooks/useSlots'
import {RenderPart} from '../internal/components/RenderPart'
import {getResponsiveAttributes} from '../internal/utils/getResponsiveAttributes'
import {
  getRenderElementProps,
  resolveRenderProp,
  type PolymorphicRenderComponent,
  type PolymorphicRenderProps,
} from '../internal/utils/renderPart'
import type {WidthOnlyViewportRangeKeys} from '../utils/types/ViewportRangeKeys'
import classes from './SegmentedControl.module.css'
import {mergeProps} from '../utils/mergeProps'
import {warning} from '../utils/warning'
import useIsomorphicLayoutEffect from '../utils/useIsomorphicLayoutEffect'
import {isElement} from 'react-is'

export interface SegmentedControlValueChangeDetails {
  value: SegmentValue
  index: number
  reason: 'item-press'
  event: SegmentEvent
  cancel(): void
}

export interface SegmentedControlRenderState {
  /** The zero-based index of the selected segment, or -1 if none is selected. */
  selectedIndex: number
  /** The selected segment's value, if it has one. */
  value: SegmentValue | undefined
}

export interface SegmentedControlOwnProps {
  /**
   * Button, IconButton, Divider, and at most one Action. Parts can be extracted into components or fragments.
   * Wrappers around list parts must not add DOM outside their list items.
   */
  children?: React.ReactNode
  /**
   * Accessible name for the control. Prefer `aria-labelledby` when there is a visible label.
   */
  'aria-label'?: string
  /**
   * The id of the visible label element that names the control
   */
  'aria-labelledby'?: string
  /**
   * The id of an element that describes the control
   */
  'aria-describedby'?: string
  /**
   * Whether the control fills the width of its parent.
   * @default false
   */
  fullWidth?: boolean | ResponsiveValue<boolean>
  /**
   * Called with the activated segment's zero-based index, excluding dividers and actions.
   * For index-based selection, use `selected` with `onChange` or `defaultSelected` for uncontrolled selection.
   */
  onChange?: (selectedIndex: number) => void
  /** The selected segment's value when selection is controlled by value. */
  value?: SegmentValue
  /** The initially selected segment's value for uncontrolled selection. */
  defaultValue?: SegmentValue
  /**
   * Called when a segment with a value is activated. Use a unique value for each segment.
   * Call `details.cancel()` to skip the selection update and `onChange` without preventing the event's default behavior.
   */
  onValueChange?: (details: SegmentedControlValueChangeDetails) => void
  /**
   * The size of the buttons.
   * @default 'medium'
   */
  size?: 'small' | 'medium'
  /**
   * Configure the control's visual treatment or responsive behavior. The dropdown is populated after hydration;
   * the server renders the list.
   *
   * @default 'default'
   */
  variant?:
    | 'default'
    | 'subtle'
    | Partial<Record<WidthOnlyViewportRangeKeys, 'hideLabels' | 'dropdown' | 'default' | 'subtle'>>
  /** Class name(s) for custom styling. */
  className?: string
}

type SegmentedControlRenderProps = React.ComponentPropsWithRef<'ul'>

type SegmentedControlDefaultProps = SegmentedControlOwnProps &
  Omit<React.ComponentPropsWithRef<'ul'>, keyof SegmentedControlOwnProps | 'as' | 'render'>

export type SegmentedControlProps<As extends React.ElementType = 'ul'> = PolymorphicRenderProps<
  'ul',
  SegmentedControlOwnProps,
  SegmentedControlRenderProps,
  SegmentedControlRenderState,
  As,
  'onChange'
>

function getValue(value: unknown): SegmentValue | undefined {
  return typeof value === 'string' || typeof value === 'number' ? value : undefined
}

function renderIcon(Icon: SegmentVisual | undefined) {
  return Icon && (isElement(Icon) ? Icon : <Icon />)
}

const Root = React.forwardRef<HTMLUListElement, SegmentedControlProps>(function SegmentedControl(
  {
    as = 'ul',
    render,
    children,
    fullWidth,
    onChange,
    onValueChange,
    value,
    defaultValue,
    size,
    variant = 'default',
    ...rest
  },
  forwardedRef,
) {
  const [list, setList] = useState<HTMLUListElement | null>(null)
  const ref = useMergedRefs(forwardedRef, setList)
  const [inlineActionTarget, setInlineActionTarget] = useState<HTMLDivElement | null>(null)
  const {items, action, registerItem, registerAction} = useSegmentedControlRegistry(list)
  const segments = items.filter(item => item.kind === 'segment')
  const segmentCount = segments.length
  const previousSegmentCount = useRef<number | null>(null)

  useIsomorphicLayoutEffect(() => {
    if (!list || previousSegmentCount.current === segmentCount) return
    const previousCount = previousSegmentCount.current
    previousSegmentCount.current = segmentCount
    if (previousCount === null) return

    list.setAttribute('data-disable-knob-transition', '')
    const frame = requestAnimationFrame(() => list.removeAttribute('data-disable-knob-transition'))
    return () => cancelAnimationFrame(frame)
  }, [list, segmentCount])

  const [internalSelection, setInternalSelection] = useState<{id: string; value?: SegmentValue}>()
  const [initialDefaultValue] = useState(defaultValue)
  const valueMode = value !== undefined || initialDefaultValue !== undefined || onValueChange !== undefined
  const uncontrolled = valueMode
    ? value === undefined
    : onChange === undefined || segments.some(segment => segment.defaultSelected !== undefined)
  const requestedValue = value ?? (internalSelection ? internalSelection.value : initialDefaultValue)
  const allExplicitlyUnselected =
    !valueMode &&
    segments.length > 0 &&
    segments.every(segment => segment.selected === false && !segment.defaultSelected)
  const fallbackSegment =
    segments.find(segment => segment.defaultSelected || segment.selected) ??
    (allExplicitlyUnselected ? undefined : segments[0])
  const selectedSegment =
    valueMode && requestedValue !== undefined
      ? (segments.find(segment => segment.value === requestedValue) ?? (uncontrolled ? fallbackSegment : undefined))
      : (uncontrolled && internalSelection && segments.find(segment => segment.id === internalSelection.id)) ||
        fallbackSegment
  const selectedIndex = selectedSegment ? segments.indexOf(selectedSegment) : -1

  function select(id: string, event: SegmentEvent) {
    const index = segments.findIndex(segment => segment.id === id)
    const defaultPrevented = () => event.defaultPrevented
    if (index < 0 || segments[index].disabled || defaultPrevented()) return

    const nextValue = getValue(segments[index].value)
    const change = {canceled: false}
    if (nextValue !== undefined) {
      onValueChange?.({
        value: nextValue,
        index,
        reason: 'item-press',
        event,
        cancel() {
          change.canceled = true
        },
      })
    }
    if (change.canceled || defaultPrevented()) return
    if (uncontrolled) setInternalSelection({id, value: nextValue})
    onChange?.(index)
  }

  const hasDropdownVariant = typeof variant === 'object' && Object.values(variant).includes('dropdown')
  const [{action: directAction}, childrenWithoutSlots] = useSlots(children, {action: Action})
  const needsGroup = hasDropdownVariant || Boolean(directAction)
  const standaloneAction = !needsGroup && Boolean(action)
  const showDropdown = hasDropdownVariant && segmentCount > 0
  const variantAttributes = getResponsiveAttributes('variant', variant)
  const actionVariantAttributes = showDropdown ? variantAttributes : undefined
  const listProps = mergeProps(
    {
      className: classes.SegmentedControl,
      'data-size': size,
      'data-dropdown-ready': showDropdown ? '' : undefined,
      'data-standalone-action': standaloneAction ? '' : undefined,
      ...getResponsiveAttributes('full-width', fullWidth),
      ...variantAttributes,
      children: childrenWithoutSlots,
    },
    rest,
  )
  const resolvedRender = resolveRenderProp(render)
  const targetProps = getRenderElementProps(isElement(resolvedRender) ? resolvedRender : undefined)
  const labels = mergeProps(listProps, targetProps ?? {})
  const ariaLabel = typeof labels['aria-label'] === 'string' ? labels['aria-label'] : undefined
  const ariaLabelledby =
    targetProps && 'aria-label' in targetProps && targetProps['aria-label'] !== undefined
      ? undefined
      : labels['aria-labelledby']
  const ariaDescribedby = typeof labels['aria-describedby'] === 'string' ? labels['aria-describedby'] : undefined
  warning(
    !ariaLabel && !ariaLabelledby,
    'Use the `aria-label` or `aria-labelledby` prop to provide an accessible label for assistive technologies',
  )

  const listContent = (
    <RenderPart
      {...listProps}
      ref={ref}
      partOptions={{
        name: 'SegmentedControl',
        as,
        render: resolvedRender,
        state: {selectedIndex, value: getValue(selectedSegment?.value)},
      }}
    />
  )
  const context = {
    registerItem,
    registerAction,
    inlineActionTarget,
    actionId: action?.id,
    size,
    select,
    selectedId: selectedSegment?.id,
    previousId: segments[selectedIndex - 1]?.id,
    ready: segmentCount > 0,
    initialValue: value ?? initialDefaultValue,
  }
  const inlineAction = directAction ? (
    <div className={classes.InlineAction} {...actionVariantAttributes}>
      <SegmentedControlContext.Provider value={{...context, renderActionInline: true}}>
        {directAction}
      </SegmentedControlContext.Provider>
    </div>
  ) : (
    action && (
      <div
        ref={setInlineActionTarget}
        className={classes.InlineAction}
        data-standalone={standaloneAction ? '' : undefined}
        {...actionVariantAttributes}
      />
    )
  )

  return (
    <SegmentedControlContext.Provider value={context}>
      {needsGroup ? (
        <div className={classes.DropdownGroup} data-size={size} {...getResponsiveAttributes('full-width', fullWidth)}>
          {showDropdown && (
            <div className={classes.DropdownContainer} {...variantAttributes}>
              <ActionMenu>
                <ActionMenu.Button
                  aria-label={ariaLabel && (selectedSegment ? `${selectedSegment.label}, ${ariaLabel}` : ariaLabel)}
                  aria-describedby={ariaDescribedby}
                  leadingVisual={renderIcon(selectedSegment?.icon)}
                >
                  {selectedSegment?.label}
                </ActionMenu.Button>
                <ActionMenu.Overlay aria-labelledby={ariaLabelledby}>
                  <ActionList selectionVariant="single">
                    {items.map(item =>
                      item.kind === 'divider' ? (
                        <ActionList.Divider key={item.id} className={item.className} style={item.style} />
                      ) : item.href !== undefined ? (
                        <ActionList.LinkItem
                          key={item.id}
                          href={item.href}
                          target={item.target}
                          rel={item.rel}
                          active={item.id === selectedSegment?.id}
                          aria-checked={item.id === selectedSegment?.id}
                          aria-disabled={item.disabled || undefined}
                          // Run before LinkItem's bubble handler dismisses the menu.
                          onClickCapture={event => {
                            if (item.disabled) event.preventDefault()
                            select(item.id, event)
                            if (!event.defaultPrevented) item.onClick?.(event)
                          }}
                          onKeyPress={event => {
                            if (event.key === ' ') {
                              event.preventDefault()
                              event.currentTarget.click()
                            }
                          }}
                        >
                          {renderIcon(item.icon)} {item.label}
                        </ActionList.LinkItem>
                      ) : (
                        <ActionList.Item
                          key={item.id}
                          selected={item.id === selectedSegment?.id}
                          disabled={item.disabled}
                          onSelect={event => {
                            select(item.id, event)
                            if (!event.defaultPrevented) item.onClick?.(event as Parameters<SegmentClick>[0])
                          }}
                        >
                          {renderIcon(item.icon)} {item.label}
                        </ActionList.Item>
                      ),
                    )}
                    {action && <SegmentedControlMenuAction {...action} />}
                  </ActionList>
                </ActionMenu.Overlay>
              </ActionMenu>
            </div>
          )}
          {listContent}
          {inlineAction}
        </div>
      ) : (
        <>
          {listContent}
          {inlineAction}
        </>
      )}
    </SegmentedControlContext.Provider>
  )
}) as PolymorphicRenderComponent<
  'ul',
  SegmentedControlOwnProps,
  SegmentedControlRenderProps,
  SegmentedControlRenderState,
  'ul' | 'ol' | Exclude<React.ElementType, string>,
  'onChange'
> & {
  (props: SegmentedControlDefaultProps): React.ReactElement | null
}

Root.displayName = 'SegmentedControl'

export const SegmentedControl: typeof Root & {
  Button: typeof Button
  IconButton: typeof SegmentedControlIconButton
  Divider: typeof Divider
  Action: typeof Action
} = Object.assign(Root, {Button, IconButton: SegmentedControlIconButton, Divider, Action})
