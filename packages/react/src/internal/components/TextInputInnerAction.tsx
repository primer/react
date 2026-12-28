import type React from 'react'
import {forwardRef} from 'react'
import type {IconProps} from '@primer/octicons-react'
import {Button, IconButton} from '../../Button'
import {Tooltip} from '../../TooltipV2'
import type {ButtonProps} from '../../Button'
import {clsx} from 'clsx'

import styles from './TextInputInnerAction.module.css'

export type TextInputActionProps = Omit<
  React.ButtonHTMLAttributes<HTMLButtonElement>,
  'aria-label' | 'size' | 'tooltipDirection'
> & {
  /**
   * Content rendered inside the button.
   *
   * @deprecated Text input action buttons should only use icon buttons
   */
  children?: React.ReactNode
  /** Text that appears in a tooltip. If an icon is passed, this is also used as the label used by assistive technologies. */
  ['aria-label']?: string
  /**
   * Sets where the tooltip renders in relation to the button.
   *
   * @default 's'
   */
  tooltipDirection?: 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w' | 'nw'
  /** The icon to render inside the button */
  icon?: React.FunctionComponent<React.PropsWithChildren<IconProps>>
  /**
   * Determines the styles on the button.
   *
   * @default 'invisible'
   * @deprecated Text input action buttons should only use the 'invisible' button variant
   */
  variant?: ButtonProps['variant']
}

const ConditionalTooltip: React.FC<
  React.PropsWithChildren<{
    ['aria-label']?: string
    tooltipDirection?: 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w' | 'nw'
    children: React.ReactNode
  }>
> = ({'aria-label': ariaLabel, children, tooltipDirection}) => (
  <>
    {ariaLabel ? (
      <Tooltip text={ariaLabel} direction={tooltipDirection} className={styles.ConditionalTooltip}>
        {children}
      </Tooltip>
    ) : (
      children
    )}
  </>
)

const TextInputAction = forwardRef<HTMLButtonElement, TextInputActionProps>(
  (
    {
      'aria-label': ariaLabel,
      'aria-labelledby': ariaLabelledBy,
      tooltipDirection,
      children,
      icon,
      className,
      variant = 'invisible',
      ...rest
    },
    forwardedRef,
  ) => {
    const styleProps = {className: clsx(variant === 'invisible' && styles.Invisible, className)}

    if ((icon || !children) && !ariaLabel && !ariaLabelledBy) {
      // eslint-disable-next-line no-console
      console.warn(
        'Use the `aria-label` or `aria-labelledby` prop to provide an accessible label for assistive technology',
      )
    }

    const accessibleLabel = ariaLabel
      ? {'aria-label': ariaLabel}
      : ariaLabelledBy
        ? {'aria-labelledby': ariaLabelledBy}
        : {
            'aria-label': '',
          }

    return (
      <span className={clsx('TextInput-action', styles.TextInputAction)} data-component="TextInput.Action">
        {icon && !children && (ariaLabel || ariaLabelledBy) ? (
          <IconButton
            {...accessibleLabel}
            tooltipDirection={tooltipDirection ?? 's'}
            variant={variant}
            type="button"
            icon={icon}
            size="small"
            {...styleProps}
            {...rest}
            ref={forwardedRef}
          />
        ) : (
          <ConditionalTooltip aria-label={ariaLabel}>
            <Button
              variant={variant}
              type="button"
              aria-labelledby={ariaLabelledBy}
              {...styleProps}
              {...rest}
              ref={forwardedRef}
            >
              {children}
            </Button>
          </ConditionalTooltip>
        )}
      </span>
    )
  },
)

export default TextInputAction
