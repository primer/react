import React, {useCallback, useContext, useMemo, useState} from 'react'
import {clsx} from 'clsx'
import {TriangleDownIcon, ChevronRightIcon} from '@primer/octicons-react'
import type {AnchoredOverlayProps} from '../AnchoredOverlay'
import {AnchoredOverlay} from '../AnchoredOverlay'
import type {OverlayProps} from '../Overlay'
import {useProvidedRefOrCreate, useProvidedStateOrCreate, useMenuKeyboardNavigation} from '../hooks'
import {Divider} from '../ActionList/Divider'
import {ActionListContainerContext} from '../ActionList/ActionListContainerContext'
import type {ButtonProps} from '../Button'
import type {AnchorPosition} from '@primer/behaviors'
import {Button} from '../Button'
import {useId} from '../hooks/useId'
import type {MandateProps} from '../utils/types'
import type {ForwardRefComponent as PolymorphicForwardRefComponent} from '../utils/polymorphic'
import {Tooltip} from '../TooltipV2/Tooltip'
import styles from './ActionMenu.module.css'
import {useResponsiveValue, type ResponsiveValue} from '../hooks/useResponsiveValue'
import {isSlot} from '../utils/is-slot'
import type {FCWithSlotMarker, WithSlotMarker} from '../utils/types/Slots'
import {DialogContext} from '../Dialog/DialogContext'
import useLayoutEffect from '../utils/useIsomorphicLayoutEffect'

export type MenuCloseHandler = (
  gesture: 'anchor-click' | 'click-outside' | 'escape' | 'tab' | 'item-select' | 'arrow-left' | 'close',
) => void

export type MenuContextProps = Pick<
  AnchoredOverlayProps,
  'anchorRef' | 'renderAnchor' | 'open' | 'onOpen' | 'anchorId'
> & {
  onClose?: MenuCloseHandler
  isSubmenu?: boolean
}
const MenuContext = React.createContext<MenuContextProps>({renderAnchor: null, open: false})

export type ActionMenuProps = {
  /**
   * Recommended: `ActionMenu.Button` or `ActionMenu.Anchor` with `ActionMenu.Overlay`
   */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  children: React.ReactElement<any>[] | React.ReactElement<any>

  /**
   * If defined, will control the open/closed state of the overlay. Must be used in conjunction with `onOpenChange`.
   */
  open?: boolean

  /**
   * If defined, will control the open/closed state of the overlay. Must be used in conjunction with `open`.
   */
  onOpenChange?: (s: boolean) => void
} & Pick<AnchoredOverlayProps, 'anchorRef'>

// anchorProps adds onClick and onKeyDown, so we need to merge them with buttonProps
const mergeAnchorHandlers = (anchorProps: React.HTMLAttributes<HTMLElement>, buttonProps: ButtonProps) => {
  const mergedAnchorProps = {...anchorProps}

  if (typeof buttonProps.onClick === 'function') {
    const anchorOnClick = anchorProps.onClick
    const mergedOnClick = (event: React.MouseEvent<HTMLButtonElement>) => {
      buttonProps.onClick?.(event)
      anchorOnClick?.(event)
    }
    mergedAnchorProps.onClick = mergedOnClick
  }

  if (typeof buttonProps.onKeyDown === 'function') {
    const anchorOnKeyDown = anchorProps.onKeyDown
    const mergedOnAnchorKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>) => {
      buttonProps.onKeyDown?.(event)
      anchorOnKeyDown?.(event)
    }
    mergedAnchorProps.onKeyDown = mergedOnAnchorKeyDown
  }

  if (buttonProps.className) {
    mergedAnchorProps.className = clsx(anchorProps.className, buttonProps.className)
  }

  return mergedAnchorProps
}

function getAncestors(node: Node) {
  const ancestors: Node[] = []
  for (let parent = node.parentNode; parent; parent = parent.parentNode) {
    ancestors.push(parent)
  }
  return ancestors
}

function hasAncestors(node: Node, ancestors: Node[]) {
  const current = getAncestors(node)
  return current.length === ancestors.length && current.every((ancestor, index) => ancestor === ancestors[index])
}

const Menu: FCWithSlotMarker<React.PropsWithChildren<ActionMenuProps>> = ({
  anchorRef: externalAnchorRef,
  open,
  onOpenChange,
  children,
}: ActionMenuProps) => {
  const parentMenuContext = useContext(MenuContext)

  const [combinedOpenState, setCombinedOpenState] = useProvidedStateOrCreate(open, onOpenChange, false)
  const onOpen = React.useCallback(() => setCombinedOpenState(true), [setCombinedOpenState])
  const isNarrow = useResponsiveValue({narrow: true}, false)
  const onClose: MenuCloseHandler = React.useCallback(
    gesture => {
      if (isNarrow && open && gesture === 'tab') {
        return
      }
      setCombinedOpenState(false)
      // Close the parent stack when an item is selected or the user tabs out of the menu entirely
      switch (gesture) {
        case 'tab':
        case 'item-select':
          parentMenuContext.onClose?.(gesture)
      }
    },
    [setCombinedOpenState, parentMenuContext, open, isNarrow],
  )

  const menuButtonChild = React.Children.toArray(children).find(
    child =>
      React.isValidElement<ActionMenuButtonProps>(child) &&
      (child.type === MenuButton || child.type === Anchor || isSlot(child, Anchor) || isSlot(child, MenuButton)),
  )
  const menuButtonChildId = React.isValidElement(menuButtonChild) ? menuButtonChild.props.id : undefined

  const anchorRef = useProvidedRefOrCreate(externalAnchorRef)
  const hadAnchor = React.useRef(false)
  const [, recheckAnchor] = React.useReducer((count: number) => count + 1, 0)
  React.useEffect(() => {
    const anchor = anchorRef.current
    const wasMounted = hadAnchor.current
    hadAnchor.current = !!anchor?.isConnected
    if (!combinedOpenState) return
    if (wasMounted && !hadAnchor.current) {
      onClose('close')
      return
    }
    if (!anchor || !hadAnchor.current) return

    // The trigger can unmount or move without this menu rendering. Watch only its ancestors and recheck on change.
    const ancestors = getAncestors(anchor)
    const observer = new MutationObserver(() => {
      if (anchorRef.current !== anchor || !hasAncestors(anchor, ancestors)) recheckAnchor()
    })
    for (const ancestor of ancestors) {
      observer.observe(ancestor, {childList: true})
    }
    return () => observer.disconnect()
  })

  const anchorId = useId(menuButtonChildId)
  const anchor: Pick<AnchoredOverlayProps, 'renderAnchor'> = {
    renderAnchor: null,
  }
  // 🚨 Hack for good API!
  // we strip out Anchor from children and pass it to AnchoredOverlay to render
  // with additional props for accessibility
  // 🚨 Accounting for Tooltip wrapping ActionMenu.Button or being a direct child of ActionMenu.Anchor.
  const contents = React.Children.map(children, child => {
    // Is ActionMenu.Button wrapped with Tooltip? If this is the case, our anchor is the tooltip's trigger (ActionMenu.Button's grandchild)
    if (child.type === Tooltip || isSlot(child, Tooltip)) {
      // tooltip trigger
      const anchorChildren = child.props.children
      if (anchorChildren.type === MenuButton || isSlot(anchorChildren, MenuButton)) {
        anchor.renderAnchor = anchorProps => {
          // We need to attach the anchor props to the tooltip trigger (ActionMenu.Button's grandchild) not the tooltip itself.
          const triggerButton = React.cloneElement(
            anchorChildren,
            mergeAnchorHandlers({...anchorProps}, anchorChildren.props),
          )
          return React.cloneElement(child, {children: triggerButton, ref: anchorRef})
        }
      }
      return null
    } else if (child.type === Anchor || isSlot(child, Anchor)) {
      const anchorChildren = child.props.children
      const isWrappedWithTooltip =
        anchorChildren !== undefined ? anchorChildren.type === Tooltip || isSlot(anchorChildren, Tooltip) : false
      if (isWrappedWithTooltip) {
        if (anchorChildren.props.children !== null) {
          anchor.renderAnchor = anchorProps => {
            // ActionMenu.Anchor's children can be wrapped with Tooltip. If this is the case, our anchor is the tooltip's trigger
            const tooltipTrigger = anchorChildren.props.children
            // We need to attach the anchor props to the tooltip trigger not the tooltip itself.
            const tooltipTriggerEl = React.cloneElement(
              tooltipTrigger,
              mergeAnchorHandlers({...anchorProps}, tooltipTrigger.props),
            )
            const tooltip = React.cloneElement(anchorChildren, {children: tooltipTriggerEl})
            return React.cloneElement(child, {children: tooltip, ref: anchorRef})
          }
        }
      } else {
        anchor.renderAnchor = anchorProps => {
          return React.cloneElement(child, {
            ...anchorProps,
            className: clsx(anchorProps.className, child.props.className),
          })
        }
      }
      return null
    } else if (child.type === MenuButton || isSlot(child, MenuButton)) {
      anchor.renderAnchor = anchorProps => {
        return React.cloneElement(child, mergeAnchorHandlers(anchorProps, child.props))
      }
      return null
    } else {
      return child
    }
  })

  const isSubmenu = parentMenuContext.isSubmenu !== undefined

  const menuContextValue = useMemo(
    () => ({
      anchorRef,
      renderAnchor: anchor.renderAnchor,
      anchorId,
      open: combinedOpenState,
      onOpen,
      onClose,
      isSubmenu,
    }),
    [anchorRef, anchor.renderAnchor, anchorId, combinedOpenState, onOpen, onClose, isSubmenu],
  )

  return <MenuContext.Provider value={menuContextValue}>{contents}</MenuContext.Provider>
}

export type ActionMenuAnchorProps = {
  /**
   * Accepts a single child element
   */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  children: React.ReactElement<any>
  /**
   * ID for the anchor element. The menu is labelled by the anchor using this ID.
   */
  id?: string
} & React.HTMLAttributes<HTMLElement>
const Anchor: WithSlotMarker<
  React.ForwardRefExoticComponent<
    {
      /**
       * Accepts a single child element
       */
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      children: React.ReactElement<any>
      /**
       * ID for the anchor element. The menu is labelled by the anchor using this ID.
       */
      id?: string
    } & React.HTMLAttributes<HTMLElement> &
      React.RefAttributes<HTMLElement>
  >
> = React.forwardRef<HTMLElement, ActionMenuAnchorProps>(({children: child, ...anchorProps}, anchorRef) => {
  const {onOpen, isSubmenu} = React.useContext(MenuContext)

  const openSubmenuOnRightArrow: React.KeyboardEventHandler<HTMLElement> = useCallback(
    event => {
      if (isSubmenu && event.key === 'ArrowRight' && !event.defaultPrevented) onOpen?.('anchor-key-press')
    },
    [isSubmenu, onOpen],
  )

  const onButtonClick = (event: React.MouseEvent<HTMLElement>) => {
    child.props.onClick?.(event)
    anchorProps.onClick?.(event) // onClick is passed from AnchoredOverlay
  }

  const onButtonKeyDown = (event: React.KeyboardEvent<HTMLElement>) => {
    child.props.onKeyDown?.(event)
    openSubmenuOnRightArrow(event)
    anchorProps.onKeyDown?.(event) // onKeyDown is passed from AnchoredOverlay
  }

  // Add right chevron icon to submenu anchors rendered using `ActionList.Item`
  const parentActionListContext = useContext(ActionListContainerContext)
  const thisActionListContext = useMemo(
    () =>
      isSubmenu
        ? {
            ...parentActionListContext,
            defaultTrailingVisual: <ChevronRightIcon />,
            // Default behavior is to close after selecting; we want to open the submenu instead
            afterSelect: () => onOpen?.('anchor-click'),
          }
        : parentActionListContext,
    [isSubmenu, onOpen, parentActionListContext],
  )

  return (
    <ActionListContainerContext.Provider value={thisActionListContext}>
      {React.cloneElement(child, {
        ...anchorProps,
        ref: anchorRef,
        className: clsx(anchorProps.className, child.props.className),
        onClick: onButtonClick,
        onKeyDown: onButtonKeyDown,
      })}
    </ActionListContainerContext.Provider>
  )
})

/** this component is syntactical sugar 🍭 */
export type ActionMenuButtonProps = ButtonProps

const MenuButton = React.forwardRef(({...props}, anchorRef) => {
  return (
    <Anchor ref={anchorRef}>
      <Button data-component="ActionMenu.Button" type="button" trailingAction={TriangleDownIcon} {...props} />
    </Anchor>
  )
}) as PolymorphicForwardRefComponent<'button', ActionMenuButtonProps>

const defaultVariant: ResponsiveValue<'anchored', 'anchored' | 'fullscreen'> = {
  regular: 'anchored',
  narrow: 'anchored',
}

type MenuOverlayProps = Partial<OverlayProps> &
  Pick<AnchoredOverlayProps, 'align' | 'side' | 'variant' | 'displayInViewport'> & {
    /**
     * Recommended: `ActionList`
     */
    children: React.ReactNode
    /**
     * Callback that is called when the position of the overlay changes
     */
    onPositionChange?: ({position}: {position: AnchorPosition}) => void
  }
const Overlay: FCWithSlotMarker<React.PropsWithChildren<MenuOverlayProps>> = ({
  children,
  align = 'start',
  side,
  onPositionChange,
  displayInViewport,
  'aria-labelledby': ariaLabelledby,
  variant = defaultVariant,
  ...overlayProps
}) => {
  // we typecast anchorRef as required instead of optional
  // because we know that we're setting it in context in Menu
  const {
    anchorRef,
    renderAnchor,
    anchorId,
    open,
    onOpen,
    onClose,
    isSubmenu = false,
  } = React.useContext(MenuContext) as MandateProps<MenuContextProps, 'anchorRef'>

  const containerRef = React.useRef<HTMLDivElement>(null)
  const isNarrow = useResponsiveValue({narrow: true}, false)

  const isNarrowFullscreen = !!isNarrow && variant.narrow === 'fullscreen'

  const handleClose: MenuCloseHandler = React.useCallback(
    gesture => {
      // In narrow fullscreen mode, don't close on tab, let focus stay in the menu
      if (isNarrowFullscreen && gesture === 'tab') {
        return
      }
      onClose?.(gesture)
    },
    [isNarrowFullscreen, onClose],
  )

  // Wait for the anchor label before mounting or focusing the menu.
  const [anchorLabelReady, setAnchorLabelReady] = useState(false)
  if (!open && anchorLabelReady) {
    setAnchorLabelReady(false)
  }
  useMenuKeyboardNavigation(open && anchorLabelReady, handleClose, containerRef, anchorRef, isSubmenu)

  const responsiveVariant = useResponsiveValue(variant, {regular: 'anchored', narrow: 'anchored'})

  // If the menu anchor is an icon button, we need to label the menu by tooltip that also labelled the anchor.
  const [anchorAriaLabelledby, setAnchorAriaLabelledby] = useState<null | string>(null)
  useLayoutEffect(() => {
    if (open) {
      setAnchorAriaLabelledby(anchorRef.current?.getAttribute('aria-labelledby') ?? null)
      setAnchorLabelReady(true)
    }
  }, [anchorRef, open])

  const afterSelect = useCallback(() => onClose?.('item-select'), [onClose])

  const overlayContextValue = useMemo(
    () => ({
      container: 'ActionMenu' as const,
      listRole: 'menu' as const,
      listLabelledBy: ariaLabelledby || anchorAriaLabelledby || anchorId,
      selectionAttribute: 'aria-checked' as const,
      afterSelect,
      enableFocusZone: isNarrowFullscreen,
    }),
    [ariaLabelledby, anchorAriaLabelledby, anchorId, afterSelect, isNarrowFullscreen],
  )

  const isInsideDialog = useContext(DialogContext) !== undefined

  return (
    <AnchoredOverlay
      anchorRef={anchorRef}
      renderAnchor={renderAnchor}
      anchorId={anchorId}
      open={open && anchorLabelReady}
      onOpen={onOpen}
      onClose={handleClose}
      align={align}
      side={side ?? (isSubmenu ? 'outside-right' : 'outside-bottom')}
      overlayProps={{
        ...overlayProps,
        'data-component': 'ActionMenu.Overlay',
      }}
      focusZoneSettings={isNarrowFullscreen ? {disabled: true} : {focusOutBehavior: 'wrap'}}
      onPositionChange={onPositionChange}
      variant={variant}
      displayInViewport={displayInViewport !== undefined ? displayInViewport : isInsideDialog}
    >
      <div
        ref={containerRef}
        className={styles.ActionMenuContainer}
        data-variant={responsiveVariant}
        {...(overlayProps.overflow ? {[`data-overflow-${overlayProps.overflow}`]: ''} : {})}
        {...(overlayProps.maxHeight ? {[`data-max-height-${overlayProps.maxHeight}`]: ''} : {})}
      >
        <ActionListContainerContext.Provider value={overlayContextValue}>
          {children}
        </ActionListContainerContext.Provider>
      </div>
    </AnchoredOverlay>
  )
}

Menu.displayName = 'ActionMenu'

MenuButton.__SLOT__ = Symbol('ActionMenu.Button')
Anchor.__SLOT__ = Symbol('ActionMenu.Anchor')
Overlay.__SLOT__ = Symbol('ActionMenu.Overlay')

export const ActionMenu = Object.assign(Menu, {Button: MenuButton, Anchor, Overlay, Divider})
