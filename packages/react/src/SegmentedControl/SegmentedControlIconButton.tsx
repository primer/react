import React from 'react'
import {isElement} from 'react-is'
import type {TooltipDirection} from '../TooltipV2'
import classes from './SegmentedControl.module.css'
import {clsx} from 'clsx'
import {Tooltip} from '../TooltipV2'
import {RenderPart} from '../internal/components/RenderPart'
import type {PolymorphicRenderComponent, PolymorphicRenderProps} from '../internal/utils/renderPart'
import type {WithSlotMarker} from '../utils/types'
import {mergeProps} from '../utils/mergeProps'
import {useSegment} from './SegmentedControlContext'
import type {SegmentClick, SegmentRenderProps, SegmentState, SegmentVisual} from './SegmentedControlContext'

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
  /**
   * Whether the button is disabled.
   * @default false
   */
  disabled?: boolean
  /** Identifies this segment when the control uses value-based selection. */
  value?: React.ButtonHTMLAttributes<HTMLButtonElement>['value']
  /** Class name(s) applied to the list item containing the button. */
  className?: string
  /**
   * Called after selection handling, for both the inline button and its responsive menu item.
   * `preventDefault()` skips later render-target handlers and prevents menu dismissal, but does not undo selection.
   */
  onClick?: SegmentClick
}

export type SegmentedControlIconButtonProps<As extends React.ElementType = 'button'> = PolymorphicRenderProps<
  'button',
  SegmentedControlIconButtonOwnProps,
  SegmentRenderProps,
  SegmentState,
  As
>

export const SegmentedControlIconButton = React.forwardRef<HTMLButtonElement, SegmentedControlIconButtonProps>(
  function SegmentedControlIconButton(
    {
      as = 'button',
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
    const {itemRef, isSelected, isLink, targetProps, props, state} = useSegment({
      label: ariaLabel,
      icon: Icon,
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
    const hasCustomLabel =
      targetProps?.['aria-label'] !== undefined ||
      targetProps?.['aria-labelledby'] !== undefined ||
      rest['aria-labelledby'] !== undefined
    const buttonProps = mergeProps(
      {
        ...props,
        type: isLink ? undefined : ('button' as const),
        'aria-pressed': isLink ? undefined : isSelected,
        'aria-current': isLink && isSelected ? true : undefined,
        'aria-label': description ? ariaLabel : undefined,
        'aria-disabled': disabled || ariaDisabled || undefined,
        'data-selected': isSelected ? '' : undefined,
        className: clsx(classes.Button, classes.IconButton),
        value: isLink ? undefined : value,
      },
      rest,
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
          <RenderPart
            {...buttonProps}
            ref={ref}
            partOptions={{name: 'SegmentedControl.IconButton', as, render, state, dataComponent: null}}
          >
            <span className={clsx(classes.Content, 'segmentedControl-content')}>
              {isElement(Icon) ? Icon : <Icon />}
            </span>
          </RenderPart>
        </Tooltip>
      </li>
    )
  },
) as WithSlotMarker<
  PolymorphicRenderComponent<
    'button',
    SegmentedControlIconButtonOwnProps,
    SegmentRenderProps,
    SegmentState,
    'button' | 'a' | Exclude<React.ElementType, string>
  >
>

SegmentedControlIconButton.__SLOT__ = Symbol('SegmentedControl.IconButton')

export default SegmentedControlIconButton
