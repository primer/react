import {AlertFillIcon, AlertIcon, CheckCircleFillIcon, CheckCircleIcon, InfoIcon} from '@primer/octicons-react'
import {clsx} from 'clsx'
import type React from 'react'
import {forwardRef} from 'react'
import {isValidElementType} from 'react-is'
import classes from './InlineMessage.module.css'
type MessageVariant = 'critical' | 'success' | 'unavailable' | 'warning'

export type InlineMessageProps = React.ComponentPropsWithoutRef<'div'> & {
  /**
   * Specify the size of the InlineMessage
   *
   * @default 'medium'
   */
  size?: 'small' | 'medium'

  /**
   * Specify the type of the InlineMessage
   */
  variant?: MessageVariant

  /**
   * A custom leading visual (icon or other element) to display instead of the default variant icon.
   */
  leadingVisual?: React.ElementType | React.ReactNode
}

const icons: Record<MessageVariant, React.ReactNode> = {
  warning: <AlertIcon className={classes.InlineMessageIcon} />,
  critical: <AlertIcon className={classes.InlineMessageIcon} />,
  success: <CheckCircleIcon className={classes.InlineMessageIcon} />,
  unavailable: <AlertIcon className={classes.InlineMessageIcon} />,
}

const smallIcons: Record<MessageVariant, React.ReactNode> = {
  warning: <AlertFillIcon className={classes.InlineMessageIcon} size={12} />,
  critical: <AlertFillIcon className={classes.InlineMessageIcon} size={12} />,
  success: <CheckCircleFillIcon className={classes.InlineMessageIcon} size={12} />,
  unavailable: <AlertFillIcon className={classes.InlineMessageIcon} size={12} />,
}

export const InlineMessage = forwardRef<HTMLDivElement, InlineMessageProps>(function InlineMessage(
  {children, className, size = 'medium', variant, leadingVisual: LeadingVisual, ...rest},
  ref,
) {
  let icon: React.ReactNode

  if (LeadingVisual !== undefined) {
    if (typeof LeadingVisual !== 'string' && isValidElementType(LeadingVisual)) {
      icon = <LeadingVisual className={classes.InlineMessageIcon} />
    } else {
      icon = LeadingVisual
    }
  } else if (variant) {
    // Use default icon based on variant and size
    icon = size === 'small' ? smallIcons[variant] : icons[variant]
  } else {
    icon = <InfoIcon className={classes.InlineMessageIcon} />
  }

  return (
    <div
      {...rest}
      ref={ref}
      className={clsx(className, classes.InlineMessage)}
      data-size={size}
      data-variant={variant ?? undefined}
      data-component="InlineMessage"
    >
      {icon}
      {children}
    </div>
  )
})
