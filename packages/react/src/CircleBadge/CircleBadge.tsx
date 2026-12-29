import Octicon from '../Octicon'
import isNumeric from '../utils/isNumeric'
import type {ComponentProps} from '../utils/types'

import styles from './CircleBadge.module.css'
import type {OcticonProps} from '../Octicon'
import {clsx} from 'clsx'

const variantSizes = {
  small: 56,
  medium: 96,
  large: 128,
}

export type CircleBadgeProps<As extends React.ElementType> = {
  /**
   * Styles the badge to `display: inline`
   * @default false
   */
  inline?: boolean
  /**
   * Creates a smaller or larger badge. Has no effect if the `size` prop is set
   * @default 'medium'
   */
  variant?: keyof typeof variantSizes
  /** Sets the size of the badge in pixels. Overrides the `variant` prop when set */
  size?: number
  /**
   * The element or component to render the badge as.
   * @default 'div'
   */
  as?: As
  /** Class name for custom styling */
  className?: string
} & React.ComponentPropsWithRef<React.ElementType extends As ? 'a' : As>

const sizeStyles = ({size, variant = 'medium'}: CircleBadgeProps<React.ElementType>) => {
  const calc = isNumeric(size) ? size : variantSizes[variant]
  return {
    width: calc,
    height: calc,
  }
}

const CircleBadge = <As extends React.ElementType>({as: Component = 'div', inline, ...props}: CircleBadgeProps<As>) => (
  <Component
    {...props}
    data-component="CircleBadge"
    className={clsx(styles.CircleBadge, props.className)}
    data-inline={inline ? '' : undefined}
    style={sizeStyles(props)}
  />
)

const CircleBadgeIcon = (props: OcticonProps) => (
  <Octicon {...props} data-component="CircleBadge.Icon" className={clsx(styles.CircleBadgeIcon, props.className)} />
)

CircleBadgeIcon.displayName = 'CircleBadge.Icon'

export type CircleBadgeIconProps = ComponentProps<typeof CircleBadgeIcon>

/**
 * @deprecated This component is deprecated.
 * Replace component with specific icon imports from `@primer/octicons-react` and customized styling.
 */
export default Object.assign(CircleBadge, {Icon: CircleBadgeIcon})
