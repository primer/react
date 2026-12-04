import React from 'react'
import {isElement} from 'react-is'
import type {TooltipDirection} from '../TooltipV2'
import classes from './SegmentedControl.module.css'
import {clsx} from 'clsx'
import {Tooltip} from '../TooltipV2'
import type {WithSlotMarker} from '../utils/types'
import {mergeProps} from '../utils/mergeProps'
import {useSegment} from './SegmentedControlContext'
import type {SegmentClick, SegmentState, SegmentVisual} from './SegmentedControlContext'
import {getRenderElementProps, useSegmentedControlRender} from './SegmentedControlRender'
import type {PartProps, PolymorphicPart} from './SegmentedControlRender'

export interface SegmentedControlIconButtonOwnProps {
  /**
   * Accessible label for the button. It is also shown in the tooltip unless `description` is set.
   */
  'aria-label': string
  /** The icon that represents the segmented control item */
  icon: SegmentVisual
  /** Whether the segment is selected. This is used for controlled SegmentedControls, and needs to be updated using the onChange handler on SegmentedControl. */
  selected?: boolean
  /** Whether the segment is selected. This is used for uncontrolled SegmentedControls to pick one SegmentedControlButton that is selected on the initial render. */
  defaultSelected?: boolean
  /** Supplementary description that renders inside tooltip in place of the label.*/
  description?: string
  /**
   * The direction for the tooltip.
   *
   * @default 's'
   */
  tooltipDirection?: TooltipDirection
  /** Whether the button is disabled. */
  disabled?: boolean
  /** Identifies this segment when the control uses value-based selection. */
  value?: React.ButtonHTMLAttributes<HTMLButtonElement>['value']
}

export type SegmentedControlIconButtonProps = PartProps<
  'button',
  SegmentedControlIconButtonOwnProps & {onClick?: SegmentClick},
  SegmentState
>

export const SegmentedControlIconButton = React.forwardRef<HTMLButtonElement, SegmentedControlIconButtonProps>(
  function SegmentedControlIconButton(
    {
      as,
      render,
      children: _children,
      'aria-label': ariaLabel,
      icon: Icon,
      selected,
      className,
      description,
      tooltipDirection,
      disabled,
      defaultSelected,
      value,
      onClick,
      'aria-disabled': ariaDisabled,
      ...rest
    },
    ref,
  ) {
    const {itemRef, isSelected, props, state} = useSegment({
      label: ariaLabel,
      icon: Icon,
      selected,
      defaultSelected,
      value,
      disabled,
      ariaDisabled,
      onClick,
      render,
    })
    const isLink = (as as React.ElementType) === 'a' || (React.isValidElement(render) && render.type === 'a')
    const targetProps = getRenderElementProps(render)
    const hasCustomLabel =
      targetProps?.['aria-label'] !== undefined ||
      targetProps?.['aria-labelledby'] !== undefined ||
      rest['aria-labelledby'] !== undefined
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
          'aria-label': description ? ariaLabel : undefined,
          'aria-disabled': disabled || ariaDisabled || undefined,
          'data-selected': isSelected ? '' : undefined,
          className: clsx(classes.Button, classes.IconButton),
          value: isLink ? undefined : value,
          children: (
            <span className={clsx(classes.Content, 'segmentedControl-content')}>
              {isElement(Icon) ? Icon : <Icon />}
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
        className={clsx(classes.Item, className)}
        data-selected={isSelected || undefined}
        data-component="SegmentedControl.IconButton"
      >
        <Tooltip
          type={description || hasCustomLabel ? 'description' : 'label'}
          text={description ? description : ariaLabel}
          direction={tooltipDirection}
        >
          {control}
        </Tooltip>
      </li>
    )
  },
) as WithSlotMarker<
  PolymorphicPart<'button', SegmentedControlIconButtonOwnProps, SegmentState, 'button' | 'a', {onClick?: SegmentClick}>
>

SegmentedControlIconButton.__SLOT__ = Symbol('SegmentedControl.IconButton')

export default SegmentedControlIconButton
