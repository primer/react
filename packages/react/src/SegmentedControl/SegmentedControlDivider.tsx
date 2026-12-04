import React, {useMemo} from 'react'
import {useMergedRefs} from '../hooks/useMergedRefs'
import type {WithSlotMarker} from '../utils/types'
import {mergeProps} from '../utils/mergeProps'
import {useSegmentedControlItem} from './SegmentedControlContext'
import {getRenderElementProps, useSegmentedControlRender} from './SegmentedControlRender'
import type {PartProps, PolymorphicPart} from './SegmentedControlRender'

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

export type SegmentedControlDividerProps = PartProps<'li', SegmentedControlDividerOwnProps, undefined>

const SegmentedControlDivider = React.forwardRef<HTMLLIElement, SegmentedControlDividerProps>(
  function SegmentedControlDivider({as, render, ...props}, forwardedRef) {
    const {className, style} = props
    const target = getRenderElementProps(render) as SegmentedControlDividerOwnProps | undefined
    const entry = useMemo(
      () => ({kind: 'divider' as const, ...mergeProps({className, style}, target ?? {})}),
      [className, style, target],
    )
    const {itemRef} = useSegmentedControlItem(entry)
    const ref = useMergedRefs(itemRef, forwardedRef)
    return useSegmentedControlRender(
      'li',
      as,
      render,
      {'aria-hidden': true, 'data-component': 'SegmentedControl.Divider', ...props},
      undefined,
      ref,
    )
  },
) as WithSlotMarker<PolymorphicPart<'li', SegmentedControlDividerOwnProps, undefined, 'li'>>

SegmentedControlDivider.displayName = 'SegmentedControl.Divider'
SegmentedControlDivider.__SLOT__ = Symbol('SegmentedControl.Divider')

export default SegmentedControlDivider
