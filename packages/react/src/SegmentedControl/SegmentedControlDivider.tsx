import React, {useMemo} from 'react'
import {isElement} from 'react-is'
import {useMergedRefs} from '../hooks/useMergedRefs'
import {RenderPart} from '../internal/components/RenderPart'
import {
  getRenderElementProps,
  resolveRenderProp,
  type PolymorphicRenderComponent,
  type PolymorphicRenderProps,
} from '../internal/utils/renderPart'
import type {WithSlotMarker} from '../utils/types'
import {mergeProps} from '../utils/mergeProps'
import {useSegmentedControlItem} from './SegmentedControlContext'

export interface SegmentedControlDividerOwnProps {
  /**
   * Class name(s) for custom styling.
   */
  className?: string
  /**
   * Inline styles applied to the divider element.
   */
  style?: React.CSSProperties
}

type DividerRenderProps = React.ComponentPropsWithRef<'li'>

export type SegmentedControlDividerProps<As extends React.ElementType = 'li'> = PolymorphicRenderProps<
  'li',
  SegmentedControlDividerOwnProps,
  DividerRenderProps,
  undefined,
  As
>

const SegmentedControlDivider = React.forwardRef<HTMLLIElement, SegmentedControlDividerProps>(
  function SegmentedControlDivider({as = 'li', render, ...props}, forwardedRef) {
    const {className, style} = props
    const resolvedRender = resolveRenderProp(render)
    const {className: targetClassName, style: targetStyle} =
      (getRenderElementProps(isElement(resolvedRender) ? resolvedRender : undefined) as
        | SegmentedControlDividerOwnProps
        | undefined) ?? {}
    const entry = useMemo(
      () => ({
        kind: 'divider' as const,
        ...mergeProps({className, style}, {className: targetClassName, style: targetStyle}),
      }),
      [className, style, targetClassName, targetStyle],
    )
    const {itemRef} = useSegmentedControlItem(entry)
    const ref = useMergedRefs(itemRef, forwardedRef)
    return (
      <RenderPart
        aria-hidden
        {...props}
        ref={ref}
        partOptions={{name: 'SegmentedControl.Divider', as, render: resolvedRender}}
      />
    )
  },
) as WithSlotMarker<
  PolymorphicRenderComponent<
    'li',
    SegmentedControlDividerOwnProps,
    DividerRenderProps,
    undefined,
    'li' | Exclude<React.ElementType, string>
  >
>

SegmentedControlDivider.displayName = 'SegmentedControl.Divider'
SegmentedControlDivider.__SLOT__ = Symbol('SegmentedControl.Divider')

export default SegmentedControlDivider
