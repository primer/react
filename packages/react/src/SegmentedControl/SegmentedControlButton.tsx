import React from 'react'
import {isElement} from 'react-is'

import classes from './SegmentedControl.module.css'
import {clsx} from 'clsx'
import CounterLabel from '../CounterLabel'
import {RenderPart} from '../internal/components/RenderPart'
import type {PolymorphicRenderComponent, PolymorphicRenderProps} from '../internal/utils/renderPart'
import type {WithSlotMarker} from '../utils/types'
import {mergeProps} from '../utils/mergeProps'
import {useSegment} from './SegmentedControlContext'
import type {SegmentClick, SegmentRenderProps, SegmentState, SegmentVisual} from './SegmentedControlContext'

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
  /**
   * Applies `aria-disabled` and prevents activation without removing the button from the tab order.
   * @default false
   */
  disabled?: boolean
  /** Optional counter to display on the right side of the button */
  count?: number | string
  /** Identifies this segment when the control uses value-based selection. */
  value?: React.ButtonHTMLAttributes<HTMLButtonElement>['value']
  /** Class name(s) applied to the interactive button element inside the list item. */
  className?: string
  /**
   * Called after selection handling, for both the inline button and its responsive menu item.
   * `preventDefault()` skips later render-target handlers and prevents menu dismissal, but does not undo selection.
   */
  onClick?: SegmentClick
}

export type SegmentedControlButtonProps<As extends React.ElementType = 'button'> = PolymorphicRenderProps<
  'button',
  SegmentedControlButtonOwnProps,
  SegmentRenderProps,
  SegmentState,
  As
>

const SegmentedControlButton = React.forwardRef<HTMLButtonElement, SegmentedControlButtonProps>(
  function SegmentedControlButton(
    {
      as = 'button',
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
    const {itemRef, isSelected, isLink, props, state} = useSegment({
      label: children,
      icon: LeadingVisual,
      selected,
      defaultSelected,
      value,
      disabled,
      ariaDisabled,
      onClick,
      as,
      render,
      linkProps: rest,
    })
    const buttonProps = mergeProps(
      {
        ...props,
        type: isLink ? undefined : ('button' as const),
        'aria-pressed': isLink ? undefined : isSelected,
        'aria-current': isLink && isSelected ? true : undefined,
        'aria-disabled': disabled || ariaDisabled || undefined,
        'data-selected': isSelected ? '' : undefined,
        className: classes.Button,
        value: isLink ? undefined : value,
      },
      rest,
    )

    return (
      <li
        ref={itemRef}
        className={classes.Item}
        data-selected={isSelected ? '' : undefined}
        data-component="SegmentedControl.Button"
      >
        <RenderPart
          {...buttonProps}
          ref={ref}
          partOptions={{name: 'SegmentedControl.Button', as, render, state, dataComponent: null}}
        >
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
        </RenderPart>
      </li>
    )
  },
) as WithSlotMarker<
  PolymorphicRenderComponent<
    'button',
    SegmentedControlButtonOwnProps,
    SegmentRenderProps,
    SegmentState,
    'button' | 'a' | Exclude<React.ElementType, string>
  >
>

export default SegmentedControlButton

SegmentedControlButton.__SLOT__ = Symbol('SegmentedControl.Button')
