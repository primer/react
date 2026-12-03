import type {ButtonHTMLAttributes} from 'react'
import React from 'react'
import type {IconProps} from '@primer/octicons-react'
import {isElement} from 'react-is'
import type {TooltipDirection} from '../TooltipV2'
import classes from './SegmentedControl.module.css'
import {clsx} from 'clsx'
import {Tooltip} from '../TooltipV2'
import type {WithSlotMarker} from '../utils/types'

export type SegmentedControlIconButtonProps = {
  /**
   * Accessible label for the button. It is also shown in the tooltip unless `description` is set.
   */
  'aria-label': string
  /** The icon that represents the segmented control item */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  icon: React.FunctionComponent<React.PropsWithChildren<IconProps>> | React.ReactElement<any>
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
} & ButtonHTMLAttributes<HTMLButtonElement | HTMLLIElement>

export const SegmentedControlIconButton = React.forwardRef<
  HTMLButtonElement,
  React.PropsWithChildren<SegmentedControlIconButtonProps>
>(function SegmentedControlIconButton(
  {'aria-label': ariaLabel, icon: Icon, selected, className, description, tooltipDirection, disabled, ...props},
  forwardedRef,
) {
  const {'aria-disabled': ariaDisabled, ...rest} = props

  return (
    <li
      className={clsx(classes.Item, className)}
      data-selected={selected || undefined}
      data-component="SegmentedControl.IconButton"
    >
      <Tooltip
        ref={forwardedRef}
        type={description ? undefined : 'label'}
        text={description ? description : ariaLabel}
        direction={tooltipDirection}
      >
        <button
          type="button"
          aria-pressed={selected}
          // If description is provided, we will use the tooltip to describe the button, so we need to keep the aria-label to label the button.
          aria-label={description ? ariaLabel : undefined}
          aria-disabled={disabled || ariaDisabled || undefined}
          className={clsx(classes.Button, classes.IconButton)}
          {...rest}
        >
          <span className={clsx(classes.Content, 'segmentedControl-content')}>{isElement(Icon) ? Icon : <Icon />}</span>
        </button>
      </Tooltip>
    </li>
  )
}) as WithSlotMarker<
  React.ForwardRefExoticComponent<
    React.PropsWithChildren<SegmentedControlIconButtonProps> & React.RefAttributes<HTMLButtonElement>
  >
>

SegmentedControlIconButton.__SLOT__ = Symbol('SegmentedControl.IconButton')

export default SegmentedControlIconButton
