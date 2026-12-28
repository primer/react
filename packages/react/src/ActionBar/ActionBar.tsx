import {type RefObject, type MouseEventHandler, useContext} from 'react'
import React, {useState, useCallback, useRef, forwardRef, useMemo} from 'react'
import {isValidElementType} from 'react-is'
import {KebabHorizontalIcon} from '@primer/octicons-react'
import {ActionList, type ActionListItemProps} from '../ActionList'

import type {ButtonProps, IconButtonProps} from '../Button'
import {Button, IconButton} from '../Button'
import {ActionMenu} from '../ActionMenu'
import {useFocusZone, FocusKeys} from '../hooks/useFocusZone'
import styles from './ActionBar.module.css'
import {clsx} from 'clsx'
import {useMergedRefs} from '../hooks'
import {createDescendantRegistry} from '../utils/descendant-registry'
import {OverflowObserverProvider} from '../internal/components/OverflowObserverProvider'
import {useIsClipped} from '../internal/hooks/useOverflowObserver'
import {getNextToolbarFocusable} from '../internal/utils/getNextToolbarFocusable'

const renderIcon = (icon: IconButtonProps['icon']): React.ReactNode =>
  isValidElementType(icon) && typeof icon !== 'string' ? React.createElement(icon) : (icon as React.ReactNode)

type ChildProps =
  | {
      type: 'action'
      label: React.ReactNode
      disabled: boolean
      icon?: ActionBarIconButtonProps['icon']
      onClick: MouseEventHandler
    }
  | {type: 'divider' | 'group'}
  | {
      type: 'menu'
      label: string
      icon: ActionBarIconButtonProps['icon'] | 'none'
      items: ActionBarMenuProps['items']
      returnFocusRef?: React.RefObject<HTMLElement>
    }

const ActionBarContext = React.createContext<{
  size: Size
}>({
  size: 'medium',
})

/*
small (28px), medium (32px), large (40px)
*/
type Size = 'small' | 'medium' | 'large'

type A11yProps =
  | {
      /** When provided, a label is added to the action bar */
      'aria-label': React.AriaAttributes['aria-label']
      'aria-labelledby'?: undefined
    }
  | {
      'aria-label'?: undefined
      /**
       * When provided, uses the element with that ID as the accessible name for the ActionBar
       */
      'aria-labelledby': React.AriaAttributes['aria-labelledby']
    }

type GapScale = 'none' | 'condensed'

export type ActionBarProps = {
  /**
   * Size of the action bar
   * @default 'medium'
   * */
  size?: Size

  /** Buttons in the action bar */
  children: React.ReactNode

  /**
   * Allows ActionBar to be flush with the container
   * @default false
   * */
  flush?: boolean

  /** Custom className */
  className?: string

  /**
   * Horizontal gap scale between items. Mirrors the Stack gap scale, restricted to `none` or `condensed`.
   * @default 'condensed'
   */
  gap?: GapScale
} & A11yProps

export type ActionBarIconButtonProps = {
  /**
   * Provides a disabled state for the button. The button will remain focusable, and have `aria-disabled` applied.
   */
  disabled?: boolean
} & IconButtonProps

export type ActionBarButtonProps = {
  /**
   * Provides a disabled state for the button. The button will remain focusable, and have `aria-disabled` applied.
   */
  disabled?: boolean
} & ButtonProps

export type ActionBarMenuItemProps =
  | ({
      /**
       * Type of menu item to be rendered in the menu (action | group).
       * Defaults to 'action' if not specified.
       */
      type?: 'action'
      /**
       * Whether the menu item is disabled.
       * All interactions will be prevented if true.
       */
      disabled?: boolean
      /**
       * Leading visual rendered for the menu item.
       */
      leadingVisual?: ActionBarIconButtonProps['icon']
      /**
       * Trailing visual rendered for the menu item.
       */
      trailingVisual?: ActionBarIconButtonProps['icon'] | string
      /**
       * Label for the menu item.
       */
      label: string
      /**
       * Callback fired when the menu item is selected.
       */
      onClick?: ActionListItemProps['onSelect']
      /**
       * Nested menu items to render within a submenu.
       * If provided, the menu item will render a submenu.
       */
      items?: ActionBarMenuItemProps[]
    } & Pick<ActionListItemProps, 'variant'>)
  | {
      type: 'divider'
    }

export type ActionBarMenuProps = {
  /** Accessible label for the menu button */
  'aria-label': string
  /** Icon for the menu button */
  icon: ActionBarIconButtonProps['icon']
  /** Array of menu items to render in the menu. Each item can be an action, group, or divider. */
  items: ActionBarMenuItemProps[]
  /**
   * Icon displayed when the menu item is overflowing.
   * If 'none' is provided, no icon will be shown in the overflow menu.
   */
  overflowIcon?: ActionBarIconButtonProps['icon'] | 'none'
  /**
   * Target element to return focus to when the menu is closed.
   */
  returnFocusRef?: React.RefObject<HTMLElement>
} & IconButtonProps

const ActionBarItemsRegistry = createDescendantRegistry<ChildProps | null>()

const FOCUSABLE_ITEM_SELECTOR =
  ':is(button, a, input, [tabindex]):not(:disabled):not([data-overflowing]):not([data-more-button-inactive])'
const isFocusableItem = (element: HTMLElement) => element.matches(FOCUSABLE_ITEM_SELECTOR)

const renderMenuItem = (item: ActionBarMenuItemProps, index: number): React.ReactNode => {
  if (item.type === 'divider') {
    return <ActionList.Divider key={index} />
  }

  const {label, onClick, disabled, trailingVisual: TrailingIcon, leadingVisual: LeadingIcon, items, variant} = item

  if (items && items.length > 0) {
    return (
      <ActionMenu key={label}>
        <ActionMenu.Anchor>
          <ActionList.Item disabled={disabled} variant={variant}>
            {LeadingIcon !== undefined && LeadingIcon !== null ? (
              <ActionList.LeadingVisual>{renderIcon(LeadingIcon)}</ActionList.LeadingVisual>
            ) : null}
            {label}
            {TrailingIcon !== undefined && TrailingIcon !== null ? (
              <ActionList.TrailingVisual>
                {typeof TrailingIcon === 'string' ? <span>{TrailingIcon}</span> : renderIcon(TrailingIcon)}
              </ActionList.TrailingVisual>
            ) : null}
          </ActionList.Item>
        </ActionMenu.Anchor>
        <ActionMenu.Overlay>
          <ActionList>{items.map((subItem, subIndex) => renderMenuItem(subItem, subIndex))}</ActionList>
        </ActionMenu.Overlay>
      </ActionMenu>
    )
  }

  return (
    <ActionList.Item key={label} onSelect={onClick} disabled={disabled} variant={variant}>
      {LeadingIcon !== undefined && LeadingIcon !== null ? (
        <ActionList.LeadingVisual>{renderIcon(LeadingIcon)}</ActionList.LeadingVisual>
      ) : null}
      {label}
      {TrailingIcon !== undefined && TrailingIcon !== null ? (
        <ActionList.TrailingVisual>
          {typeof TrailingIcon === 'string' ? <span>{TrailingIcon}</span> : renderIcon(TrailingIcon)}
        </ActionList.TrailingVisual>
      ) : null}
    </ActionList.Item>
  )
}

export const ActionBar: React.FC<React.PropsWithChildren<ActionBarProps>> = ({
  size = 'medium',
  children,
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledBy,
  flush = false,
  className,
  gap = 'condensed',
}) => {
  const [childRegistry, setChildRegistry] = ActionBarItemsRegistry.useRegistryState()

  const overflowItems = useMemo(
    () =>
      childRegistry &&
      Array.from(childRegistry.entries()).filter((entry): entry is [string, ChildProps] => entry[1] !== null),
    [childRegistry],
  )

  const {containerRef} = useFocusZone(
    {
      bindKeys: FocusKeys.ArrowHorizontal | FocusKeys.HomeAndEnd,
      focusOutBehavior: 'wrap',
      focusableElementFilter: isFocusableItem,
      getNextFocusable: getNextToolbarFocusable(isFocusableItem),
    },
    [overflowItems],
  )

  return (
    <ActionBarContext.Provider value={{size}}>
      <div className={clsx(className, styles.Nav)} data-component="ActionBar" data-flush={flush}>
        <div
          ref={containerRef as RefObject<HTMLDivElement>}
          role="toolbar"
          className={styles.List}
          aria-label={ariaLabel}
          aria-labelledby={ariaLabelledBy}
          data-gap={gap}
          data-size={size}
          data-has-overflow={overflowItems ? overflowItems.length > 0 : undefined}
        >
          <div className={styles.OverflowContainer}>
            {/* An empty first element allows the real first item to wrap to the next line and get clipped. */}
            <div className={styles.OverflowSpacer} />
            <OverflowObserverProvider rootRef={containerRef}>
              <ActionBarItemsRegistry.Provider setRegistry={setChildRegistry}>
                {children}
              </ActionBarItemsRegistry.Provider>
            </OverflowObserverProvider>
          </div>
          <ActionMenu>
            <ActionMenu.Anchor>
              <IconButton
                variant="invisible"
                aria-label="More items"
                icon={KebabHorizontalIcon}
                className={styles.MoreButton}
                data-more-button-inactive={overflowItems?.length ? undefined : true}
                size={size}
              />
            </ActionMenu.Anchor>
            <ActionMenu.Overlay>
              <ActionList>
                {overflowItems?.map(([id, menuItem]) => {
                  if (menuItem.type === 'divider') {
                    return <ActionList.Divider key={id} />
                  }

                  if (menuItem.type === 'action') {
                    const {onClick, icon: Icon, label, disabled} = menuItem
                    return (
                      <ActionList.Item
                        key={id}
                        onSelect={event => {
                          typeof onClick === 'function' && onClick(event as React.MouseEvent<HTMLElement>)
                        }}
                        disabled={disabled}
                      >
                        {Icon !== undefined && Icon !== null ? (
                          <ActionList.LeadingVisual>{renderIcon(Icon)}</ActionList.LeadingVisual>
                        ) : null}
                        {label}
                      </ActionList.Item>
                    )
                  }

                  if (menuItem.type === 'menu') {
                    const menuItems = menuItem.items
                    const {icon: Icon, label, returnFocusRef} = menuItem

                    return (
                      <ActionMenu key={id}>
                        <ActionMenu.Anchor>
                          <ActionList.Item>
                            {Icon !== 'none' ? (
                              <ActionList.LeadingVisual>{renderIcon(Icon)}</ActionList.LeadingVisual>
                            ) : null}
                            {label}
                          </ActionList.Item>
                        </ActionMenu.Anchor>
                        <ActionMenu.Overlay {...(returnFocusRef && {returnFocusRef})}>
                          <ActionList>{menuItems.map((item, index) => renderMenuItem(item, index))}</ActionList>
                        </ActionMenu.Overlay>
                      </ActionMenu>
                    )
                  }
                })}
              </ActionList>
            </ActionMenu.Overlay>
          </ActionMenu>
        </div>
      </div>
    </ActionBarContext.Provider>
  )
}

function useActionBarItem(ref: React.RefObject<HTMLElement | null>, registryProps: ChildProps) {
  const isGroupOverflowing = useContext(ActionBarGroupContext)?.isOverflowing
  const isInGroup = isGroupOverflowing !== undefined

  // There's no need to observe items inside of a group since the entire group overflows at once, so `disabled` skips
  // subscription for grouped items and always reports `false` for the child item itself.
  const isItemOverflowing = useIsClipped(ref, {disabled: isInGroup})

  const isOverflowing = isGroupOverflowing || isItemOverflowing

  ActionBarItemsRegistry.useRegisterDescendant(isOverflowing ? registryProps : null)

  return {isOverflowing, dataOverflowingAttr: isOverflowing ? '' : undefined}
}

export const ActionBarIconButton = forwardRef(
  ({disabled, onClick, ...props}: ActionBarIconButtonProps, forwardedRef) => {
    const ref = useRef<HTMLButtonElement>(null)
    const mergedRef = useMergedRefs(forwardedRef, ref)

    const {size} = React.useContext(ActionBarContext)

    const {['aria-label']: ariaLabel, icon} = props

    const {dataOverflowingAttr} = useActionBarItem(
      ref,
      useMemo(
        (): ChildProps => ({
          type: 'action',
          label: ariaLabel ?? '',
          icon,
          disabled: !!disabled,
          onClick: onClick as MouseEventHandler,
        }),
        [ariaLabel, icon, disabled, onClick],
      ),
    )

    const clickHandler = useCallback(
      (event: React.MouseEvent<HTMLButtonElement>) => {
        if (disabled) return
        onClick?.(event)
      },
      [disabled, onClick],
    )

    return (
      <IconButton
        aria-disabled={disabled}
        ref={mergedRef}
        size={size}
        onClick={clickHandler}
        {...props}
        variant="invisible"
        data-overflowing={dataOverflowingAttr}
      />
    )
  },
)

export const ActionBarButton = forwardRef(({disabled, onClick, ...props}: ActionBarButtonProps, forwardedRef) => {
  const ref = useRef<HTMLButtonElement>(null)
  const mergedRef = useMergedRefs(forwardedRef, ref)

  const {size} = React.useContext(ActionBarContext)

  const {children, leadingVisual} = props

  const {dataOverflowingAttr} = useActionBarItem(
    ref,
    useMemo(
      (): ChildProps => ({
        type: 'action',
        label: children,
        // Only forward the leading visual to the overflow menu when it is a component
        // that can be rendered as an icon (e.g. an octicon), matching ActionBar.IconButton.
        icon: typeof leadingVisual === 'function' ? (leadingVisual as ActionBarIconButtonProps['icon']) : undefined,
        disabled: !!disabled,
        onClick: onClick as MouseEventHandler,
      }),
      [children, leadingVisual, disabled, onClick],
    ),
  )

  const clickHandler = useCallback(
    (event: React.MouseEvent<HTMLButtonElement>) => {
      if (disabled) return
      onClick?.(event)
    },
    [disabled, onClick],
  )

  return (
    <Button
      aria-disabled={disabled}
      ref={mergedRef}
      size={size}
      onClick={clickHandler}
      {...props}
      variant="invisible"
      data-overflowing={dataOverflowingAttr}
    />
  )
})

const ActionBarGroupContext = React.createContext<{
  isOverflowing: boolean
} | null>(null)

export const ActionBarGroup = forwardRef(({children}: React.PropsWithChildren, forwardedRef) => {
  const backupRef = useRef<HTMLDivElement>(null)
  const ref = (forwardedRef ?? backupRef) as RefObject<HTMLDivElement>
  const {dataOverflowingAttr, isOverflowing} = useActionBarItem(
    ref,
    useMemo((): ChildProps => ({type: 'group'}), []),
  )

  return (
    <ActionBarGroupContext.Provider value={{isOverflowing}}>
      <div className={styles.Group} data-component="ActionBar.Group" ref={ref} data-overflowing={dataOverflowingAttr}>
        {children}
      </div>
    </ActionBarGroupContext.Provider>
  )
})

export const ActionBarMenu = forwardRef(
  (
    {'aria-label': ariaLabel, icon, overflowIcon, items, returnFocusRef, ...props}: ActionBarMenuProps,
    forwardedRef,
  ) => {
    const backupRef = useRef<HTMLButtonElement>(null)
    const ref = (forwardedRef ?? backupRef) as RefObject<HTMLButtonElement>

    const [menuOpen, setMenuOpen] = useState(false)

    const {dataOverflowingAttr} = useActionBarItem(
      ref,
      useMemo(
        (): ChildProps => ({
          type: 'menu',
          label: ariaLabel,
          icon: overflowIcon !== undefined ? overflowIcon : icon,
          returnFocusRef,
          items,
        }),
        [ariaLabel, overflowIcon, icon, items, returnFocusRef],
      ),
    )

    return (
      <ActionMenu anchorRef={ref} open={menuOpen} onOpenChange={setMenuOpen}>
        <ActionMenu.Anchor>
          <IconButton
            variant="invisible"
            aria-label={ariaLabel}
            icon={icon}
            {...props}
            data-overflowing={dataOverflowingAttr}
            // overriding IconButton's data-component so that the ActionBar's "More Menu" Icon can be targeted specifically
            data-component="ActionBar.Menu.IconButton"
          />
        </ActionMenu.Anchor>
        <ActionMenu.Overlay {...(returnFocusRef && {returnFocusRef})}>
          <ActionList>{items.map((item, index) => renderMenuItem(item, index))}</ActionList>
        </ActionMenu.Overlay>
      </ActionMenu>
    )
  },
)

export const VerticalDivider = () => {
  const ref = useRef<HTMLDivElement>(null)
  const {dataOverflowingAttr} = useActionBarItem(
    ref,
    useMemo((): ChildProps => ({type: 'divider'}), []),
  )

  return (
    <div
      ref={ref}
      data-component="ActionBar.VerticalDivider"
      aria-hidden="true"
      className={styles.Divider}
      data-overflowing={dataOverflowingAttr}
    />
  )
}
