import React from 'react'
import {isElement} from 'react-is'

import classes from './SegmentedControl.module.css'
import {clsx} from 'clsx'
import CounterLabel from '../CounterLabel'
import type {WithSlotMarker} from '../utils/types'
import {mergeProps} from '../utils/mergeProps'
import {useSegment} from './SegmentedControlContext'
import type {SegmentClick, SegmentState, SegmentVisual} from './SegmentedControlContext'
import {useSegmentedControlRender} from './SegmentedControlRender'
import type {PartProps, PolymorphicPart} from './SegmentedControlRender'

export interface SegmentedControlButtonOwnProps {
  /** The visible label rendered in the button */
  children: string
  /** Whether the segment is selected. This is used for controlled `SegmentedControls`, and needs to be updated using the `onChange` handler on `SegmentedControl`. */
  selected?: boolean
  /** Whether the segment is selected. This is used for uncontrolled `SegmentedControls` to pick one `SegmentedControlButton` that is selected on the initial render. */
  defaultSelected?: boolean
  /** The leading visual comes before item label */
  leadingVisual?: SegmentVisual
  /**
   * The leading icon comes before item label
   *
   * @deprecated Use `leadingVisual` instead.
   */
  leadingIcon?: SegmentVisual
  /** Applies `aria-disabled` to the button. This will disable certain functionality, such as `onClick` events. */
  disabled?: boolean
  /** Optional counter to display on the right side of the button */
  count?: number | string
  /** Identifies this segment when the control uses value-based selection. */
  value?: React.ButtonHTMLAttributes<HTMLButtonElement>['value']
}

export type SegmentedControlButtonProps = PartProps<
  'button',
  SegmentedControlButtonOwnProps & {onClick?: SegmentClick},
  SegmentState
>

const SegmentedControlButton = React.forwardRef<HTMLButtonElement, SegmentedControlButtonProps>(
  function SegmentedControlButton(
    {
      as,
      render,
      children,
      leadingVisual,
      leadingIcon,
      selected,
      disabled,
      defaultSelected,
      count,
      value,
      onClick,
      'aria-disabled': ariaDisabled,
      ...rest
    },
    ref,
  ) {
    const LeadingVisual = leadingVisual ?? leadingIcon
    const {itemRef, isSelected, props, state} = useSegment({
      label: children,
      icon: LeadingVisual,
      selected,
      defaultSelected,
      value,
      disabled,
      ariaDisabled,
      onClick,
      render,
    })
    const isLink = (as as React.ElementType) === 'a' || (React.isValidElement(render) && render.type === 'a')
    const control = useSegmentedControlRender(
      'button',
      as,
      render,
      mergeProps(
        {
          ...props,
          type: isLink ? undefined : 'button',
          'aria-pressed': isLink ? undefined : isSelected,
          'aria-current': isLink && isSelected ? true : undefined,
          'aria-disabled': disabled || ariaDisabled || undefined,
          'data-selected': isSelected ? '' : undefined,
          className: classes.Button,
          value: isLink ? undefined : value,
          children: (
            <span className={clsx(classes.Content, 'segmentedControl-content')}>
              {LeadingVisual && (
                <span className={classes.LeadingIcon}>
                  {isElement(LeadingVisual) ? LeadingVisual : <LeadingVisual />}
                </span>
              )}
              <span className={clsx(classes.Text, 'segmentedControl-text')}>
                {children}
                <span aria-hidden="true" className={classes.TextSizer} data-text={children} />
              </span>
              {count !== undefined && (
                <span className={classes.Counter}>
                  <CounterLabel>{count}</CounterLabel>
                </span>
              )}
            </span>
          ),
        },
        rest,
      ),
      state,
      ref,
    )

    return (
      <li
        ref={itemRef}
        className={classes.Item}
        data-selected={isSelected ? '' : undefined}
        data-component="SegmentedControl.Button"
      >
        {control}
      </li>
    )
  },
) as WithSlotMarker<
  PolymorphicPart<'button', SegmentedControlButtonOwnProps, SegmentState, 'button' | 'a', {onClick?: SegmentClick}>
>

export default SegmentedControlButton

SegmentedControlButton.__SLOT__ = Symbol('SegmentedControl.Button')
