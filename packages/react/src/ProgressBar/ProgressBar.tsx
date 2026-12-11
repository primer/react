import React, {forwardRef} from 'react'
import {clsx} from 'clsx'
import classes from './ProgressBar.module.css'

type ProgressProp = {
  /** Class name for custom styling */
  className?: string
  /**
   * Used to set the size of the green bar
   * @default 0
   */
  progress?: string | number
  /**
   * Set the progress bar color
   * @default 'success.emphasis'
   */
  bg?: string
}

type StyledProgressContainerProps = {
  /**
   * Styles the progress bar inline
   * @default false
   */
  inline?: boolean
  /**
   * Controls the height of the progress bar. If omitted, height is set to the default height.
   * @default 'default'
   */
  barSize?: 'small' | 'default' | 'large'
  /** Whether the filled in area(s) of the progress bar will be animated or not */
  animated?: boolean
}

export type ProgressBarItemProps = React.HTMLAttributes<HTMLSpanElement> & {
  'aria-label'?: string
  className?: string
} & ProgressProp

export const Item = forwardRef<HTMLSpanElement, ProgressBarItemProps>(
  (
    {
      progress,
      'aria-label': ariaLabel,
      'aria-valuenow': ariaValueNow,
      'aria-valuemin': ariaValueMin,
      'aria-valuemax': ariaValueMax,
      'aria-valuetext': ariaValueText,
      className,
      style,
      bg,
      ...rest
    },
    forwardRef,
  ) => {
    const progressAsNumber = typeof progress === 'string' ? parseInt(progress, 10) : progress

    const ariaValueMinValue = ariaValueMin ?? 0
    const ariaValueMaxValue = ariaValueMax ?? 100

    const ariaAttributes = {
      'aria-valuenow':
        ariaValueNow ??
        (progressAsNumber !== undefined && progressAsNumber >= 0
          ? Math.round(ariaValueMinValue + (progressAsNumber / 100) * (ariaValueMaxValue - ariaValueMinValue))
          : 0),
      'aria-valuemin': ariaValueMinValue,
      'aria-valuemax': ariaValueMaxValue,
      'aria-valuetext': ariaValueText,
    }

    const progressBarWidth = '--progress-width'
    const progressBarBg = '--progress-bg'
    const styles: {[key: string]: string} = {}

    const bgType = bg && bg.split('.')
    styles[progressBarWidth] = progress ? `${progress}%` : '0%'
    styles[progressBarBg] =
      (bgType && `var(--bgColor-${bgType[0]}-${bgType[1] || 'emphasis'})`) || 'var(--bgColor-success-emphasis)'

    return (
      <span
        data-component="ProgressBar.Item"
        className={clsx(className, classes.ProgressBarItem)}
        {...rest}
        role="progressbar"
        aria-label={ariaLabel}
        ref={forwardRef}
        style={{...styles, ...style}}
        {...ariaAttributes}
      />
    )
  },
)

Item.displayName = 'ProgressBar.Item'

export type ProgressBarProps = React.HTMLAttributes<HTMLSpanElement> & {
  bg?: string
  className?: string
} & StyledProgressContainerProps &
  ProgressProp

export const ProgressBar = forwardRef<HTMLSpanElement, ProgressBarProps>(
  (
    {
      animated,
      progress,
      bg = 'success.emphasis',
      barSize = 'default',
      children,
      'aria-label': ariaLabel,
      'aria-valuenow': ariaValueNow,
      'aria-valuemin': ariaValueMin,
      'aria-valuemax': ariaValueMax,
      'aria-valuetext': ariaValueText,
      className,
      inline,
      ...rest
    }: ProgressBarProps,
    forwardRef,
  ) => {
    if (children && progress) {
      throw new Error('You should pass `progress` or children, not both.')
    }

    // Get the number of non-empty nodes passed as children, this will exclude
    // booleans, null, and undefined
    const validChildren = React.Children.toArray(children).length

    return (
      <span
        ref={forwardRef}
        data-component="ProgressBar"
        className={clsx(className, classes.ProgressBarContainer)}
        data-progress-display={inline ? 'inline' : 'block'}
        data-progress-bar-size={barSize}
        {...rest}
      >
        {validChildren ? (
          children
        ) : (
          <Item
            data-animated={animated}
            progress={progress}
            aria-label={ariaLabel}
            aria-valuenow={ariaValueNow}
            aria-valuemin={ariaValueMin}
            aria-valuemax={ariaValueMax}
            aria-valuetext={ariaValueText}
            bg={bg}
          />
        )}
      </span>
    )
  },
)

ProgressBar.displayName = 'ProgressBar'
