import type {ScrollIntoViewOptions} from '@primer/behaviors'
import {scrollIntoView, FocusKeys} from '@primer/behaviors'
import type {KeyboardEventHandler, JSX} from 'react'
import type React from 'react'
import {forwardRef, useCallback, useEffect, useMemo, useRef, useState} from 'react'
import type {TextInputProps} from '../TextInput'
import {ActionList, type ActionListProps} from '../ActionList'
import type {GroupedListProps, ListPropsBase, ItemInput, RenderItemFn} from './'
import {useFocusZone} from '../hooks/useFocusZone'
import {useId} from '../hooks/useId'
import {useProvidedStateOrCreate} from '../hooks/useProvidedStateOrCreate'
import useScrollFlash from '../hooks/useScrollFlash'
import {VisuallyHidden} from '../VisuallyHidden'
import type {FilteredActionListLoadingType} from './FilteredActionListLoaders'
import {FilteredActionListLoadingTypes, FilteredActionListBodyLoader} from './FilteredActionListLoaders'
import classes from './FilteredActionList.module.css'
import Checkbox from '../Checkbox'
import {ActionListContainerContext} from '../ActionList/ActionListContainerContext'
import {isValidElementType} from 'react-is'
import {useAnnouncements} from './useAnnouncements'
import {clsx} from 'clsx'
import {useVirtualizer} from '@tanstack/react-virtual'
import {useMergedRefs} from '../hooks'
import {useResizeObserver} from '../hooks/useResizeObserver'
import {FilteredActionListInput} from './FilteredActionListInput'
import useLayoutEffect from '../utils/useIsomorphicLayoutEffect'

const menuScrollMargins: ScrollIntoViewOptions = {startMargin: 0, endMargin: 8}

export interface FilteredActionListProps extends Partial<Omit<GroupedListProps, keyof ListPropsBase>>, ListPropsBase {
  /**
   * Whether the list is loading. `loadingType` controls where the loading indicator appears.
   *
   * @default false
   */
  loading?: boolean
  /**
   * Where to show the loading indicator: a spinner or skeleton in the list body, or a spinner in the filter input.
   *
   * @default FilteredActionListLoadingTypes.bodySpinner
   */
  loadingType?: FilteredActionListLoadingType
  /**
   * Placeholder text for the filter input. Also used as the input's `aria-label`.
   */
  placeholderText?: string
  /**
   * The value of the filter input. When omitted, the component manages the value internally.
   */
  filterValue?: string
  /**
   * Called with the new value and the change event when the filter input changes.
   */
  onFilterChange: (value: string, e: React.ChangeEvent<HTMLInputElement> | null) => void
  /**
   * Called with the list element when it mounts, and with `null` when it unmounts.
   */
  onListContainerRefChanged?: (ref: HTMLElement | null) => void
  /**
   * Called with a ref to the filter input after the component mounts.
   */
  onInputRefChanged?: (ref: React.RefObject<HTMLInputElement | null>) => void
  /**
   * A ref assigned to the scrollable container wrapping the ActionList
   */
  scrollContainerRef?: React.Ref<HTMLDivElement | null>
  /**
   * Additional props for the filter input. See [TextInput props](/react/TextInput#props).
   */
  textInputProps?: Partial<Omit<TextInputProps, 'onChange'>>
  /**
   * A ref assigned to the filter input.
   */
  inputRef?: React.RefObject<HTMLInputElement | null>
  /**
   * Content to render in place of the list, such as an empty or error state.
   */
  message?: React.ReactNode
  /**
   * Title and description announced to screen readers when the list has no items.
   */
  messageText?: {
    title: string
    description: string
  }
  /**
   * Class name applied to the root element.
   */
  className?: string
  /**
   * Whether to announce list updates to screen readers.
   *
   * @default true
   */
  announcementsEnabled?: boolean
  /**
   * Set when the list is shown full screen on narrow viewports. Sizes the filter input text so iOS doesn't zoom in on focus.
   */
  fullScreenOnNarrow?: boolean
  /**
   * When provided, renders a select-all checkbox above the list and calls this with its checked state.
   */
  onSelectAllChange?: (checked: boolean) => void
  /**
   * Additional props to pass to the underlying ActionList component.
   */
  actionListProps?: Partial<ActionListProps>
  /**
   * Determines how keyboard focus behaves when navigating beyond the first or last item in the list.
   *
   * - `'stop'`: Focus will stop at the first or last item; further navigation in that direction will not move focus.
   * - `'wrap'`: Focus will wrap around to the opposite end of the list when navigating past the boundaries (e.g., pressing Down on the last item moves focus to the first).
   *
   *  @default 'wrap'
   */
  focusOutBehavior?: 'stop' | 'wrap'
  /**
   * Callback function that is called when the active descendant changes.
   *
   * @param newActiveDescendant - The new active descendant element.
   * @param previousActiveDescendant - The previous active descendant element.
   * @param directlyActivated - Whether the active descendant was directly activated (e.g., by a keyboard event).
   */
  onActiveDescendantChanged?: (
    newActiveDescendant: HTMLElement | undefined,
    previousActiveDescendant: HTMLElement | undefined,
    directlyActivated: boolean,
  ) => void
  /**
   * Private API for use internally only. Adds the ability to switch between
   * `active-descendant` and roving tabindex.
   *
   * By default, FilteredActionList uses `aria-activedescendant` to manage focus.
   *
   * Roving tabindex is an alternative focus management method that moves
   * focus to the list items themselves instead of keeping focus on the input.
   *
   * Improper usage can lead to inaccessible experiences, so this prop should be used with caution.
   *
   * For usage, refer to the documentation:
   *
   * WAI-ARIA `aria-activedescendant`: https://www.w3.org/TR/wai-aria-1.2/#aria-activedescendant
   *
   * Roving Tabindex: https://www.w3.org/WAI/ARIA/apg/practices/keyboard-interface/#kbd_roving_tabindex
   *
   * @default 'active-descendant'
   */
  _PrivateFocusManagement?: 'roving-tabindex' | 'active-descendant'
  /**
   * If true, disables selecting items when hovering over them with the mouse.
   *
   * @default false
   */
  disableSelectOnHover?: boolean
  /**
   * If true, focus remains where it was and the user must interact to move focus.
   * If false, sets initial focus to the first item in the list when rendered, enabling keyboard navigation immediately.
   *
   * @default false
   */
  setInitialFocus?: boolean
  /**
   * Set to true to allow focus to move to elements that are dynamically prepended to the container.
   *
   * @default false
   */
  focusPrependedElements?: boolean
  /**
   * Determines the scroll behavior of the container when an item is focused.
   *
   * @default 'auto'
   */
  scrollBehavior?: ScrollBehavior
  /**
   * If true, enables client-side list virtualization. Only the visible items (plus a small
   * overscan buffer) are rendered in the DOM, dramatically improving performance for large lists.
   *
   * This is a purely client-side optimization — it does not require server-side pagination.
   * The consumer can still pass all items at once; the component will only render what is visible.
   *
   * Recommended for lists with more than 100 items.
   *
   * Note: Has no effect when `groupMetadata` is provided, as grouped lists are
   * typically small enough not to need virtualization.
   *
   * @default false
   */
  virtualized?: boolean
}

export function FilteredActionList({
  loading = false,
  placeholderText,
  filterValue: externalFilterValue,
  loadingType = FilteredActionListLoadingTypes.bodySpinner,
  onFilterChange,
  onListContainerRefChanged,
  onInputRefChanged,
  items,
  textInputProps,
  inputRef: providedInputRef,
  scrollContainerRef: providedScrollContainerRef,
  groupMetadata,
  showItemDividers,
  message,
  messageText,
  className,
  selectionVariant,
  announcementsEnabled = true,
  fullScreenOnNarrow,
  onSelectAllChange,
  actionListProps,
  focusOutBehavior = 'wrap',
  _PrivateFocusManagement = 'active-descendant',
  onActiveDescendantChanged,
  disableSelectOnHover = false,
  setInitialFocus = false,
  focusPrependedElements,
  scrollBehavior,
  virtualized = false,
  ...listProps
}: FilteredActionListProps): JSX.Element {
  if (__DEV__) {
    if (virtualized && groupMetadata?.length) {
      // eslint-disable-next-line no-console
      console.warn(
        'FilteredActionList: `virtualized` has no effect when `groupMetadata` is provided. ' +
          'Grouped lists are rendered without virtualization.',
      )
    }
  }

  // Virtualization is disabled when groups are present — grouped lists render
  // normally regardless of the `virtualized` prop.
  const isVirtualized = virtualized && !groupMetadata?.length

  const [filterValue, setInternalFilterValue] = useProvidedStateOrCreate(externalFilterValue, undefined, '')
  const onInputChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const value = e.target.value
      onFilterChange(value, e)
      setInternalFilterValue(value)
    },
    [onFilterChange, setInternalFilterValue],
  )

  const inputAndListContainerRef = useRef<HTMLDivElement>(null)
  const listRef = useRef<HTMLUListElement | null>(null)

  const scrollContainerRef = useRef<HTMLDivElement>(null)
  const mergedScrollContainerRef = useMergedRefs(scrollContainerRef, providedScrollContainerRef)

  const inputRef = useRef<HTMLInputElement>(null)
  const mergedInputRef = useMergedRefs(inputRef, providedInputRef)

  const usingRovingTabindex = _PrivateFocusManagement === 'roving-tabindex'
  const [listContainerElement, setListContainerElement] = useState<HTMLUListElement | null>(null)
  const activeDescendantRef = useRef<HTMLElement>()

  const listId = useId(actionListProps?.id)
  const inputDescriptionTextId = useId()
  const [isInputFocused, setIsInputFocused] = useState(false)

  const selectAllChecked = items.length > 0 && items.every(item => item.selected)
  const selectAllIndeterminate = !selectAllChecked && items.some(item => item.selected)

  const selectAllLabelText = selectAllChecked ? 'Deselect all' : 'Select all'

  const getItemListForEachGroup = useCallback(
    (groupId: string) => {
      const itemsInGroup = []
      for (const item of items) {
        // Look up the group associated with the current item.
        if (item.groupId === groupId) {
          itemsInGroup.push(item)
        }
      }
      return itemsInGroup
    },
    [items],
  )

  const onInputKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLInputElement>) => {
      if (event.key === 'ArrowDown') {
        if (listRef.current) {
          const firstSelectedItem = listRef.current.querySelector('[role="option"]') as HTMLElement | undefined
          firstSelectedItem?.focus()

          event.preventDefault()
        }
      } else if (event.key === 'Enter') {
        let firstItem
        // If there are groups, it's not guaranteed that the first item is the actual first item in the first -
        // as groups are rendered in the order of the groupId provided
        if (groupMetadata) {
          let firstGroupIndex = 0

          for (let i = 0; i < groupMetadata.length; i++) {
            if (getItemListForEachGroup(groupMetadata[i].groupId).length > 0) {
              break
            } else {
              firstGroupIndex++
            }
          }

          const firstGroup = groupMetadata[firstGroupIndex].groupId
          firstItem = items.filter(item => item.groupId === firstGroup)[0]
        } else {
          firstItem = items[0]
        }
        if (firstItem.onAction) {
          firstItem.onAction(firstItem, event)
          event.preventDefault()
        }
      }
    },
    [items, groupMetadata, getItemListForEachGroup],
  )

  const onInputKeyPress: KeyboardEventHandler = useCallback(
    (event: React.KeyboardEvent<HTMLInputElement>) => {
      if (event.key === 'Enter' && activeDescendantRef.current) {
        event.preventDefault()
        event.nativeEvent.stopImmediatePropagation()

        // Forward Enter key press to active descendant so that item gets activated
        const activeDescendantEvent = new KeyboardEvent(event.type, event.nativeEvent)
        activeDescendantRef.current.dispatchEvent(activeDescendantEvent)
      }
    },
    [activeDescendantRef],
  )

  const listContainerRefCallback = useCallback(
    (node: HTMLUListElement | null) => {
      listRef.current = node
      setListContainerElement(node)
      onListContainerRefChanged?.(node)
    },
    [onListContainerRefChanged],
  )
  useEffect(() => {
    // eslint-disable-next-line react-you-might-not-need-an-effect/no-pass-data-to-parent
    onInputRefChanged?.(inputRef)
  }, [onInputRefChanged])

  // Matches the most common ActionList.Item height (single-line text + description).
  // Items are measured dynamically via `measureElement`, so this only affects the
  // initial total-height estimate before items scroll into view.
  const DEFAULT_VIRTUAL_ITEM_HEIGHT = 32

  // eslint-disable-next-line react-hooks/incompatible-library
  const virtualizer = useVirtualizer({
    count: items.length,
    getScrollElement: () => scrollContainerRef.current,
    estimateSize: () => DEFAULT_VIRTUAL_ITEM_HEIGHT,
    overscan: 10,
    enabled: isVirtualized,
    getItemKey: index => {
      // `measureElement` from @tanstack/react-virtual can invoke this with an index
      // whose item has just been removed (e.g. during a filter that shrinks `items`),
      // so guard against `items[index]` being undefined.
      const item = items[index] as ItemInput | undefined
      if (!item) return index.toString()
      return item.key ?? item.id?.toString() ?? index.toString()
    },
    measureElement: el => (el as HTMLElement).scrollHeight,
  })

  const virtualItems = isVirtualized ? virtualizer.getVirtualItems() : undefined

  const virtualizedItemEntries = useMemo(() => {
    if (!isVirtualized || !virtualItems) return undefined
    return virtualItems.map(virtualItem => {
      const item = items[virtualItem.index]
      return {virtualItem, item, index: virtualItem.index}
    })
  }, [isVirtualized, virtualItems, items])

  useFocusZone(
    !usingRovingTabindex
      ? {
          containerRef: {current: listContainerElement},
          bindKeys: FocusKeys.ArrowVertical | FocusKeys.PageUpDown,
          // With virtualization, only a subset of items exists in the DOM at any time.
          // 'wrap' would cycle focus within the visible window instead of reaching the
          // true end of the list. 'stop' lets the virtualizer's scrollToIndex bring
          // the correct items into view when navigating past the rendered boundaries.
          focusOutBehavior: isVirtualized ? 'stop' : focusOutBehavior,
          focusableElementFilter: element => {
            return !(element instanceof HTMLInputElement)
          },
          activeDescendantFocus: inputRef,
          onActiveDescendantChanged: (current, previous, directlyActivated) => {
            activeDescendantRef.current = current

            if (isVirtualized && current) {
              const index = current.getAttribute('data-index')
              const range = virtualizer.range
              if (index !== null && range && (Number(index) < range.startIndex || Number(index) >= range.endIndex)) {
                virtualizer.scrollToIndex(Number(index), {align: 'auto'})
              }
            }

            if (current && scrollContainerRef.current && (directlyActivated || focusPrependedElements)) {
              scrollIntoView(current, scrollContainerRef.current, {
                ...menuScrollMargins,
                behavior: scrollBehavior,
              })
            }

            onActiveDescendantChanged?.(current, previous, directlyActivated)
          },
          focusInStrategy: setInitialFocus ? 'initial' : 'previous',
          ignoreHoverEvents: disableSelectOnHover,
          focusPrependedElements,
        }
      : undefined,
    [listContainerElement, usingRovingTabindex, onActiveDescendantChanged, focusPrependedElements, isVirtualized],
  )

  useEffect(() => {
    if (activeDescendantRef.current && scrollContainerRef.current) {
      scrollIntoView(activeDescendantRef.current, scrollContainerRef.current, {
        ...menuScrollMargins,
        behavior: scrollBehavior,
      })
    }
  }, [items, scrollBehavior])

  useEffect(() => {
    // eslint-disable-next-line react-you-might-not-need-an-effect/no-event-handler
    if (usingRovingTabindex) {
      const inputAndListContainerElement = inputAndListContainerRef.current
      if (!inputAndListContainerElement) return
      const list = listRef.current
      if (!list) return

      // Listen for focus changes within the container
      const handleFocusIn = (event: FocusEvent) => {
        if (event.target === inputRef.current || list.contains(event.target as Node)) {
          setIsInputFocused(inputRef.current && inputRef.current === document.activeElement ? true : false)
        }
      }

      inputAndListContainerElement.addEventListener('focusin', handleFocusIn)

      return () => {
        inputAndListContainerElement.removeEventListener('focusin', handleFocusIn)
      }
    }
  }, [items, listContainerElement, usingRovingTabindex]) // Re-run when items change to update active indicators

  useEffect(() => {
    // eslint-disable-next-line react-you-might-not-need-an-effect/no-event-handler
    if (usingRovingTabindex && !loading) {
      // eslint-disable-next-line react-you-might-not-need-an-effect/no-adjust-state-on-prop-change
      setIsInputFocused(inputRef.current && inputRef.current === document.activeElement ? true : false)
    }
  }, [loading, usingRovingTabindex])

  const onInputFocus = useAnnouncements(
    items,
    listRef,
    inputRef,
    announcementsEnabled,
    loading,
    messageText,
    _PrivateFocusManagement,
    filterValue,
  )
  useScrollFlash(scrollContainerRef)

  const handleSelectAllChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      if (onSelectAllChange) {
        onSelectAllChange(e.target.checked)
      }
    },
    [onSelectAllChange],
  )

  const [bodyLoaderHeight, setBodyLoaderHeight] = useState<number | undefined>(undefined)
  const showBodyLoader = loading && loadingType.appearsInBody && bodyLoaderHeight !== undefined
  const measureBodyLoaderHeight = useCallback(() => {
    setBodyLoaderHeight(scrollContainerRef.current?.clientHeight)
  }, [])
  useLayoutEffect(() => {
    if (!showBodyLoader) {
      measureBodyLoaderHeight()
    }
  }, [showBodyLoader, measureBodyLoaderHeight])
  // Preserve the last content height without measuring the loader itself.
  useResizeObserver(measureBodyLoaderHeight, scrollContainerRef, [], !showBodyLoader)
  // The list is not rendered while the body shows a loader or a message, so the input must not reference it
  const isListRendered = !showBodyLoader && !message

  function getBodyContent() {
    if (showBodyLoader) {
      return <FilteredActionListBodyLoader loadingType={loadingType} height={bodyLoaderHeight} />
    }
    if (message) {
      return message
    }
    let firstGroupIndex = 0

    const renderListItems = () => {
      if (groupMetadata?.length) {
        return groupMetadata.map((group, index) => {
          if (index === firstGroupIndex && getItemListForEachGroup(group.groupId).length === 0) {
            firstGroupIndex++
          }
          return (
            <ActionList.Group key={index}>
              <ActionList.GroupHeading variant={group.header?.variant ? group.header.variant : undefined}>
                {group.header?.title ? group.header.title : `Group ${group.groupId}`}
              </ActionList.GroupHeading>
              {getItemListForEachGroup(group.groupId).map(({key: itemKey, ...item}, itemIndex) => {
                const key = itemKey ?? item.id?.toString() ?? itemIndex.toString()
                return (
                  <MappedActionListItem
                    key={key}
                    className={clsx(classes.ActionListItem, 'className' in item ? item.className : undefined)}
                    data-input-focused={isInputFocused ? '' : undefined}
                    data-first-child={index === firstGroupIndex && itemIndex === 0 ? '' : undefined}
                    {...item}
                    renderItem={listProps.renderItem}
                  />
                )
              })}
            </ActionList.Group>
          )
        })
      }

      if (isVirtualized && virtualizedItemEntries) {
        return virtualizedItemEntries.map(({virtualItem, item: {key: itemKey, ...item}, index}) => {
          const key = itemKey ?? item.id?.toString() ?? index.toString()
          return (
            <MappedActionListItem
              key={key}
              className={clsx(classes.ActionListItem, 'className' in item ? item.className : undefined)}
              data-input-focused={isInputFocused ? '' : undefined}
              data-first-child={index === 0 ? '' : undefined}
              data-index={virtualItem.index}
              ref={(node: HTMLLIElement | null) => {
                if (node) {
                  virtualizer.measureElement(node)
                }
              }}
              style={{
                position: 'absolute' as const,
                top: 0,
                left: 0,
                right: 0,
                transform: `translateY(${virtualItem.start}px)`,
              }}
              {...item}
              renderItem={listProps.renderItem}
            />
          )
        })
      }

      return items.map(({key: itemKey, ...item}, index) => {
        const key = itemKey ?? item.id?.toString() ?? index.toString()
        return (
          <MappedActionListItem
            key={key}
            className={clsx(classes.ActionListItem, 'className' in item ? item.className : undefined)}
            data-input-focused={isInputFocused ? '' : undefined}
            data-first-child={index === 0 ? '' : undefined}
            {...item}
            renderItem={listProps.renderItem}
          />
        )
      })
    }

    const actionListContent = (
      <ActionList
        ref={usingRovingTabindex ? listRef : listContainerRefCallback}
        showDividers={showItemDividers}
        selectionVariant={selectionVariant}
        {...listProps}
        {...actionListProps}
        role="listbox"
        id={listId}
        className={clsx(classes.ActionList, actionListProps?.className)}
        // When virtualized, the ActionList needs `position: relative` so that absolutely-positioned
        // virtual items are placed correctly, and its `height` must equal the total virtual content
        // size so the scroll container produces the right scrollbar.
        // These styles are independent of SelectPanel's `height`/`width` props, which control the
        // outer overlay dimensions, not the list content area.
        style={
          isVirtualized
            ? {
                ...actionListProps?.style,
                height: virtualizer.getTotalSize(),
                position: 'relative' as const,
              }
            : actionListProps?.style
        }
      >
        {renderListItems()}
      </ActionList>
    )

    // Use ActionListContainerContext.Provider only for the old behavior (when feature flag is disabled)
    if (usingRovingTabindex) {
      return (
        <ActionListContainerContext.Provider
          value={{
            container: 'FilteredActionList',
            listRole: 'listbox',
            selectionAttribute: 'aria-selected',
            selectionVariant,
            enableFocusZone: true,
          }}
        >
          {actionListContent}
        </ActionListContainerContext.Provider>
      )
    } else {
      return actionListContent
    }
  }

  return (
    <div
      ref={inputAndListContainerRef}
      className={clsx(className, classes.Root)}
      data-testid="filtered-action-list"
      data-component="FilteredActionList"
    >
      <FilteredActionListInput
        inputRef={mergedInputRef}
        onInputFocus={onInputFocus}
        value={filterValue}
        onInputChange={onInputChange}
        onInputKeyPress={onInputKeyPress}
        onInputKeyDown={usingRovingTabindex ? onInputKeyDown : undefined}
        placeholderText={placeholderText}
        listId={isListRendered ? listId : undefined}
        inputDescriptionTextId={inputDescriptionTextId}
        loading={loading && !loadingType.appearsInBody}
        fullScreenOnNarrow={fullScreenOnNarrow}
        {...textInputProps}
      />
      <VisuallyHidden id={inputDescriptionTextId}>Items will be filtered as you type</VisuallyHidden>
      {onSelectAllChange !== undefined && (
        <div className={classes.SelectAllContainer} data-component="FilteredActionList.SelectAll">
          <Checkbox
            id="select-all-checkbox"
            className={classes.SelectAllCheckbox}
            checked={selectAllChecked}
            indeterminate={selectAllIndeterminate}
            onChange={handleSelectAllChange}
            data-component="FilteredActionList.SelectAllCheckbox"
          />
          <label
            className={classes.SelectAllLabel}
            htmlFor="select-all-checkbox"
            data-component="FilteredActionList.SelectAllLabel"
          >
            {selectAllLabelText}
          </label>
        </div>
      )}
      <div ref={mergedScrollContainerRef} className={classes.Container}>
        {getBodyContent()}
      </div>
    </div>
  )
}
const MappedActionListItem = forwardRef<HTMLLIElement, ItemInput & {renderItem?: RenderItemFn}>((item, ref) => {
  // keep backward compatibility for renderItem
  // escape hatch for custom Item rendering
  if (typeof item.renderItem === 'function') return item.renderItem(item)

  const {
    id,
    description,
    descriptionVariant,
    text,
    trailingVisual: TrailingVisual,
    leadingVisual: LeadingVisual,
    trailingText,
    trailingIcon: TrailingIcon,
    onAction,
    children,
    ...rest
  } = item

  return (
    <ActionList.Item
      role="option"
      // @ts-ignore - for now
      onSelect={(e: React.MouseEvent<HTMLElement> | React.KeyboardEvent<HTMLElement>) => {
        if (typeof onAction === 'function')
          onAction(item, e as React.MouseEvent<HTMLDivElement> | React.KeyboardEvent<HTMLDivElement>)
      }}
      data-id={id}
      ref={ref}
      {...rest}
    >
      {LeadingVisual ? (
        <ActionList.LeadingVisual>
          <LeadingVisual />
        </ActionList.LeadingVisual>
      ) : null}
      {children}
      {text}
      {description ? <ActionList.Description variant={descriptionVariant}>{description}</ActionList.Description> : null}
      {TrailingVisual ? (
        <ActionList.TrailingVisual>
          {typeof TrailingVisual !== 'string' && isValidElementType(TrailingVisual) ? (
            <TrailingVisual />
          ) : (
            TrailingVisual
          )}
        </ActionList.TrailingVisual>
      ) : TrailingIcon || trailingText ? (
        <ActionList.TrailingVisual>
          {trailingText}
          {TrailingIcon && <TrailingIcon />}
        </ActionList.TrailingVisual>
      ) : null}
    </ActionList.Item>
  )
})

FilteredActionList.displayName = 'FilteredActionList'
