import React from 'react'
import type {AriaRole} from '../utils/types'
import type {PolymorphicProps} from '../utils/modern-polymorphic'

// need to explicitly omit `onSelect` from native HTML <li> attributes to avoid collision
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type ExcludeSelectEventHandler<T> = T extends any ? Omit<T, 'onSelect'> : never

export type ActionListItemProps<As extends React.ElementType = 'li'> = ExcludeSelectEventHandler<
  PolymorphicProps<As, 'li'>
> & {
  /**
   * Primary content for an Item. Can include `ActionList.LeadingVisual`, `ActionList.Description`, and `ActionList.TrailingVisual`.
   */
  children?: React.ReactNode
  /**
   * Callback that is called when the item is selected using either the mouse or keyboard. `event.preventDefault()` will prevent a menu from closing when within an `<ActionMenu />`.
   * This is not called for disabled or inactive items.
   */
  onSelect?: (event: React.MouseEvent<HTMLElement> | React.KeyboardEvent<HTMLElement>) => void
  /**
   * Whether selecting the item closes an enclosing `<ActionMenu />`. Defaults to `true`. With the
   * `primer_react_consumer_first_select_handlers` feature flag on, defaults to `false` when the item has both
   * `onClick` and `aria-haspopup`, such as an item that anchors a nested picker.
   */
  closeOnSelect?: boolean
  /**
   * Indicate whether the item is selected. Only applies to items that can be selected.
   */
  selected?: boolean
  /**
   * Indicate whether the item is active. There should never be more than one active item.
   *
   * @default false
   */
  active?: boolean
  /**
   * Style variations associated with various `Item` types.
   *
   * - `"default"` - An action `Item`.
   * - `"danger"` - A destructive action `Item`.
   *
   * @default 'default'
   */
  variant?: 'default' | 'danger'
  /**
   * The block size of the item. The `small` size also uses small body text.
   *
   * @default 'medium'
   */
  size?: 'small' | 'medium' | 'large'
  /**
   * Items that are disabled can not be clicked, selected, or navigated through.
   *
   * @default false
   */
  disabled?: boolean
  /**
   * The ARIA role describing the function of `Item` component. `option` is a common value.
   */
  role?: AriaRole
  /**
   * id to attach to the root element of the Item
   */
  id?: string
  /**
   * Text describing why the item is inactive, such as when its usual functionality is unavailable due to a system error.
   * In an `ActionList`, an alert icon replaces the leading visual (or the trailing visual when there is no leading visual) and shows this text in a tooltip. In menus and listboxes, such as `ActionMenu`, the text appears below the item's title or description instead.
   */
  inactiveText?: string
  /**
   * Whether the item is loading.
   */
  loading?: boolean
  /**
   * Private API for use internally only. Used by LinkItem to wrap contents in an anchor
   * @internal
   */
  _PrivateItemWrapper?: React.FC<React.PropsWithChildren<MenuItemProps>>
  /**
   * Private API for use internally only. Adds a tooltip to the interactive item.
   * @internal
   */
  _PrivateTooltipText?: string
  /**
   * Class name applied to the item's root element.
   */
  className?: string
  /**
   * Has no effect on `ActionList.Item`. Accepted so item objects from `FilteredActionList` and `SelectPanel` can be spread onto it.
   *
   * @private
   */
  groupId?: string
  /**
   * Has no effect on `ActionList.Item`. Accepted so item objects from `FilteredActionList` and `SelectPanel` can be spread onto it.
   *
   * @private
   */
  renderItem?: (item: React.FC<React.PropsWithChildren<MenuItemProps>>) => React.ReactNode
  /**
   * Has no effect on `ActionList.Item`. Accepted so item objects from `FilteredActionList` and `SelectPanel` can be spread onto it.
   *
   * @private
   */
  handleAddItem?: (item: React.FC<React.PropsWithChildren<MenuItemProps>>) => void
  /**
   * Has no effect on `ActionList.Item`. Use `ActionList.LinkItem` to render a link.
   *
   * @deprecated `as` prop has no effect on `ActionList.Item`, only `ActionList.LinkItem`
   */
  as?: As
}

type MenuItemProps = {
  onClick?: (event: React.MouseEvent<HTMLElement>) => void
  onKeyPress?: (event: React.KeyboardEvent<HTMLElement>) => void
  'aria-disabled'?: boolean
  tabIndex?: number
  'aria-labelledby'?: string
  'aria-describedby'?: string
  role?: string
  className?: string
}

export type ItemContext = Pick<ActionListItemProps<React.ElementType>, 'variant' | 'disabled' | 'size'> & {
  inlineDescriptionId?: string
  blockDescriptionId?: string
  trailingVisualId?: string
  inactive?: boolean
  setTruncatedText?: (text: string | undefined) => void
}

export const ItemContext = React.createContext<ItemContext>({})

export const getVariantStyles = (
  variant: ActionListItemProps<React.ElementType>['variant'],
  disabled: ActionListItemProps<React.ElementType>['disabled'],
  inactive?: boolean,
) => {
  if (disabled) {
    return {
      color: 'primer.fg.disabled',
      iconColor: 'primer.fg.disabled',
      annotationColor: 'primer.fg.disabled',
    }
  }

  if (inactive) {
    return {
      color: 'fg.muted',
      iconColor: 'fg.muted',
      annotationColor: 'fg.muted',
    }
  }

  switch (variant) {
    case 'danger':
      return {
        color: 'danger.fg',
        iconColor: 'danger.fg',
        annotationColor: 'fg.muted',
        hoverColor: 'actionListItem.danger.hoverText',
      }
    default:
      return {
        color: 'fg.default',
        iconColor: 'fg.muted',
        annotationColor: 'fg.muted',
        hoverColor: 'fg.default',
      }
  }
}

export const TEXT_ROW_HEIGHT = '20px' // custom value off the scale

export type ActionListProps<As extends React.ElementType = 'ul'> = PolymorphicProps<
  As,
  'ul',
  React.PropsWithChildren<{
    /**
     * `inset` children are offset vertically and horizontally from the list edges. `horizontal-inset` children are offset horizontally only, and `full` children are flush with the list edges.
     *
     * @default 'inset'
     */
    variant?: 'inset' | 'horizontal-inset' | 'full'
    /**
     * Whether multiple Items or a single Item can be selected.
     */
    selectionVariant?: 'single' | 'radio' | 'multiple'
    /**
     * Display a divider above each `Item` in this `List` when it does not follow a `Header` or `Divider`.
     *
     * @default false
     */
    showDividers?: boolean
    /**
     * The ARIA role describing the function of `List` component. `listbox` or `menu` are common values.
     */
    role?: AriaRole
    /**
     * Disables the focus zone for the list if applicable. Focus zone is enabled by default for `menu` and `listbox` roles, or components such as `ActionMenu` and `SelectPanel`.
     *
     * @default false
     */
    disableFocusZone?: boolean
    /**
     * Class name applied to the list element.
     */
    className?: string
    /**
     * Disable the gap between items when this `ActionList` is rendered in a `NavList`.
     *
     * @default false
     */
    disableItemGap?: boolean
  }>
>

type ContextProps = Pick<
  ActionListProps<React.ElementType>,
  'variant' | 'selectionVariant' | 'showDividers' | 'role'
> & {
  headingId?: string
}

export const ListContext = React.createContext<ContextProps>({})
