import type React from 'react'
import type {TooltipDirection} from '../TooltipV2'
import type {IconProps} from '@primer/octicons-react'

export type VariantType = 'default' | 'primary' | 'invisible' | 'danger' | 'link'

export type Size = 'small' | 'medium' | 'large'

export type AlignContent = 'start' | 'center'

export type NotificationIndicatorPlacement = 'button' | 'leadingVisual' | 'icon'

type ButtonNotificationIndicatorPlacement = Exclude<NotificationIndicatorPlacement, 'icon'>
type IconButtonNotificationIndicatorPlacement = Exclude<NotificationIndicatorPlacement, 'leadingVisual'>

type ButtonA11yProps =
  | {'aria-label': string; 'aria-labelledby'?: undefined}
  | {'aria-label'?: undefined; 'aria-labelledby': string}

export type ButtonBaseProps = {
  /**
   * Determines the styles on a button, one of 'default' | 'primary' | 'invisible' | 'danger' | 'link'
   */
  variant?: VariantType
  /**
   * Size of the button and fontSize of the text in the button
   */
  size?: Size
  /**
   * Disables a button. Avoid disabling buttons because it will make them inaccessible to users
   * who rely on keyboard navigation. Buttons that are disabled cannot be clicked, selected, or navigated through.
   */
  disabled?: boolean
  /**
   * Allow a button to fill its container horizontally
   */
  block?: boolean
  /**
   * Specify whether the button is in a loading state. While loading, a spinner replaces the
   * button's content and the button automatically announces its loading state to screen readers
   * through a visually hidden live region. Do not add a separate `aria-live` loading message for
   * the button, as that would cause a duplicate announcement.
   */
  loading?: boolean
  /**
   * The text announced to screen readers through the built-in visually hidden live region when the
   * button enters its loading state. Requires `loading` to be true.
   * @default 'Loading'
   */
  loadingAnnouncement?: string
  /*
   * Whether the button looks visually disabled, but can still accept all the same
   * interactions as an enabled button.
   */
  inactive?: boolean
  /**
   * Whether the button label should wrap to multiple lines if it is longer than the button width
   */
  labelWrap?: boolean
} & React.ButtonHTMLAttributes<HTMLButtonElement>

export type ButtonProps = {
  /**
   * Content alignment for when visuals are present
   */
  alignContent?: AlignContent

  /**
   * The icon for the IconButton
   */
  icon?: React.ReactNode | React.ComponentType<IconProps> | React.ExoticComponent<IconProps>

  /**
   * The leading visual which comes before the button content. Standard Octicons
   * default to 14px in small buttons; explicit sizes and custom visuals are preserved.
   */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  leadingVisual?: React.ElementType | React.ReactElement<any> | null

  /**
   * The trailing visual which comes after the button content. Standard Octicons
   * default to 14px in small buttons; explicit sizes and custom visuals are preserved.
   */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  trailingVisual?: React.ElementType | React.ReactElement<any> | null

  /**
   * Trailing action which comes after the trailing visual and is always the last element
   * in the button
   */
  trailingAction?: React.ElementType | null

  children?: React.ReactNode

  count?: number | string

  /**
   * Displays a visual indicator for new activity on the button boundary or leading visual.
   * The `leadingVisual` placement requires the `leadingVisual` prop. Consumers are responsible
   * for communicating the indicator's meaning through an accessible label or description.
   */
  notificationIndicator?: ButtonNotificationIndicatorPlacement
} & ButtonBaseProps

export type IconButtonProps = ButtonA11yProps & {
  icon: React.ReactNode | React.ComponentType<IconProps> | React.ExoticComponent<IconProps>
  /**
   * Displays a visual indicator for new activity on the button boundary or icon. Consumers are
   * responsible for communicating the indicator's meaning through an accessible label or description.
   */
  notificationIndicator?: IconButtonNotificationIndicatorPlacement
  unsafeDisableTooltip?: boolean
  description?: string
  tooltipDirection?: TooltipDirection
  /** @deprecated Use `keybindingHint` instead. */
  keyshortcuts?: string
  keybindingHint?: string | string[]
} & Omit<ButtonBaseProps, 'aria-label' | 'aria-labelledby'>

// adopted from React.AnchorHTMLAttributes
export type LinkButtonProps = {
  download?: string
  href?: string
  hrefLang?: string
  media?: string
  ping?: string
  rel?: string
  target?: string
  type?: string
  referrerPolicy?: React.AnchorHTMLAttributes<HTMLAnchorElement>['referrerPolicy']
}
