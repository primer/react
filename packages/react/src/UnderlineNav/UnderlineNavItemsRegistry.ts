import type {IconProps} from '@primer/octicons-react'
import {createDescendantRegistry} from '../utils/descendant-registry'

// adopted from React.AnchorHTMLAttributes
type LinkProps = {
  /**
   * Passed to the link's `download` attribute.
   */
  download?: string
  /**
   * The URL that the item navigates to. Native anchor items default to `href="#"`. When a custom component is supplied with `as`, no default `href` is added; provide the navigation props required by that component, such as `to` for React Router.
   */
  href?: string
  /**
   * Passed to the link's `hreflang` attribute.
   */
  hrefLang?: string
  /**
   * Passed to the link's `media` attribute.
   */
  media?: string
  /**
   * Passed to the link's `ping` attribute.
   */
  ping?: string
  /**
   * Passed to the link's `rel` attribute.
   */
  rel?: string
  /**
   * Passed to the link's `target` attribute.
   */
  target?: string
  /**
   * Passed to the link's `type` attribute.
   */
  type?: string
  /**
   * Passed to the link's `referrerpolicy` attribute.
   */
  referrerPolicy?: React.AnchorHTMLAttributes<HTMLAnchorElement>['referrerPolicy']
}

export type UnderlineNavItemProps = {
  /**
   * Class name applied to the item's link.
   */
  className?: string

  /**
   * Primary content for the item.
   */
  children?: React.ReactNode

  /**
   * Called when the item is selected by click, Enter, or Space. For example, a manual route binding can be done here (i.e. `navigate(href)` for React Router).
   */
  onSelect?: (event: React.MouseEvent<HTMLAnchorElement> | React.KeyboardEvent<HTMLAnchorElement>) => void

  /**
   * Set `aria-current` to `"page"` to indicate that the item represents the current page. Set `aria-current` to `"location"` to indicate that the item represents the current location on a page. For more information about `aria-current`, see [MDN](https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Attributes/aria-current).
   *
   * @default false
   */
  'aria-current'?: 'page' | 'step' | 'location' | 'date' | 'time' | 'true' | 'false' | boolean

  /**
   * The leading icon comes before item label.
   *
   * @deprecated Use the `leadingVisual` prop instead
   */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  icon?: React.FunctionComponent<IconProps> | React.ReactElement<any>

  /**
   * The leading visual comes before item label.
   */
  leadingVisual?: React.ReactElement

  /**
   * Renders `UnderlineNav.Item` as given component i.e. react-router's Link
   *
   * @default 'a'
   */
  as?: React.ElementType | 'a'

  /**
   * The number to display in the counter label.
   */
  counter?: number | string
} & LinkProps

/** Registry of currently-overflowing underline items. If an item is not overflowing, its value will be `null`. */
export const UnderlineNavItemsRegistry = createDescendantRegistry<UnderlineNavItemProps | null>()
