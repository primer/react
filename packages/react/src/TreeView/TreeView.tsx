import {
  ChevronDownIcon,
  ChevronRightIcon,
  FileDirectoryFillIcon,
  FileDirectoryOpenFillIcon,
  type Icon,
} from '@primer/octicons-react'
import {clsx} from 'clsx'
import React, {useCallback, useEffect} from 'react'
import classes from './TreeView.module.css'
import {ConfirmationDialog} from '../ConfirmationDialog/ConfirmationDialog'
import Spinner from '../Spinner'
import Text from '../Text'
import VisuallyHidden from '../_VisuallyHidden'
import {useControllableState} from '../hooks/useControllableState'
import {useId} from '../hooks/useId'
import useSafeTimeout from '../hooks/useSafeTimeout'
import {useSlots} from '../hooks/useSlots'
import {getAccessibleName} from './shared'
import {getFirstChildElement} from './useRovingTabIndex'
import {useTreeRovingTabIndex} from './useTreeRovingTabIndex'
import {useTypeahead} from './useTypeahead'
import {SkeletonAvatar} from '../SkeletonAvatar'
import {SkeletonText} from '../SkeletonText'
import {Dialog} from '../Dialog'
import {Button, IconButton} from '../Button'
import {ActionList} from '../ActionList'
import {getAccessibleKeybindingHintString} from '../KeybindingHint'
import {usePlatform} from '../KeybindingHint/platform'
import {Tooltip} from '../TooltipV2'
import {isSlot} from '../utils/is-slot'
import type {FCWithSlotMarker} from '../utils/types'
import {AriaStatus} from '../live-region'
import {fixedForwardRef, type DistributiveOmit} from '../utils/modern-polymorphic'
import {useConsumerFirstSelectHandlers} from '../internal/hooks/useConsumerFirstSelectHandlers'

// ----------------------------------------------------------------------------
// Context

const RootContext = React.createContext<{
  isWithinTree: boolean
  announceUpdate: (message: string) => void
  // We cache the expanded state of tree items so we can preserve the state
  // across remounts. This is necessary because we unmount tree items
  // when their parent is collapsed.
  expandedStateCache: React.RefObject<Map<string, boolean> | null>
  scrollElementIntoView: (element: Element | null | undefined) => void
  trailingActionShortcutText: string
}>({
  isWithinTree: false,
  announceUpdate: () => {},
  expandedStateCache: {current: new Map()},
  scrollElementIntoView: () => {},
  trailingActionShortcutText: '',
})

const ItemContext = React.createContext<{
  itemId: string
  level: number
  isSubTreeEmpty: boolean
  setIsSubTreeEmpty: React.Dispatch<React.SetStateAction<boolean>>
  isExpanded: boolean
  setIsExpanded: (isExpanded: boolean) => void
  leadingVisualId: string
  trailingVisualId: string
  trailingActionId: string
  // How a SubTree is named after its parent item: the item's `aria-label`, or else the element(s)
  // that label the item, without the secondary action shortcut text.
  subTreeAriaLabel: string | undefined
  subTreeAriaLabelledBy: string | undefined
}>({
  itemId: '',
  level: 1,
  isSubTreeEmpty: false,
  setIsSubTreeEmpty: () => {},
  isExpanded: false,
  setIsExpanded: () => {},
  leadingVisualId: '',
  trailingVisualId: '',
  trailingActionId: '',
  subTreeAriaLabel: undefined,
  subTreeAriaLabelledBy: undefined,
})

// Module-private channel from LoadingItem to the Item it renders. Lets us mark the placeholder
// row with `data-loading` (used by CSS to suppress hover affordances) without exposing an
// internal-only prop on the public TreeViewItemProps API.
const LoadingPlaceholderContext = React.createContext(false)

// ----------------------------------------------------------------------------
// TreeView

export type TreeViewProps = {
  /** Defines a string value that labels the tree. */
  'aria-label'?: React.AriaAttributes['aria-label']
  /** Identifies the element (or elements) that labels the tree. */
  'aria-labelledby'?: React.AriaAttributes['aria-labelledby']
  children: React.ReactNode
  /**
   * Prevents the tree from indenting items. This should only be used when the tree is used to display a flat list of items.
   */
  flat?: boolean
  /**
   * Whether to truncate node text.
   *
   * @default true
   */
  truncate?: boolean
  /** Class name(s) used to customize styles. */
  className?: string
  /** Inline styles applied to the tree element. */
  style?: React.CSSProperties
}

export type TreeViewSecondaryActions = {
  label: string
  onClick: () => void
  icon: Icon
  count?: number | string
  className?: string
}

/* Size of toggle icon in pixels. */
const TOGGLE_ICON_SIZE = 12

const Root: React.FC<TreeViewProps> = ({
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledby,
  children,
  flat,
  truncate = true,
  className,
  style,
}) => {
  const containerRef = React.useRef<HTMLUListElement>(null)
  const mouseDownRef = React.useRef<boolean>(false)
  const [ariaLiveMessage, setAriaLiveMessage] = React.useState('')
  const announceUpdate = React.useCallback((message: string) => {
    setAriaLiveMessage(message)
  }, [])

  const onMouseDown = useCallback(() => {
    mouseDownRef.current = true
  }, [])

  useEffect(() => {
    function onMouseUp() {
      mouseDownRef.current = false
    }
    document.addEventListener('mouseup', onMouseUp)
    return () => {
      document.removeEventListener('mouseup', onMouseUp)
    }
  }, [])

  useTreeRovingTabIndex({containerRef, mouseDownRef})
  useTypeahead({
    containerRef,
    onFocusChange: element => {
      if (element instanceof HTMLElement) {
        element.focus()
      }
    },
  })

  // Deferred scroll-into-view: coalesces multiple scroll requests within
  // the same animation frame so that rapid keyboard navigation (held key)
  // only triggers one scrollIntoView + reflow per frame instead of per keystroke.
  const pendingScrollRef = React.useRef<number | null>(null)
  const scrollElementIntoView = useCallback((element: Element | null | undefined) => {
    if (!element) return

    if (pendingScrollRef.current !== null) {
      cancelAnimationFrame(pendingScrollRef.current)
    }

    pendingScrollRef.current = requestAnimationFrame(() => {
      pendingScrollRef.current = null
      if (!element.isConnected) return
      element.scrollIntoView({block: 'nearest', inline: 'nearest'})
    })
  }, [])

  useEffect(() => {
    return () => {
      if (pendingScrollRef.current !== null) {
        cancelAnimationFrame(pendingScrollRef.current)
      }
    }
  }, [])

  const expandedStateCache = React.useRef<Map<string, boolean> | null>(null)

  if (expandedStateCache.current === null) {
    expandedStateCache.current = new Map()
  }

  // Identical for every item, so compute it once here instead of per item.
  const platform = usePlatform()
  const trailingActionShortcutText = React.useMemo(() => getTrailingActionShortcutText(platform), [platform])

  return (
    <RootContext.Provider
      value={{
        isWithinTree: true,
        announceUpdate,
        expandedStateCache,
        scrollElementIntoView,
        trailingActionShortcutText,
      }}
    >
      <>
        <VisuallyHidden>
          <AriaStatus announceOnShow>{ariaLiveMessage}</AriaStatus>
        </VisuallyHidden>
        <ul
          ref={containerRef}
          role="tree"
          aria-label={ariaLabel}
          aria-labelledby={ariaLabelledby}
          data-omit-spacer={flat}
          data-truncate-text={truncate || false}
          onMouseDown={onMouseDown}
          className={clsx(className, classes.TreeViewRootUlStyles)}
          style={style}
        >
          {children}
        </ul>
      </>
    </RootContext.Provider>
  )
}

Root.displayName = 'TreeView'

// ----------------------------------------------------------------------------
// TreeView.Item

type TreeViewItemBaseProps = {
  'aria-label'?: React.AriaAttributes['aria-label']
  'aria-labelledby'?: React.AriaAttributes['aria-labelledby']
  /** A unique identifier for the item. */
  id: string
  children: React.ReactNode
  /**
   * The size of this item's contents. Passing this will set `content-visibility: auto` on the content container, delaying rendering until the item is in the viewport.
   */
  containIntrinsicSize?: string
  /**
   * Indicates whether the item is the current item. No more than one item should be current at once. The path to the current item will be expanded by default.
   *
   * @default false
   */
  current?: boolean
  /**
   * The expanded state of the item when it is initially rendered. Use when you do not need to control the state.
   */
  defaultExpanded?: boolean
  /**
   * The controlled expanded state of item. Must be used in conjunction with `onExpandedChange`.
   */
  expanded?: boolean | null
  /** Event handler called when the expanded state of the item changes. */
  onExpandedChange?: (expanded: boolean) => void
  /**
   * Event handler called when the item is clicked or activated with `Enter` or `Space`. When provided, it replaces the default behavior of toggling the item's expanded state.
   */
  onSelect?: (event: React.MouseEvent<HTMLElement> | React.KeyboardEvent<HTMLElement>) => void
  /** Class name(s) used to customize styles. */
  className?: string
  /**
   * An array of secondary actions to render as a trailing action. Each action should have a `label`, `icon`, and `onClick` handler.
   */
  secondaryActions?: TreeViewSecondaryActions[]
}

// We build this type manually (instead of using `PolymorphicProps`) so we can omit
// `ref` and `onSelect` from the underlying element's props:
// - `ref` is provided solely by `fixedForwardRef` (typed as `Ref<unknown>`), preserving
//   backward compatibility with consumers that pass `Ref<HTMLElement>` rather than the
//   intrinsic element's ref type (e.g. `Ref<HTMLLIElement>` for the default `<li>`).
// - Our custom `onSelect` (typed against `HTMLElement`) replaces the native
//   `ReactEventHandler<HTMLLIElement>` that would otherwise be intersected in
//   and conflict with existing consumers.
// `DistributiveOmit` keeps the omit distributing over `as` union types.
export type TreeViewItemProps<As extends React.ElementType = 'li'> = DistributiveOmit<
  React.ComponentPropsWithoutRef<React.ElementType extends As ? 'li' : As>,
  'as' | 'onSelect'
> &
  TreeViewItemBaseProps & {
    /**
     * The element type to render the tree item as. When set to a different element type or component, the polymorphic element is rendered with `role="treeitem"` and is wrapped in an `li` element with `role="none"` so the markup remains valid inside a `ul` with `role="tree"`.
     *
     * @default 'li'
     */
    as?: As
  }

/** Calls `handler` and reports whether it called `event.preventDefault()`, even if the event was already prevented. */
function callAndDetectPreventDefault<E extends React.SyntheticEvent>(
  handler: ((event: E) => void) | undefined,
  event: E,
): boolean {
  if (!handler) return false
  let prevented = false
  const preventDefault = event.preventDefault
  event.preventDefault = () => {
    prevented = true
    preventDefault.call(event)
  }
  try {
    handler(event)
  } finally {
    event.preventDefault = preventDefault
  }
  return prevented
}

const ItemImpl = fixedForwardRef(
  <As extends React.ElementType = 'li'>(
    {
      id: itemId,
      containIntrinsicSize,
      current: isCurrentItem = false,
      defaultExpanded,
      expanded,
      onExpandedChange,
      onSelect,
      children,
      className,
      'aria-label': ariaLabel,
      'aria-labelledby': ariaLabelledby,
      secondaryActions,
      as: Component,
      onClick,
      ...restProps
    }: TreeViewItemProps<As>,
    ref: React.ForwardedRef<unknown>,
  ) => {
    const consumerFirstSelect = useConsumerFirstSelectHandlers()
    // When `as` is provided (and resolves to something other than the default
    // `'li'`), we render the polymorphic element as the `role="treeitem"` and
    // wrap it in an `<li role="none">` so the markup remains valid (a
    // `<ul role="tree">` may only directly contain `<li>` elements). When `as`
    // is omitted, or explicitly set to `'li'`, we render an `<li>` directly as
    // the treeitem to preserve the historical DOM shape and ref typing for
    // existing consumers and to avoid nesting `<li>` inside `<li>`.
    const ItemElement = (Component ?? 'li') as React.ElementType
    const isPolymorphic = Component !== undefined && Component !== 'li'
    const [slots, rest] = useSlots(children, {
      leadingAction: LeadingAction,
      leadingVisual: LeadingVisual,
      trailingVisual: TrailingVisual,
    })
    const {isWithinTree, expandedStateCache, scrollElementIntoView, trailingActionShortcutText} =
      React.useContext(RootContext)
    const labelId = useId()
    const leadingVisualId = useId()
    const trailingVisualId = useId()
    const trailingActionId = useId()

    const [isExpanded, setIsExpanded] = useControllableState({
      name: itemId,
      // If the item was previously mounted, its expanded state might be cached.
      // We check the cache first, and then fall back to the defaultExpanded prop.
      // If defaultExpanded is not provided, we default to false unless the item
      // is the current item, in which case we default to true.
      defaultValue: () => expandedStateCache.current?.get(itemId) ?? defaultExpanded ?? isCurrentItem,
      value: expanded === null ? false : expanded,
      onChange: onExpandedChange,
    })
    const {level} = React.useContext(ItemContext)
    const isLoadingPlaceholder = React.useContext(LoadingPlaceholderContext)
    const {hasSubTree, subTree, childrenWithoutSubTree} = useSubTree(rest)
    const [isSubTreeEmpty, setIsSubTreeEmpty] = React.useState(!hasSubTree)
    const [actionCommandPressed, setActionCommandPressed] = React.useState(false)
    const [isFocused, setIsFocused] = React.useState(false)
    // Within a tree, only the current item starts as the tab stop so it is reachable
    // before hydration, then `useTreeRovingTabIndex` moves the tab stop by writing `tabindex`
    // directly. The value is latched so re-renders never fight those writes.
    const [initialTabIndex] = React.useState(!isWithinTree || isCurrentItem ? 0 : -1)

    // Set the expanded state and cache it
    const setIsExpandedWithCache = React.useCallback(
      (newIsExpanded: boolean) => {
        setIsExpanded(newIsExpanded)
        expandedStateCache.current?.set(itemId, newIsExpanded)
      },
      [itemId, setIsExpanded, expandedStateCache],
    )

    // Expand or collapse the subtree
    const toggle = React.useCallback(
      (event?: React.MouseEvent | React.KeyboardEvent) => {
        setIsExpandedWithCache(!isExpanded)
        event?.stopPropagation()
      },
      [isExpanded, setIsExpandedWithCache],
    )

    const activateActionsDialog = React.useCallback(() => {
      if (!secondaryActions) return

      if (secondaryActions.length > 1) {
        // If there are multiple secondary actions, open the action dialog
        // as this allows users to select the action they want to interact with.
        setActionCommandPressed(true)
      } else {
        // If there is only one secondary action, trigger it directly
        const action = secondaryActions[0].onClick
        action()
      }
    }, [secondaryActions])

    const handleKeyDown = React.useCallback(
      (event: React.KeyboardEvent<HTMLElement>) => {
        switch (event.key) {
          case 'Enter':
          case ' ':
            if (onSelect) {
              onSelect(event)
            } else {
              toggle(event)
            }
            event.stopPropagation()
            break
          case 'ArrowRight':
            // Ignore if modifier keys are pressed
            if (event.altKey || event.metaKey) return
            event.preventDefault()
            event.stopPropagation()
            setIsExpandedWithCache(true)
            break
          case 'ArrowLeft':
            // Ignore if modifier keys are pressed
            if (event.altKey || event.metaKey) return
            event.preventDefault()
            event.stopPropagation()
            setIsExpandedWithCache(false)
            break
          case 'U':
          case 'u':
            if (!(event.shiftKey && (event.metaKey || event.ctrlKey))) return
            activateActionsDialog()
            break
        }
      },
      [onSelect, setIsExpandedWithCache, toggle, activateActionsDialog],
    )

    const ariaDescribedByIds = [
      slots.leadingVisual ? leadingVisualId : null,
      slots.trailingVisual ? trailingVisualId : null,
    ].filter(Boolean)

    const itemElement = (
      // @ts-ignore TypeScript can't infer that the `ref` here is compatible
      // with every possible polymorphic `ItemElement` (it's typed as
      // `Ref<unknown>` by `fixedForwardRef`), so we cast at the boundary.
      <ItemElement
        {...restProps}
        className={clsx('PRIVATE_TreeView-item', className, classes.TreeViewItem)}
        ref={ref as React.ForwardedRef<HTMLElement>}
        tabIndex={initialTabIndex}
        id={itemId}
        role="treeitem"
        aria-label={
          secondaryActions ? (ariaLabel ? `${ariaLabel}. ${trailingActionShortcutText}` : undefined) : ariaLabel
        }
        aria-labelledby={
          ariaLabel ? undefined : `${ariaLabelledby || labelId} ${secondaryActions ? trailingActionId : ''}`.trim()
        }
        aria-describedby={ariaDescribedByIds.length ? ariaDescribedByIds.join(' ') : undefined}
        aria-level={level}
        aria-expanded={(isSubTreeEmpty && (!isExpanded || !hasSubTree)) || expanded === null ? undefined : isExpanded}
        aria-current={isCurrentItem ? 'true' : undefined}
        aria-selected={isFocused ? 'true' : 'false'}
        data-has-leading-action={slots.leadingAction ? true : undefined}
        data-loading={isLoadingPlaceholder ? true : undefined}
        onKeyDown={handleKeyDown}
        onFocus={(event: React.FocusEvent<HTMLElement>) => {
          // Defer scroll to the next animation frame so that rapid keyboard
          // navigation (held key) coalesces into a single reflow per frame
          scrollElementIntoView(event.currentTarget.firstElementChild)

          // Set the focused state
          setIsFocused(true)

          // Prevent focus event from bubbling up to parent items
          event.stopPropagation()
        }}
        onBlur={() => setIsFocused(false)}
        onClick={(event: React.MouseEvent<HTMLElement>) => {
          if (consumerFirstSelect) {
            // The consumer onClick runs first and can call preventDefault() to skip selection. A click that a
            // descendant already prevented, such as a link inside the item, still selects. A callback passed as
            // both onClick and onSelect runs once, as onSelect.
            const consumerPrevented =
              (onClick as unknown) !== onSelect &&
              callAndDetectPreventDefault(onClick, event as React.MouseEvent<never>)
            if (!consumerPrevented) {
              if (onSelect) {
                onSelect(event)
              } else {
                toggle(event)
              }
            }
          } else {
            // primer_react_consumer_first_select_handlers off: a consumer onClick is dropped.
            if (onSelect) {
              onSelect(event)
            } else {
              toggle(event)
            }
          }
          event.stopPropagation()
        }}
        onAuxClick={(event: React.MouseEvent<HTMLElement>) => {
          if (onSelect && event.button === 1) {
            onSelect(event)
          }
          event.stopPropagation()
        }}
      >
        <div
          className={clsx('PRIVATE_TreeView-item-container', classes.TreeViewItemContainer)}
          style={{
            // @ts-ignore CSS custom property
            '--level': level,
            contentVisibility: containIntrinsicSize ? 'auto' : undefined,
            containIntrinsicSize,
          }}
        >
          <div style={{gridArea: 'spacer', display: 'flex'}}>
            <LevelIndicatorLines level={level} />
          </div>
          {slots.leadingAction}
          {hasSubTree ? (
            // This lint rule is disabled due to the guidelines in the `TreeView` api docs.
            // https://github.com/github/primer/blob/main/apis/tree-view-api.md#the-expandcollapse-chevron-toggle
            // This has specific advice that the chevron be available only to pointer event.
            // If they take up a button role, they become unnecessary and numerous tab stops.
            // eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions
            <div
              className={clsx(
                'PRIVATE_TreeView-item-toggle',
                onSelect && 'PRIVATE_TreeView-item-toggle--hover',
                level === 1 && 'PRIVATE_TreeView-item-toggle--end',
                classes.TreeViewItemToggle,
                classes.TreeViewItemToggleHover,
                classes.TreeViewItemToggleEnd,
              )}
              onClick={event => {
                if (onSelect) {
                  toggle(event)
                }
              }}
            >
              {isExpanded ? <ChevronDownIcon size={TOGGLE_ICON_SIZE} /> : <ChevronRightIcon size={TOGGLE_ICON_SIZE} />}
            </div>
          ) : null}
          <div id={labelId} className={clsx('PRIVATE_TreeView-item-content', classes.TreeViewItemContent)}>
            {slots.leadingVisual}
            <span className={clsx('PRIVATE_TreeView-item-content-text', classes.TreeViewItemContentText)}>
              {childrenWithoutSubTree}
            </span>
            {slots.trailingVisual}
          </div>
          {secondaryActions ? (
            <>
              <TrailingAction items={secondaryActions} shortcutText={trailingActionShortcutText} />
              {actionCommandPressed ? (
                <ActionDialog items={secondaryActions} onClose={() => setActionCommandPressed(false)} />
              ) : null}
            </>
          ) : null}
        </div>
        {subTree}
      </ItemElement>
    )

    return (
      <ItemContext.Provider
        value={{
          itemId,
          level: level + 1,
          isSubTreeEmpty,
          setIsSubTreeEmpty,
          isExpanded,
          setIsExpanded: setIsExpandedWithCache,
          leadingVisualId,
          trailingVisualId,
          trailingActionId,
          subTreeAriaLabel: ariaLabel,
          subTreeAriaLabelledBy: ariaLabel ? undefined : ariaLabelledby || labelId,
        }}
      >
        {isPolymorphic ? <li role="none">{itemElement}</li> : itemElement}
      </ItemContext.Provider>
    )
  },
)

const Item = Object.assign(ItemImpl, {displayName: 'TreeView.Item'})

function getTrailingActionShortcutText(platform: ReturnType<typeof usePlatform>) {
  const shortcut = `Shift+${platform === 'apple' ? 'Meta' : 'Control'}+U`
  return `Press (${getAccessibleKeybindingHintString(shortcut, platform)}) for more actions.`
}

/** Lines to indicate the depth of an item in a TreeView */
const LevelIndicatorLines: React.FC<{level: number}> = ({level}) => {
  return (
    <div style={{width: '100%', display: 'flex'}}>
      {Array.from({length: level - 1}).map((_, index) => (
        <div key={index} className={clsx('PRIVATE_TreeView-item-level-line', classes.TreeViewItemLevelLine)} />
      ))}
    </div>
  )
}

// ----------------------------------------------------------------------------
// TreeView.SubTree

export type SubTreeState = 'initial' | 'loading' | 'done' | 'error'

export type TreeViewSubTreeProps = {
  children?: React.ReactNode
  /**
   * Specify a state if items in the subtree are loaded asynchronously. In the `'initial'` state, items are neither loaded nor loading. In the `'loading'` state, items are loading and the subtree renders a loading indicator. In the `'done'` state, items are loaded, and screen readers announce when a subtree enters it. The `'error'` state means an error occurred while loading items.
   */
  state?: SubTreeState
  /**
   * The number of items expected to be in the subtree. When in the loading state, the subtree renders a skeleton loading placeholder with the specified count of items.
   */
  count?: number
  /**
   * An accessible name for the subtree. It is recommended that you provide a short version of the parent list item's name as the name of the subtree.
   */
  'aria-label'?: string
}

const SubTree: FCWithSlotMarker<TreeViewSubTreeProps> = ({count, state, children, 'aria-label': ariaLabel}) => {
  const {announceUpdate} = React.useContext(RootContext)
  const {itemId, isExpanded, isSubTreeEmpty, setIsSubTreeEmpty, subTreeAriaLabel, subTreeAriaLabelledBy} =
    React.useContext(ItemContext)
  const loadingItemRef = React.useRef<HTMLElement>(null)
  const ref = React.useRef<HTMLElement>(null)
  const [loadingFocused, setLoadingFocused] = React.useState(false)
  const previousStateRef = React.useRef(state)
  const {safeSetTimeout} = useSafeTimeout()

  React.useEffect(() => {
    // If `state` is undefined, we're working in a synchronous context and need
    // to detect if the sub-tree has content. If `state === 'done` then we're
    // working in an asynchronous context and need to see if there is content
    // that has been loaded in.
    if (state === undefined || state === 'done') {
      if (!isSubTreeEmpty && !children) {
        setIsSubTreeEmpty(true)
      } else if (isSubTreeEmpty && children) {
        setIsSubTreeEmpty(false)
      }
    }
  }, [state, isSubTreeEmpty, setIsSubTreeEmpty, children])

  // Handle transition from loading to done state
  React.useEffect(() => {
    const previousState = previousStateRef.current
    previousStateRef.current = state
    const isDoneLoading = previousState === 'loading' && state === 'done'
    if (!isDoneLoading && state !== 'loading') {
      return
    }

    const parentElement = document.getElementById(itemId)
    if (!parentElement) {
      return
    }

    if (isDoneLoading) {
      // Announce update to screen readers
      const parentName = getAccessibleName(parentElement)

      if (ref.current?.childElementCount) {
        announceUpdate(`${parentName} content loaded`)
      } else {
        announceUpdate(`${parentName} is empty`)
      }

      // Move focus to the first child if the loading indicator
      // was focused when the async items finished loading
      // eslint-disable-next-line react-you-might-not-need-an-effect/no-event-handler
      if (loadingFocused) {
        const firstChild = getFirstChildElement(parentElement)

        if (firstChild) {
          safeSetTimeout(() => {
            firstChild.focus()
          })
        } else {
          safeSetTimeout(() => {
            parentElement.focus()
          })
        }

        // eslint-disable-next-line react-hooks/set-state-in-effect, react-you-might-not-need-an-effect/no-chain-state-updates
        setLoadingFocused(false)
      }
    } else if (state === 'loading') {
      const parentName = getAccessibleName(parentElement)
      announceUpdate(`${parentName} content loading`)
    }
  }, [loadingFocused, state, itemId, announceUpdate, ref, safeSetTimeout])

  // Track focus on the loading indicator
  React.useEffect(() => {
    function handleFocus() {
      setLoadingFocused(true)
    }

    function handleBlur(event: FocusEvent) {
      // Skip blur events that are caused by the element being removed from the DOM.
      // This can happen when the loading indicator is focused when async items are
      // done loading and the loading indicator is removed from the DOM.
      // If `loadingFocused` is `true` when `state` is `"done"` then the loading indicator
      // was focused when the async items finished loading and we need to move focus to the
      // first child.
      if (!event.relatedTarget) return

      setLoadingFocused(false)
    }

    const loadingElement = loadingItemRef.current
    if (!loadingElement) return

    loadingElement.addEventListener('focus', handleFocus)
    loadingElement.addEventListener('blur', handleBlur)

    return () => {
      loadingElement.removeEventListener('focus', handleFocus)
      loadingElement.removeEventListener('blur', handleBlur)
    }
  }, [loadingItemRef, state])

  if (!isExpanded) {
    return null
  }

  return (
    <ul
      role="group"
      style={{
        listStyle: 'none',
        padding: 0,
        margin: 0,
      }}
      // @ts-ignore Box doesn't have type support for `ref` used in combination with `as`
      ref={ref}
      aria-label={ariaLabel || subTreeAriaLabel}
      aria-labelledby={ariaLabel || subTreeAriaLabel ? undefined : subTreeAriaLabelledBy}
    >
      {state === 'loading' ? <LoadingItem ref={loadingItemRef} count={count} /> : children}
      {isSubTreeEmpty && state !== 'loading' ? <EmptyItem /> : null}
    </ul>
  )
}

SubTree.displayName = 'TreeView.SubTree'
SubTree.__SLOT__ = Symbol('TreeView.SubTree')

const SkeletonItem = () => {
  return (
    <span
      className={clsx(
        classes.TreeViewSkeletonItemContainerStyle,
        classes.TreeViewItemSkeleton,
        'PRIVATE_TreeView-item-skeleton',
      )}
    >
      <SkeletonAvatar size={16} square />
      <SkeletonText className={classes.TreeItemSkeletonTextStyles} />
    </span>
  )
}

type LoadingItemProps = {
  count?: number
}

const LoadingItem = React.forwardRef<HTMLElement, LoadingItemProps>(({count}, ref) => {
  const itemId = useId()

  if (count) {
    return (
      <LoadingPlaceholderContext.Provider value={true}>
        <Item id={itemId} ref={ref as React.Ref<HTMLLIElement>}>
          {Array.from({length: count}).map((_, i) => {
            return <SkeletonItem aria-hidden={true} key={i} />
          })}
          <div className={clsx('PRIVATE_VisuallyHidden', classes.TreeViewVisuallyHidden)}>Loading {count} items</div>
        </Item>
      </LoadingPlaceholderContext.Provider>
    )
  }

  return (
    <LoadingPlaceholderContext.Provider value={true}>
      <Item id={itemId} ref={ref as React.Ref<HTMLLIElement>}>
        <LeadingVisual>
          <Spinner size="small" />
        </LeadingVisual>
        <Text className="fgColor-muted">Loading...</Text>
      </Item>
    </LoadingPlaceholderContext.Provider>
  )
})

const EmptyItem = React.forwardRef<HTMLElement>((props, ref) => {
  return (
    <Item expanded={null} id={useId()} ref={ref as React.Ref<HTMLLIElement>}>
      <Text className="fgColor-muted">No items found</Text>
    </Item>
  )
})

function useSubTree(children: React.ReactNode) {
  return React.useMemo(() => {
    const subTree = React.Children.toArray(children).find(
      child => React.isValidElement(child) && (child.type === SubTree || isSlot(child, SubTree)),
    )

    const childrenWithoutSubTree = React.Children.toArray(children).filter(
      child => !(React.isValidElement(child) && (child.type === SubTree || isSlot(child, SubTree))),
    )

    return {
      subTree,
      childrenWithoutSubTree,
      hasSubTree: Boolean(subTree),
    }
  }, [children])
}

// ----------------------------------------------------------------------------
// TreeView.LeadingVisual and TreeView.TrailingVisual

export type TreeViewVisualProps = {
  /** Content to render. Pass a function to render different content depending on whether the item is expanded. */
  children: React.ReactNode | ((props: {isExpanded: boolean}) => React.ReactNode)
  /** An accessible name describing what the visual indicates or represents. Not needed for decorative visuals. */
  label?: string
}

const LeadingVisual: React.FC<TreeViewVisualProps> = props => {
  const {isExpanded, leadingVisualId} = React.useContext(ItemContext)
  const children = typeof props.children === 'function' ? props.children({isExpanded}) : props.children
  return (
    <>
      <div
        className={clsx('PRIVATE_VisuallyHidden', classes.TreeViewVisuallyHidden)}
        aria-hidden={true}
        id={leadingVisualId}
      >
        {props.label}
      </div>
      <div className={clsx('PRIVATE_TreeView-item-visual', classes.TreeViewItemVisual)} aria-hidden={true}>
        {children}
      </div>
    </>
  )
}

LeadingVisual.displayName = 'TreeView.LeadingVisual'

const TrailingVisual: React.FC<TreeViewVisualProps> = props => {
  const {isExpanded, trailingVisualId} = React.useContext(ItemContext)
  const children = typeof props.children === 'function' ? props.children({isExpanded}) : props.children
  return (
    <>
      <div
        className={clsx('PRIVATE_VisuallyHidden', classes.TreeViewVisuallyHidden)}
        aria-hidden={true}
        id={trailingVisualId}
      >
        {props.label}
      </div>
      <div className={clsx('PRIVATE_TreeView-item-visual', classes.TreeViewItemVisual)} aria-hidden={true}>
        {children}
      </div>
    </>
  )
}

TrailingVisual.displayName = 'TreeView.TrailingVisual'

// ----------------------------------------------------------------------------
// TreeView.LeadingAction

const LeadingAction: React.FC<TreeViewVisualProps> = props => {
  const {isExpanded} = React.useContext(ItemContext)
  const children = typeof props.children === 'function' ? props.children({isExpanded}) : props.children
  return (
    <>
      <div className={clsx('PRIVATE_VisuallyHidden', classes.TreeViewVisuallyHidden)} aria-hidden={true}>
        {props.label}
      </div>
      <div
        className={clsx('PRIVATE_TreeView-item-leading-action', classes.TreeViewItemLeadingAction)}
        aria-hidden={true}
      >
        {children}
      </div>
    </>
  )
}

LeadingAction.displayName = 'TreeView.LeadingAction'
// ----------------------------------------------------------------------------
// TreeView.TrailingAction

export type TreeViewTrailingAction = {
  items: TreeViewSecondaryActions[]
  shortcutText: string
}

const TrailingAction = (props: TreeViewTrailingAction) => {
  const {trailingActionId, itemId} = React.useContext(ItemContext)
  const {items, shortcutText} = props

  return (
    <>
      <div id={trailingActionId} className={clsx('PRIVATE_VisuallyHidden', classes.TreeViewVisuallyHidden)}>
        - {shortcutText}
      </div>
      <div
        className={classes.TreeViewItemTrailingAction}
        aria-hidden={true}
        onClick={event =>
          // Prevent focus event from bubbling up to parent items
          // This is needed to prevent the TreeView from interfering with trailing actions
          event.stopPropagation()
        }
        onKeyDown={event => event.stopPropagation()}
      >
        {items.map(({label, onClick, icon, count, className}, index) => {
          // If there is a count, we render a Button instead of an IconButton,
          // as IconButton doesn't support displaying a count.
          if (count) {
            return (
              <Tooltip key={index} text={label}>
                <Button
                  aria-label={label}
                  leadingVisual={icon}
                  variant="invisible"
                  className={clsx(className, classes.TreeViewItemTrailingActionButton)}
                  onClick={onClick}
                  onKeyDown={() => {
                    // hack to send focus back to the tree item after the action is triggered via click
                    // this is needed because the trailing action shouldn't be focused, as it does not interact well with
                    // the focus management of TreeView
                    const parentElement = document.getElementById(itemId)
                    parentElement?.focus()
                  }}
                  tabIndex={-1}
                  aria-hidden={true}
                  count={count}
                />
              </Tooltip>
            )
          }

          return (
            <IconButton
              icon={icon}
              variant="invisible"
              aria-label={label}
              className={clsx(className, classes.TreeViewItemTrailingActionButton)}
              onClick={onClick}
              tabIndex={-1}
              aria-hidden={true}
              key={index}
              onKeyDown={() => {
                const parentElement = document.getElementById(itemId)
                parentElement?.focus()
              }}
            />
          )
        })}
      </div>
    </>
  )
}

TrailingAction.displayName = 'TreeView.TrailingAction'
// ----------------------------------------------------------------------------
// TreeView.ActionDialog

export type TreeViewActionDialogProps = {
  items: TreeViewSecondaryActions[]
  onClose?: () => void
}

const ActionDialog: React.FC<TreeViewActionDialogProps> = ({items, onClose}) => {
  const {itemId} = React.useContext(ItemContext)
  return (
    // eslint-disable-next-line jsx-a11y/no-static-element-interactions
    <div
      onClick={event => {
        // Prevent click events from bubbling up to the TreeView
        // and interfering with keyboard navigation
        event.stopPropagation()
      }}
      onKeyDown={event => {
        if (['Backspace', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Enter'].includes(event.key)) {
          // Prevent keyboard events from bubbling up to the TreeView
          // and interfering with keyboard navigation
          event.stopPropagation()
        }
      }}
    >
      <Dialog
        title="Supplemental actions"
        onClose={() => {
          if (onClose) {
            onClose()
          }

          // Focus parent item after the dialog is closed
          setTimeout(() => {
            const parentElement = document.getElementById(itemId)
            parentElement?.focus()
          })
        }}
      >
        <ActionList>
          {items.map(({label, onClick, icon: Icon, count}, index) => (
            <ActionList.Item key={index} onSelect={onClick}>
              <ActionList.LeadingVisual>
                <Icon />
              </ActionList.LeadingVisual>
              {label}
              {count ? (
                <ActionList.TrailingVisual>
                  {count}
                  <VisuallyHidden>items</VisuallyHidden>
                </ActionList.TrailingVisual>
              ) : null}
            </ActionList.Item>
          ))}
        </ActionList>
      </Dialog>
    </div>
  )
}

ActionDialog.displayName = 'TreeView.ActionDialog'

// ----------------------------------------------------------------------------
// TreeView.DirectoryIcon

const DirectoryIcon = () => {
  const {isExpanded} = React.useContext(ItemContext)
  const Icon = isExpanded ? FileDirectoryOpenFillIcon : FileDirectoryFillIcon
  return (
    <div className={clsx('PRIVATE_TreeView-directory-icon', classes.TreeViewDirectoryIcon)}>
      <Icon />
    </div>
  )
}

// ----------------------------------------------------------------------------
// TreeView.ErrorDialog

export type TreeViewErrorDialogProps = {
  /** The content of the dialog. This is usually a message explaining the error. */
  children: React.ReactNode
  /**
   * The title of the dialog. This is usually a short description of the error.
   *
   * @default 'Error'
   */
  title?: string
  /** Event handler called when the user clicks the retry button. */
  onRetry?: () => void
  /** Event handler called when the dialog is dismissed. */
  onDismiss?: () => void
}

const ErrorDialog: React.FC<TreeViewErrorDialogProps> = ({title = 'Error', children, onRetry, onDismiss}) => {
  const {itemId, setIsExpanded} = React.useContext(ItemContext)
  return (
    // eslint-disable-next-line jsx-a11y/no-static-element-interactions
    <div
      onKeyDown={event => {
        if (['Backspace', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Enter'].includes(event.key)) {
          // Prevent keyboard events from bubbling up to the TreeView
          // and interfering with keyboard navigation
          event.stopPropagation()
        }
      }}
    >
      <ConfirmationDialog
        title={title}
        onClose={gesture => {
          // Focus parent item after the dialog is closed
          setTimeout(() => {
            const parentElement = document.getElementById(itemId)
            parentElement?.focus()
          })

          if (gesture === 'confirm') {
            onRetry?.()
          } else {
            setIsExpanded(false)
            onDismiss?.()
          }
        }}
        confirmButtonContent="Retry"
        cancelButtonContent="Dismiss"
      >
        {children}
      </ConfirmationDialog>
    </div>
  )
}

ErrorDialog.displayName = 'TreeView.ErrorDialog'

// ----------------------------------------------------------------------------
// Export

export const TreeView = Object.assign(Root, {
  Item,
  SubTree,
  LeadingAction,
  LeadingVisual,
  TrailingVisual,
  DirectoryIcon,
  ErrorDialog,
})
