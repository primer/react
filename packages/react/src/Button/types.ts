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
  | {
      /**
       * Use an aria label to describe the functionality of the button. Please refer to [our guidance on alt text](https://primer.style/guides/accessibility/alternative-text-for-images) for tips on writing good alternative text.
       */
      'aria-label': string
      /**
       * The id of an element that labels the button. Use instead of `aria-label` when a visible label exists.
       */
      'aria-labelledby'?: undefined
    }
  | {
      /**
       * Use an aria label to describe the functionality of the button. Please refer to [our guidance on alt text](https://primer.style/guides/accessibility/alternative-text-for-images) for tips on writing good alternative text.
       */
      'aria-label'?: undefined
      /**
       * The id of an element that labels the button. Use instead of `aria-label` when a visible label exists.
       */
      'aria-labelledby': string
    }

export type ButtonBaseProps = {
  /**
   * Change the visual style of the button.
   *
   * @default 'default'
   */
  variant?: VariantType
  /**
   * Size of the button and fontSize of the text in the button
   *
   * @default 'medium'
   */
  size?: Size
  /**
   * Disables a button. Avoid disabling buttons because it will make them inaccessible to users
   * who rely on keyboard navigation. Buttons that are disabled cannot be clicked, selected, or navigated through.
   */
  disabled?: boolean
  /**
   * Allow a button to fill its container horizontally
   *
   * @default false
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
  /**
   * Whether the button looks visually disabled, but can still accept all the same interactions as an enabled button.
   * This is intended to be used when a system error such as an outage prevents the button from performing its usual action.
   * Inactive styles are slightly different from disabled styles because inactive buttons need to have an accessible color contrast ratio. This is because inactive buttons can have tooltips or perform an action such as opening a dialog explaining why it's inactive.
   * If both `disabled` and `inactive` are true, `disabled` takes precedence.
   */
  inactive?: boolean
  /**
   * Whether the button label should wrap to multiple lines if it is longer than the button width
   *
   * @default false
   */
  labelWrap?: boolean
} & React.ButtonHTMLAttributes<HTMLButtonElement>

export type ButtonProps = {
  /**
   * Content alignment for when visuals are present
   *
   * @default 'center'
   */
  alignContent?: AlignContent

  /**
   * The icon for the IconButton
   */
  icon?: React.ReactNode | React.ComponentType<IconProps> | React.ExoticComponent<IconProps>

  /**
   * The leading visual which comes before the button content
   */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  leadingVisual?: React.ElementType | React.ReactElement<any> | null

  /**
   * The trailing visual which comes after the button content
   */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  trailingVisual?: React.ElementType | React.ReactElement<any> | null

  /**
   * Trailing action which comes after the trailing visual and is always the last element
   * in the button
   */
  trailingAction?: React.ElementType | null

  /**
   * The content of the button.
   */
  children?: React.ReactNode

  /**
   * For counter buttons, the number to display.
   */
  count?: number | string

  /**
   * Displays a visual indicator for new activity on the button boundary or leading visual.
   * The `leadingVisual` placement requires the `leadingVisual` prop. Consumers are responsible
   * for communicating the indicator's meaning through an accessible label or description.
   */
  notificationIndicator?: ButtonNotificationIndicatorPlacement
} & ButtonBaseProps

export type IconButtonProps = ButtonA11yProps & {
  /**
   * Provide an icon component or React node. It will be placed in the center of the button. Use a React element when passing an icon from a Server Component.
   */
  icon: React.ReactNode | React.ComponentType<IconProps> | React.ExoticComponent<IconProps>
  /**
   * Displays a visual indicator for new activity on the button boundary or icon. Consumers are
   * responsible for communicating the indicator's meaning through an accessible label or description.
   */
  notificationIndicator?: IconButtonNotificationIndicatorPlacement
  /**
   * Disables the tooltip that IconButton renders by default. This is a temporary escape hatch until the default tooltip is fully rolled out.
   *
   * @default false
   */
  unsafeDisableTooltip?: boolean
  /**
   * Supplementary description shown in the tooltip. When set, the tooltip describes the button and `aria-label` labels it.
   */
  description?: string
  /**
   * The direction of the tooltip.
   *
   * @default 's'
   */
  tooltipDirection?: TooltipDirection
  /**
   * Keyboard shortcut shown in the tooltip.
   *
   * @deprecated Use `keybindingHint` instead.
   */
  keyshortcuts?: string
  /**
   * Optional keybinding hint to show in the tooltip for this button. Pass a string for a single shortcut or an array of strings to show multiple shortcuts joined with "or". See the `KeybindingHint` component documentation for the correct format. Has no effect if tooltip is overridden or disabled. Does **not** bind any keybindings for this button - this is only for visual hints.
   */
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
