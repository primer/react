import type React from 'react'
import {createContext, useContext, useId, useMemo, useRef, useState} from 'react'
import type {IconProps} from '@primer/octicons-react'
import {isElement} from 'react-is'
import {getRenderElementProps, resolveRenderProp} from '../internal/utils/renderPart'
import type {PartRenderProp} from '../internal/utils/renderPart'
import useIsomorphicLayoutEffect from '../utils/useIsomorphicLayoutEffect'
import {mergeProps} from '../utils/mergeProps'

export type SegmentValue = string | number
export type SegmentVisual = React.FunctionComponent<React.PropsWithChildren<IconProps>> | React.ReactElement
export type SegmentEvent = React.MouseEvent<HTMLElement> | React.KeyboardEvent<HTMLElement>
export type SegmentClick = React.MouseEventHandler<HTMLButtonElement | HTMLAnchorElement | HTMLLIElement>

interface SegmentOptions {
  selected?: boolean
  defaultSelected?: boolean
  value?: string | number | readonly string[]
}

export interface SegmentState {
  selected: boolean
  disabled: boolean
}

export type SegmentRenderProps = React.ComponentPropsWithRef<'button'>

type SegmentLinkProps = Pick<React.AnchorHTMLAttributes<HTMLAnchorElement>, 'href' | 'target' | 'rel'>
type SegmentTargetProps = Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'onClick'> &
  SegmentLinkProps & {onClick?: SegmentClick}

interface SegmentEntry extends SegmentOptions, SegmentLinkProps {
  kind: 'segment'
  label: string
  icon?: SegmentVisual
  disabled: boolean
  onClick?: SegmentClick
}

interface DividerEntry {
  kind: 'divider'
  className?: string
  style?: React.CSSProperties
}

export type ListEntry = (SegmentEntry | DividerEntry) & {id: string; node: HTMLLIElement}

export interface ActionEntry {
  id: string
  label: string
  icon: React.ElementType
  disabled?: boolean
  loading?: boolean
  onClick?: () => void
}

interface SegmentedControlContextValue {
  registerItem(entry: ListEntry): () => void
  registerAction(entry: ActionEntry): () => void
  select(id: string, event: SegmentEvent): void
  inlineActionTarget: HTMLDivElement | null
  actionId?: string
  renderActionInline?: boolean
  size?: 'small' | 'medium'
  selectedId?: string
  previousId?: string
  ready: boolean
  initialValue?: SegmentValue
}

export const SegmentedControlContext = createContext<SegmentedControlContextValue | null>(null)

export function isAriaDisabled(value: unknown) {
  return value === true || value === 'true'
}

export function useSegmentedControlItem(entry: SegmentEntry | DividerEntry) {
  const context = useContext(SegmentedControlContext)
  const registerItem = context?.registerItem
  const id = useId()
  const itemRef = useRef<HTMLLIElement>(null)
  useIsomorphicLayoutEffect(() => {
    const node = itemRef.current
    if (node) return registerItem?.({...entry, id, node})
  }, [registerItem, entry, id])
  return {context, id, itemRef}
}

export function useSegment({
  label,
  icon,
  disabled,
  ariaDisabled,
  selected,
  defaultSelected,
  value,
  onClick,
  as,
  render,
  linkProps,
}: SegmentOptions & {
  label: string
  icon?: SegmentVisual
  disabled?: boolean
  ariaDisabled: unknown
  onClick?: SegmentClick
  as?: React.ElementType
  render?: PartRenderProp<SegmentRenderProps, SegmentState>
  linkProps: object
}) {
  const [initialDefaultSelected] = useState(defaultSelected)
  const resolvedRender = resolveRenderProp(render)
  const element = isElement(resolvedRender) ? resolvedRender : undefined
  const targetProps = getRenderElementProps(element) as SegmentTargetProps | undefined
  const {href, target, rel} = {...(linkProps as SegmentLinkProps), ...targetProps}
  const isLink = href !== undefined || (resolvedRender === undefined ? as === 'a' : element?.type === 'a')
  const isDisabled = Boolean(disabled || isAriaDisabled(ariaDisabled))
  const targetDisabled = Boolean(targetProps?.disabled || isAriaDisabled(targetProps?.['aria-disabled']))
  const targetOnClick = targetProps?.onClick
  const entry = useMemo(
    (): SegmentEntry => ({
      kind: 'segment',
      label,
      icon,
      disabled: isDisabled || targetDisabled,
      selected,
      defaultSelected: initialDefaultSelected,
      value,
      href,
      target,
      rel,
      onClick: href === undefined ? onClick : mergeProps({onClick}, {onClick: targetOnClick}).onClick,
    }),
    [
      label,
      icon,
      isDisabled,
      targetDisabled,
      selected,
      initialDefaultSelected,
      value,
      href,
      target,
      rel,
      onClick,
      targetOnClick,
    ],
  )
  const {context, id, itemRef} = useSegmentedControlItem(entry)
  const isSelected = context?.ready
    ? context.selectedId === id
    : context?.initialValue !== undefined
      ? value === context.initialValue
      : initialDefaultSelected || selected
  const hideSeparator = isSelected || context?.previousId === id
  const props = mergeProps(
    {
      style: {
        '--separator-color': hideSeparator ? 'transparent' : 'var(--borderColor-default)',
      } as React.CSSProperties,
      onClick(event: React.MouseEvent<HTMLButtonElement>) {
        if (entry.disabled || isAriaDisabled(event.currentTarget.getAttribute('aria-disabled'))) {
          event.preventDefault()
          return
        }
        if (!event.defaultPrevented) context?.select(id, event)
      },
    },
    {onClick},
  )
  return {
    itemRef,
    isSelected,
    isLink,
    targetProps,
    props,
    state: {selected: Boolean(isSelected), disabled: entry.disabled},
  }
}
