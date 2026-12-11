import {SearchIcon, TriangleDownIcon, XIcon, type IconProps} from '@primer/octicons-react'
import React, {useCallback, useEffect, useMemo, useRef, useState, type JSX} from 'react'
import type {AnchoredOverlayProps} from '../AnchoredOverlay'
import type {AnchoredOverlayWrapperAnchorProps} from '../AnchoredOverlay/AnchoredOverlay'
import type {FilteredActionListProps} from '../FilteredActionList'
import {FilteredActionList} from '../FilteredActionList'
import type {OverlayProps} from '../Overlay'
import type {TextInputProps} from '../TextInput'
import type {ItemProps, ItemInput} from './'
import {ComposableSelectPanelMessage} from './SelectPanelMessage'
import Heading from '../Heading'

import {Button, IconButton, LinkButton} from '../Button'
import {useProvidedRefOrCreate} from '../hooks'
import {useId} from '../hooks/useId'
import {useProvidedStateOrCreate} from '../hooks/useProvidedStateOrCreate'
import useSafeTimeout from '../hooks/useSafeTimeout'
import type {FilteredActionListLoadingType} from '../FilteredActionList/FilteredActionListLoaders'
import {FilteredActionListLoadingTypes} from '../FilteredActionList/FilteredActionListLoaders'
import {useFeatureFlag} from '../FeatureFlags'
import {announceFromElement} from '@primer/live-region-element'
import classes from './SelectPanel.module.css'
import {clsx} from 'clsx'
import {debounce} from '@github/mini-throttle'
import {useResponsiveValue} from '../hooks/useResponsiveValue'
import type {ButtonProps, LinkButtonProps} from '../Button/types'
import {Banner} from '../Banner'
import {useFormControlContext} from '../FormControl/_FormControlContext'
import {announceLoading, preventBubbling} from './utils/utils'
import type {InitialLoadingType, SelectPanelMultiSelection, SelectPanelSingleSelection} from './types'
import {SelectPanelContext} from './SelectPanelContext'
import {useSelectPanel} from './useSelectPanel'
import {ConfiguredSelectPanelOverlay} from './SelectPanelOverlay'
import {ConfiguredSelectPanelCollection} from './ConfiguredSelectPanelAdapter'
import {useConfiguredNativeOverlay} from './platform/configuredNativeCompatibility'
import {NativeSelectPanelProvider} from './platform/NativeSelectPanelProvider'
import {useNativeSelectPanel} from './platform/NativeSelectPanelContext'
import nativeClasses from './platform/PlatformSelectPanel.module.css'
import {areItemsEqual, isMultiSelectVariant, getSelectedItems} from '../internal/selectPanelSelection'
import {
  SelectPanelRoot,
  SelectPanelTrigger,
  SelectPanelOverlay,
  SelectPanelContent,
  SelectPanelHeader,
  SelectPanelTitle,
  SelectPanelDescription,
  SelectPanelSearchInput,
  SelectPanelList,
  SelectPanelItem,
  SelectPanelGroup,
  SelectPanelFooter,
} from './SelectPanelParts'
import {SelectPanelLoading} from './SelectPanelLoading'
import {
  SelectPanelBackButton,
  SelectPanelCancelButton,
  SelectPanelClearSearchButton,
  SelectPanelClearSelectionButton,
  SelectPanelCloseButton,
  SelectPanelForm,
  SelectPanelSubmitButton,
} from './SelectPanelActions'

export type {InitialLoadingType} from './types'

// we add a delay so that it does not interrupt default screen reader announcement and queues after it
const LONG_DELAY_MS = 1000
const EMPTY_MESSAGE = {
  title: 'No items available',
  description: '',
}

const DefaultEmptyMessage = (
  <ComposableSelectPanelMessage variant="empty" title={EMPTY_MESSAGE.title} key="empty-message">
    {EMPTY_MESSAGE.description}
  </ComposableSelectPanelMessage>
)

export type SelectPanelSecondaryAction =
  | React.ReactElement<typeof SecondaryButton>
  | React.ReactElement<typeof SecondaryLink>

interface SelectPanelBaseProps {
  // TODO: Make `title` required in the next major version
  /**
   * A descriptive title for the panel.
   *
   * @default 'Select an item' for single-select, 'Select items' for multi-select
   */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  title?: string | React.ReactElement<any>
  /**
   * When provided, a subtitle is displayed below the title.
   */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  subtitle?: string | React.ReactElement<any>
  /**
   * Called when the panel opens or closes, with the new open state and the gesture that caused it.
   */
  onOpenChange: (
    open: boolean,
    gesture: 'anchor-click' | 'anchor-key-press' | 'click-outside' | 'escape' | 'selection' | 'cancel',
  ) => void
  /**
   * Secondary action rendered in the footer of the panel. Use `SelectPanel.SecondaryActionButton` or `SelectPanel.SecondaryActionLink`.
   */
  secondaryAction?: SelectPanelSecondaryAction
  /**
   * Text shown in the anchor when no items are selected.
   */
  placeholder?: string
  // TODO: Make `inputLabel` required in next major version
  /**
   * The `aria-label` for the filter input.
   *
   * @default The value of `placeholderText`
   */
  inputLabel?: string
  /**
   * Props passed to the internal `Overlay`. See [Overlay props](/react/Overlay#props).
   */
  overlayProps?: Partial<OverlayProps>
  /**
   * The loading indicator shown in the list body before items load for the first time. Later loads show a spinner in the filter input.
   *
   * @default 'spinner'
   */
  initialLoadingType?: InitialLoadingType
  className?: string
  /**
   * Notice displayed at the top of the panel.
   */
  notice?: {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    text: string | React.ReactElement<any>
    variant: 'info' | 'warning' | 'error'
  }
  /**
   * Message displayed in the panel for errors or empty results. When omitted and there are no items, a default empty message is shown.
   */
  message?: {
    title: string
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    body: string | React.ReactElement<any>
    variant: 'empty' | 'error' | 'warning'
    icon?: React.ComponentType<IconProps>
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    action?: React.ReactElement<any>
  }
  /**
   * Content rendered in the footer of the panel. Use `secondaryAction` instead.
   *
   * @deprecated Use `secondaryAction` instead.
   */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  footer?: string | React.ReactElement<any>
  /**
   * Whether to display the selected items at the top of the list.
   *
   * @default true
   */
  showSelectedOptionsFirst?: boolean
  /**
   * Whether to disable fullscreen behavior on narrow viewports.
   * When `true`, the panel will maintain its anchored position regardless of viewport size.
   * When `false`, the panel will go fullscreen on narrow viewports (if feature flag is enabled).
   * @default undefined (uses feature flag default)
   */
  disableFullscreenOnNarrow?: boolean
  /**
   * When `true` on a multi-select panel, displays a checkbox that selects or deselects all visible items. Its label switches between "Select all" and "Deselect all", and it shows an indeterminate state when some items are selected.
   *
   * @default false
   */
  showSelectAll?: boolean
  /**
   * Set to true to allow focus to move to elements that are dynamically prepended to the container.
   *
   * @default false
   */
  focusPrependedElements?: boolean
}

// onCancel is optional with variant=anchored, but required with variant=modal
type SelectPanelVariantProps =
  | {
      /**
       * Whether the panel is anchored to its trigger or opens as a modal dialog.
       *
       * @default 'anchored'
       */
      variant?: 'anchored'
      /**
       * Called when the user presses the cancel or close button, or clicks outside a modal panel. Required when `variant` is `'modal'`.
       */
      onCancel?: () => void
    }
  | {
      /**
       * Whether the panel is anchored to its trigger or opens as a modal dialog.
       *
       * @default 'anchored'
       */
      variant: 'modal'
      /**
       * Called when the user presses the cancel or close button, or clicks outside a modal panel. Required when `variant` is `'modal'`.
       */
      onCancel: () => void
    }

export type SelectPanelProps = SelectPanelBaseProps &
  Omit<FilteredActionListProps, 'selectionVariant' | 'variant' | 'message'> &
  Pick<
    AnchoredOverlayProps,
    'open' | 'height' | 'width' | 'align' | 'displayInViewport' | 'cssAnchorPositioningSettings'
  > &
  AnchoredOverlayWrapperAnchorProps &
  (SelectPanelSingleSelection | SelectPanelMultiSelection) &
  SelectPanelVariantProps

const closeButtonProps = {'aria-label': 'Cancel and close'}

const defaultRenderAnchor: NonNullable<SelectPanelProps['renderAnchor']> = props => {
  const {children, ...rest} = props
  return (
    <Button trailingAction={TriangleDownIcon} {...rest}>
      {children}
    </Button>
  )
}

function Panel({
  Collection = FilteredActionList,
  composable = false,
  open,
  onOpenChange,
  renderAnchor = defaultRenderAnchor,
  anchorRef: externalAnchorRef,
  placeholder,
  placeholderText = 'Filter items',
  inputLabel = placeholderText,
  selected,
  title = isMultiSelectVariant(selected) ? 'Select items' : 'Select an item',
  subtitle,
  onSelectedChange,
  filterValue: externalFilterValue,
  onFilterChange: externalOnFilterChange,
  items,
  footer,
  textInputProps,
  overlayProps,
  loading,
  initialLoadingType = 'spinner',
  className,
  height,
  width,
  id,
  anchorId: externalAnchorId,
  message,
  notice,
  onCancel,
  variant = 'anchored',
  secondaryAction,
  showSelectedOptionsFirst = true,
  disableFullscreenOnNarrow,
  align,
  showSelectAll = false,
  focusPrependedElements,
  virtualized,
  displayInViewport,
  cssAnchorPositioningSettings,
  validationStatus: _validationStatus,
  ...listProps
}: SelectPanelProps & {
  Collection?: React.ComponentType<FilteredActionListProps>
  composable?: boolean
  validationStatus?: TextInputProps['validationStatus']
}): JSX.Element {
  const native = useNativeSelectPanel()
  const titleId = useId()
  const subtitleId = useId()
  const [filterValue, setInternalFilterValue] = useProvidedStateOrCreate(externalFilterValue, undefined, '')
  const {safeSetTimeout, safeClearTimeout} = useSafeTimeout()
  const loadingDelayTimeoutId = useRef<number | null>(null)
  const loadingManagedInternally = loading === undefined
  const loadingManagedExternally = !loadingManagedInternally
  const [loadingState, setLoadingState] = useState(() => ({
    dataLoadedOnce: items.length > 0,
    isLoading: loadingManagedInternally && open && items.length === 0,
    items,
    open,
  }))

  if (loadingState.items !== items || loadingState.open !== open) {
    let {dataLoadedOnce, isLoading} = loadingState

    if (loadingState.items !== items) {
      if (loadingManagedExternally) {
        dataLoadedOnce ||= items.length > 0
      } else if (isLoading || items.length > 0) {
        dataLoadedOnce = true
        isLoading = false
      }
    }

    if (loadingState.open !== open && open && loadingManagedInternally && !dataLoadedOnce && items.length === 0) {
      isLoading = true
    }

    setLoadingState({
      dataLoadedOnce,
      isLoading,
      items,
      open,
    })
  }

  const {dataLoadedOnce, isLoading} = loadingState
  const [inputRef, setInputRef] = React.useState<React.RefObject<HTMLInputElement | null> | null>(null)
  const [listContainerElement, setListContainerElement] = useState<HTMLElement | null>(null)
  const [needsNoItemsAnnouncement, setNeedsNoItemsAnnouncement] = useState<boolean>(false)
  const isNarrowScreenSize = useResponsiveValue({narrow: true, regular: false, wide: false}, false)
  const itemsAreEmpty = items.length === 0
  const [sortState, setSortState] = useState(() => ({
    itemsWereEmpty: itemsAreEmpty,
    open,
    selected: getSelectedItems(selected),
  }))

  if (sortState.open !== open || sortState.itemsWereEmpty !== itemsAreEmpty) {
    const shouldResetSelection = sortState.open !== open || (sortState.itemsWereEmpty && !itemsAreEmpty)

    setSortState({
      itemsWereEmpty: itemsAreEmpty,
      open,
      selected: shouldResetSelection ? getSelectedItems(selected) : sortState.selected,
    })
  }

  const selectedOnSort = sortState.selected
  const initialHeightRef = useRef(0)
  const initialScaleRef = useRef(1)
  const noticeRef = useRef<HTMLDivElement>(null)
  const [isKeyboardVisible, setIsKeyboardVisible] = useState(false)
  const [availablePanelHeight, setAvailablePanelHeight] = useState<number | undefined>(undefined)
  const KEYBOARD_VISIBILITY_THRESHOLD = 10

  const featureFlagFullScreenOnNarrow = useFeatureFlag('primer_react_select_panel_fullscreen_on_narrow')
  const legacyContrast = useFeatureFlag('primer_react_select_panel_legacy_contrast')
  const usingFullScreenOnNarrow = disableFullscreenOnNarrow ? false : featureFlagFullScreenOnNarrow
  const shouldOrderSelectedFirst =
    useFeatureFlag('primer_react_select_panel_order_selected_at_top') && showSelectedOptionsFirst
  const {isReferenced, labelId} = useFormControlContext()
  const anchorId = externalAnchorId ?? id
  const selectedValueId = anchorId ? `${anchorId}-selected-value` : undefined

  // Single select modals work differently, they have an intermediate state where the user has selected an item but
  // has not yet confirmed the selection. This is the only time the user can cancel the selection.
  const isSingleSelectModal = variant === 'modal' && !isMultiSelectVariant(selected)
  const selectedForSingleSelectModal = isSingleSelectModal && !isMultiSelectVariant(selected) ? selected : undefined
  const [intermediateSelectionState, setIntermediateSelectionState] = useState(() => ({
    isSingleSelectModal,
    open,
    selected,
    value: selectedForSingleSelectModal,
  }))

  if (
    intermediateSelectionState.isSingleSelectModal !== isSingleSelectModal ||
    intermediateSelectionState.open !== open ||
    intermediateSelectionState.selected !== selected
  ) {
    setIntermediateSelectionState({
      isSingleSelectModal,
      open,
      selected,
      value: selectedForSingleSelectModal,
    })
  }

  const intermediateSelected = intermediateSelectionState.value

  const onListContainerRefChanged: FilteredActionListProps['onListContainerRefChanged'] = useCallback(
    (node: HTMLElement | null) => {
      setListContainerElement(node)
      if (!node && needsNoItemsAnnouncement) {
        setNeedsNoItemsAnnouncement(false)
      }
    },
    [needsNoItemsAnnouncement],
  )

  const onInputRefChanged = useCallback(
    (ref: React.RefObject<HTMLInputElement | null>) => {
      setInputRef(ref)
    },
    [setInputRef],
  )

  const resetSort = useCallback(() => {
    const nextSelected = getSelectedItems(selected)
    setSortState(current => {
      if (current.selected === nextSelected) {
        return current
      }

      return {...current, selected: nextSelected}
    })
  }, [selected])

  const onFilterChange: FilteredActionListProps['onFilterChange'] = useCallback(
    (value, e) => {
      if (loadingManagedInternally) {
        if (loadingDelayTimeoutId.current) {
          safeClearTimeout(loadingDelayTimeoutId.current)
        }

        if (dataLoadedOnce) {
          // If data has already been loaded once, delay the spinner a bit. This also helps
          // not show and then immediately hide the spinner if items are loaded quickly, i.e.
          // not async.

          loadingDelayTimeoutId.current = safeSetTimeout(() => {
            setLoadingState(current => {
              return current.isLoading ? current : {...current, isLoading: true}
            })
            announceLoading()
          }, LONG_DELAY_MS)
        } else {
          // If this is the first data load and there are no items, show the loading spinner
          // immediately

          if (items.length === 0) {
            setLoadingState(current => {
              return current.isLoading ? current : {...current, isLoading: true}
            })
          }

          // We still want to announce if loading is taking too long
          loadingDelayTimeoutId.current = safeSetTimeout(() => {
            announceLoading()
          }, LONG_DELAY_MS)
        }
      }

      externalOnFilterChange(value, e)
      setInternalFilterValue(value)
      if (!value) {
        resetSort()
      }
    },
    [
      loadingManagedInternally,
      externalOnFilterChange,
      setInternalFilterValue,
      dataLoadedOnce,
      safeSetTimeout,
      safeClearTimeout,
      items.length,
      resetSort,
    ],
  )

  // Pre-compute a Set of item IDs in the current filtered view for O(1) lookups
  const itemsInViewSet = useMemo(() => {
    const set = new Set<string | number | ItemInput>()
    for (const item of items) {
      if (item.id !== undefined) {
        set.add(item.id)
      } else {
        set.add(item)
      }
    }
    return set
  }, [items])

  const handleSelectAllChange = useCallback(
    (checked: boolean) => {
      // Exit early if not in multi-select mode
      if (!isMultiSelectVariant(selected)) {
        return
      }

      const multiSelectOnChange = onSelectedChange as SelectPanelMultiSelection['onSelectedChange']
      const selectedArray = selected as ItemInput[]

      // Use Set for O(1) lookup instead of O(n) items.some()
      const selectedItemsNotInFilteredView = selectedArray.filter((selectedItem: ItemInput) => {
        if (selectedItem.id !== undefined) {
          return !itemsInViewSet.has(selectedItem.id)
        }
        return !itemsInViewSet.has(selectedItem)
      })

      if (checked) {
        multiSelectOnChange([...selectedItemsNotInFilteredView, ...items])
      } else {
        multiSelectOnChange(selectedItemsNotInFilteredView)
      }
    },
    [items, itemsInViewSet, onSelectedChange, selected],
  )

  // disable body scroll when the panel is open in modal mode or on narrow screens
  useEffect(() => {
    // eslint-disable-next-line react-you-might-not-need-an-effect/no-event-handler
    if (!native.dialog && open && (variant === 'modal' || (isNarrowScreenSize && usingFullScreenOnNarrow))) {
      const bodyOverflowStyle = document.body.style.overflow || ''
      // If the body is already set to overflow: hidden, it likely means
      // that there is already a modal open. In that case, we should bail
      // so we don't re-enable scroll after the second dialog is closed.
      if (bodyOverflowStyle === 'hidden') {
        return
      }

      document.body.style.overflow = 'hidden'

      return () => {
        document.body.style.overflow = bodyOverflowStyle
      }
    }
  }, [isNarrowScreenSize, open, usingFullScreenOnNarrow, variant, native.dialog])

  useEffect(() => {
    // eslint-disable-next-line react-you-might-not-need-an-effect/no-event-handler
    if (open) {
      // eslint-disable-next-line react-you-might-not-need-an-effect/no-event-handler
      if (items.length === 0 && !(isLoading || loading)) {
        // we need to wait for the listContainerElement to disappear before announcing no items, otherwise it will be interrupted
        // eslint-disable-next-line react-hooks/set-state-in-effect, react-you-might-not-need-an-effect/no-adjust-state-on-prop-change
        setNeedsNoItemsAnnouncement(true)
      }
    }

    if (loadingDelayTimeoutId.current) {
      safeClearTimeout(loadingDelayTimeoutId.current)
    }

    // Only fire this effect if items have changed
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items])

  useEffect(() => {
    // eslint-disable-next-line react-you-might-not-need-an-effect/no-event-handler
    if (inputRef?.current) {
      const ref = inputRef.current

      // We would normally expect AnchoredOverlay's focus trap to automatically focus the input,
      // but for some reason the ref isn't populated until _after_ the panel is open, which is
      // too late. So, we focus manually here.
      // eslint-disable-next-line react-you-might-not-need-an-effect/no-event-handler
      if (open) {
        ref.focus()
      }
    }
  }, [inputRef, open])

  // Manage loading announcements when loadingManagedExternally
  useEffect(() => {
    // eslint-disable-next-line react-you-might-not-need-an-effect/no-event-handler
    if (loadingManagedExternally) {
      if (isLoading) {
        // Delay the announcement a bit, just in case the loading is quick
        loadingDelayTimeoutId.current = safeSetTimeout(() => {
          announceLoading()
        }, LONG_DELAY_MS)
      } else {
        // If loading is done, we can clear the loading announcement
        if (loadingDelayTimeoutId.current) {
          safeClearTimeout(loadingDelayTimeoutId.current)
        }
      }
    }
  }, [isLoading, loadingManagedExternally, safeSetTimeout, safeClearTimeout])

  // Populate panel with items on first open
  useEffect(() => {
    // eslint-disable-next-line react-you-might-not-need-an-effect/no-event-handler
    if (loadingManagedExternally) return

    // If data was already loaded once, do nothing
    // eslint-disable-next-line react-you-might-not-need-an-effect/no-event-handler
    if (dataLoadedOnce) return

    // Only load data when the panel is open
    // eslint-disable-next-line react-you-might-not-need-an-effect/no-event-handler
    if (open) {
      // Only trigger filter change event if there are no items
      // eslint-disable-next-line react-you-might-not-need-an-effect/no-event-handler
      if (items.length === 0) {
        // Trigger filter event to populate panel on first open
        // eslint-disable-next-line react-hooks/set-state-in-effect
        onFilterChange(filterValue, null)
      }
    }
  }, [open, dataLoadedOnce, onFilterChange, filterValue, items, loadingManagedExternally, listContainerElement])

  useEffect(() => {
    if (!window.visualViewport || !open || !isNarrowScreenSize) {
      return
    }

    initialHeightRef.current = window.visualViewport.height
    initialScaleRef.current = window.visualViewport.scale

    const handleViewportChange = debounce(() => {
      if (window.visualViewport) {
        const currentScale = window.visualViewport.scale
        const isZooming = currentScale !== initialScaleRef.current
        if (!isZooming) {
          const currentHeight = window.visualViewport.height
          const keyboardVisible = initialHeightRef.current - currentHeight > KEYBOARD_VISIBILITY_THRESHOLD
          setIsKeyboardVisible(keyboardVisible)
          setAvailablePanelHeight(keyboardVisible ? currentHeight : undefined)
        }
      }
    }, 100)

    // keeping this check to satisfy typescript but need eslint to ignore redundancy rule
    // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
    if (window.visualViewport) {
      // Using visualViewport to more reliably detect viewport changes across different browsers, which specifically requires these listeners
      // eslint-disable-next-line github/prefer-observers
      window.visualViewport.addEventListener('resize', handleViewportChange)
      // eslint-disable-next-line github/prefer-observers
      window.visualViewport.addEventListener('scroll', handleViewportChange)
    }

    return () => {
      if (window.visualViewport) {
        window.visualViewport.removeEventListener('resize', handleViewportChange)
        window.visualViewport.removeEventListener('scroll', handleViewportChange)
      }
      handleViewportChange.cancel()
    }
  }, [open, isNarrowScreenSize])

  useEffect(() => {
    const announceNotice = async () => {
      if (!noticeRef.current) return
      const liveRegion = document.querySelector('live-region')

      liveRegion?.clear()

      await announceFromElement(noticeRef.current, {
        from: liveRegion ? liveRegion : undefined,
      })
    }

    // eslint-disable-next-line react-you-might-not-need-an-effect/no-event-handler
    if (open && notice) {
      announceNotice()
    }
  }, [notice, open])

  const anchorRef = useProvidedRefOrCreate(externalAnchorRef)
  const onOpen: AnchoredOverlayProps['onOpen'] = useCallback(
    (gesture: Parameters<Exclude<AnchoredOverlayProps['onOpen'], undefined>>[0]) => onOpenChange(true, gesture),
    [onOpenChange],
  )

  const onCancelRequested = useCallback(() => {
    onOpenChange(false, 'cancel')
  }, [onOpenChange])

  const onClose = useCallback(
    (
      gesture: Parameters<Exclude<AnchoredOverlayProps['onClose'], undefined>>[0] | 'selection' | 'escape' | 'close',
    ) => {
      // Clicking outside should cancel the selection only on modals
      if (variant === 'modal' && gesture === 'click-outside') {
        onCancel?.()
      }
      if (gesture === 'close') {
        onCancel?.()
        onCancelRequested()
      } else {
        onOpenChange(false, gesture)
      }
    },
    [onOpenChange, variant, onCancel, onCancelRequested],
  )

  const renderMenuAnchor = useMemo(() => {
    if (renderAnchor === null) {
      return null
    }

    const selectedItems = Array.isArray(selected) ? selected : [...(selected ? [selected] : [])]
    const selectedValueText = selectedItems.length ? selectedItems.map(item => item.text).join(', ') : placeholder
    const shouldAutoWireLabel = isReferenced === false && Boolean(labelId) && Boolean(selectedValueId)

    return <T extends React.HTMLAttributes<HTMLElement>>(props: T) => {
      return renderAnchor({
        ...props,
        ...(shouldAutoWireLabel
          ? {
              'aria-labelledby': [labelId, selectedValueId].filter(Boolean).join(' '),
            }
          : {}),
        children: shouldAutoWireLabel ? <span id={selectedValueId}>{selectedValueText}</span> : selectedValueText,
      })
    }
  }, [placeholder, renderAnchor, selected, isReferenced, labelId, selectedValueId])

  // Pre-compute a Set of selected item IDs/references for O(1) lookups
  // This optimizes isItemCurrentlySelected from O(m) to O(1) per call
  const selectedItemsSet = useMemo(() => {
    const set = new Set<string | number | ItemInput>()
    if (isMultiSelectVariant(selected)) {
      for (const item of selected) {
        if (item.id !== undefined) {
          set.add(item.id)
        } else {
          set.add(item)
        }
      }
    }
    return set
  }, [selected])

  const isItemCurrentlySelected = useCallback(
    (item: ItemInput) => {
      // For multi-select, use the pre-computed Set for O(1) lookup
      if (isMultiSelectVariant(selected)) {
        if (item.id !== undefined) {
          return selectedItemsSet.has(item.id)
        }
        return selectedItemsSet.has(item)
      }

      // For single-select modal, there is an intermediate state when the user has selected
      // an item but has not yet saved the selection. We need to check for this state.
      if (isSingleSelectModal) {
        return intermediateSelected?.id !== undefined
          ? intermediateSelected.id === item.id
          : intermediateSelected === item
      }

      // For single-select anchored, we just need to check if the item is the selected item
      return selected?.id !== undefined ? selected.id === item.id : selected === item
    },
    [selected, selectedItemsSet, intermediateSelected, isSingleSelectModal],
  )

  const workingSelection = useMemo(() => {
    if (isSingleSelectModal) return intermediateSelected ? [intermediateSelected] : []
    return Array.isArray(selected) ? selected : selected ? [selected] : []
  }, [selected, intermediateSelected, isSingleSelectModal])
  const panelState = useSelectPanel({
    open,
    onOpenChange: (nextOpen, reason) => {
      onOpenChange(
        nextOpen,
        reason === 'submit' ? 'selection' : reason === 'close' || reason === 'back' ? 'cancel' : reason,
      )
    },
    selected: workingSelection,
    isItemEqual: areItemsEqual,
    isItemDisabled: item => Boolean(item.disabled),
    selectionMode: isMultiSelectVariant(selected) ? 'multiple' : 'single',
    closeOnSelect: false,
    filterValue,
    onFilterChange,
    onSelectedChange: nextSelected => {
      if (isMultiSelectVariant(selected)) {
        const onChange = onSelectedChange as SelectPanelMultiSelection['onSelectedChange']
        onChange(nextSelected)
      } else if (isSingleSelectModal) {
        setIntermediateSelectionState({
          isSingleSelectModal,
          open,
          selected,
          value: nextSelected[0],
        })
      } else {
        const onChange = onSelectedChange as SelectPanelSingleSelection['onSelectedChange']
        onChange(nextSelected[0])
        onClose('selection')
      }
    },
  })

  const {selectItem} = panelState
  const itemsToRender = useMemo(() => {
    // Pre-compute a Set of selected item IDs/references for O(1) lookups during sorting
    // This avoids O(m * k) work per comparison in the sort function
    const selectedOnSortSet = new Set<string | number | ItemInput>()
    for (const item of selectedOnSort) {
      if (item.id !== undefined) {
        selectedOnSortSet.add(item.id)
      } else {
        selectedOnSortSet.add(item)
      }
    }

    const isSelectedForSort = (item: ItemProps): boolean => {
      if (item.id !== undefined) {
        return selectedOnSortSet.has(item.id)
      }
      return selectedOnSortSet.has(item as unknown as ItemInput)
    }

    return items
      .map(item => {
        return {
          ...item,
          role: 'option',
          id: item.id,
          selected: 'selected' in item && item.selected === undefined ? undefined : isItemCurrentlySelected(item),
          onAction: (itemFromAction, event) => {
            item.onAction?.(itemFromAction, event)

            if (event.defaultPrevented) {
              return
            }

            if (composable) {
              selectItem(item)
            } else if (isMultiSelectVariant(selected)) {
              const nextSelected = selected.some(value => areItemsEqual(value, item))
                ? selected.filter(value => !areItemsEqual(value, item))
                : [...selected, item]
              const onChange = onSelectedChange as SelectPanelMultiSelection['onSelectedChange']
              onChange(nextSelected)
            } else if (isSingleSelectModal) {
              setIntermediateSelectionState({
                isSingleSelectModal,
                open,
                selected,
                value: intermediateSelected?.id === item.id ? undefined : item,
              })
            } else {
              const onChange = onSelectedChange as SelectPanelSingleSelection['onSelectedChange']
              onChange(item === selected ? undefined : item)
              onClose('selection')
            }
          },
        } as ItemProps
      })
      .sort((itemA, itemB) => {
        if (shouldOrderSelectedFirst) {
          const itemASelected = isSelectedForSort(itemA)
          const itemBSelected = isSelectedForSort(itemB)

          // order selected items first
          if (itemASelected && !itemBSelected) {
            return -1
          } else if (!itemASelected && itemBSelected) {
            return 1
          }
        }

        return 0
      })
  }, [
    items,
    isItemCurrentlySelected,
    selectItem,
    shouldOrderSelectedFirst,
    selectedOnSort,
    composable,
    selected,
    onSelectedChange,
    isSingleSelectModal,
    open,
    intermediateSelected,
    onClose,
  ])

  const focusTrapSettings = useMemo(() => ({initialFocusRef: inputRef || undefined}), [inputRef])

  const extendedTextInputProps: Partial<TextInputProps> = useMemo(() => {
    return {
      className: classes.TextInput,
      contrast: legacyContrast,
      leadingVisual: SearchIcon,
      'aria-label': inputLabel,
      ...textInputProps,
    }
  }, [inputLabel, legacyContrast, textInputProps])

  const loadingType = (): FilteredActionListLoadingType => {
    if (dataLoadedOnce) {
      return FilteredActionListLoadingTypes.input
    } else {
      if (initialLoadingType === 'spinner') {
        return FilteredActionListLoadingTypes.bodySpinner
      } else {
        return FilteredActionListLoadingTypes.bodySkeleton
      }
    }
  }

  function getMessage() {
    if (items.length === 0 && !message) {
      return DefaultEmptyMessage
    } else if (message) {
      return (
        <ComposableSelectPanelMessage
          title={message.title}
          variant={message.variant}
          icon={message.icon}
          action={message.action}
        >
          {message.body}
        </ComposableSelectPanelMessage>
      )
    }
  }

  // We add permanent save and cancel buttons on:
  // - modals
  const showPermanentCancelSaveButtons = variant === 'modal'

  // The next two could be collapsed, left them separate for readability

  // We add a responsive save and cancel button on:
  // - anchored panels with multi select if there is onCancel
  const showResponsiveCancelSaveButtons =
    variant !== 'modal' && usingFullScreenOnNarrow && isMultiSelectVariant(selected) && onCancel !== undefined

  // The responsive save and close button is only covering a very specific case:
  // - anchored panel with multi select if there is no onCancel.
  // This variant should disappear in the future, once onCancel is required,
  // but for now we need to support it so there is a user friendly way to close the panel.
  const showResponsiveSaveAndCloseButton =
    variant !== 'modal' && usingFullScreenOnNarrow && isMultiSelectVariant(selected) && onCancel === undefined

  // If there is any element in the footer, we render it.
  const renderFooter =
    secondaryAction !== undefined ||
    showPermanentCancelSaveButtons ||
    showResponsiveSaveAndCloseButton ||
    showResponsiveCancelSaveButtons

  // If there's any permanent elements in the footer, we show it always.
  // The save button is only shown on small screens.
  const displayFooter =
    secondaryAction !== undefined || showPermanentCancelSaveButtons
      ? 'always'
      : showResponsiveSaveAndCloseButton || showResponsiveCancelSaveButtons
        ? 'only-small'
        : undefined

  const stretchSecondaryAction =
    showResponsiveSaveAndCloseButton || showResponsiveCancelSaveButtons
      ? 'only-big'
      : showPermanentCancelSaveButtons
        ? 'never'
        : 'always'

  const stretchSaveButton = showResponsiveSaveAndCloseButton && secondaryAction === undefined ? 'only-small' : 'never'

  /*
   * SelectPanel uses two close button implementations for different use cases:
   *
   * 1. AnchoredOverlay close button - Enabled on narrow screens (showXCloseIcon logic)
   *
   * 2. SelectPanel modal close button - Used for modal variant on wider screens
   *    (variant === 'modal' && !isNarrowScreenSize logic below)
   *
   * The dual approach handles different responsive behaviors: AnchoredOverlay manages
   * close functionality for narrow fullscreen, while SelectPanel handles modal close on desktop.
   */
  const showXCloseIcon = (onCancel !== undefined || !isMultiSelectVariant(selected)) && usingFullScreenOnNarrow

  const currentResponsiveVariant = useResponsiveValue(
    usingFullScreenOnNarrow ? {regular: 'anchored', narrow: 'fullscreen'} : undefined,
    'anchored',
  )

  const onOverlayKeyDown = useMemo(() => preventBubbling(overlayProps?.onKeyDown), [overlayProps?.onKeyDown])

  const mergedOverlayProps = useMemo(
    () => ({
      role: 'dialog' as const,
      'aria-labelledby': titleId,
      'aria-describedby': subtitle ? subtitleId : undefined,
      ...overlayProps,
      ...(variant === 'modal' && !native.dialog
        ? {
            top: '50vh' as const,
            left: '50vw' as const,
            anchorSide: undefined,
          }
        : {}),
      style: {
        transform: variant === 'modal' && !native.dialog ? 'translate(-50%, -50%)' : undefined,
        ...(native.dialog ? overlayProps?.style : {}),
        ...(isKeyboardVisible
          ? {
              maxHeight: availablePanelHeight !== undefined ? `${availablePanelHeight}px` : 'auto',
            }
          : {}),
      } as React.CSSProperties,
      onKeyDown: onOverlayKeyDown,
    }),
    [
      titleId,
      subtitle,
      subtitleId,
      overlayProps,
      variant,
      isKeyboardVisible,
      availablePanelHeight,
      onOverlayKeyDown,
      native.dialog,
    ],
  )

  const content = (
    <>
      <ConfiguredSelectPanelOverlay
        configuredVariant={variant}
        open={open}
        renderAnchor={renderMenuAnchor}
        anchorRef={anchorRef}
        align={align}
        onOpen={onOpen}
        onClose={onClose}
        overlayProps={mergedOverlayProps}
        focusTrapSettings={focusTrapSettings}
        height={height}
        width={width}
        anchorId={anchorId}
        variant={usingFullScreenOnNarrow ? {regular: 'anchored', narrow: 'fullscreen'} : undefined}
        pinPosition={!height}
        className={classes.Overlay}
        displayCloseButton={showXCloseIcon}
        closeButtonProps={closeButtonProps}
        displayInViewport={displayInViewport}
        // Modal variant is positioned manually so native CSS anchor positioning must not be used
        // Other cssAnchorPositioningSettings (e.g. fallbackStrategy) may be passed in and are forwarded here
        cssAnchorPositioningSettings={{
          ...cssAnchorPositioningSettings,
          disable: variant === 'modal' || cssAnchorPositioningSettings?.disable,
        }}
      >
        <SelectPanelContent
          data-variant={variant}
          data-component="SelectPanel"
          className={native.dialog ? nativeClasses.ConfiguredContent : undefined}
        >
          <SelectPanelHeader data-variant={currentResponsiveVariant} data-component="SelectPanel.Header">
            <div>
              {composable ? (
                <SelectPanelTitle id={titleId} data-component="SelectPanel.Title">
                  {title}
                </SelectPanelTitle>
              ) : (
                <Heading as="h1" id={titleId} className={classes.Title} data-component="SelectPanel.Title">
                  {title}
                </Heading>
              )}
              {subtitle ? (
                composable ? (
                  <SelectPanelDescription id={subtitleId} data-component="SelectPanel.Subtitle">
                    {subtitle}
                  </SelectPanelDescription>
                ) : (
                  <div id={subtitleId} className={classes.Subtitle} data-component="SelectPanel.Subtitle">
                    {subtitle}
                  </div>
                )
              ) : null}
            </div>
            {/* AnchoredOverlay displays the close button on narrow screens */}
            {variant === 'modal' && !isNarrowScreenSize ? (
              <IconButton
                type="button"
                variant="invisible"
                icon={XIcon}
                aria-label="Cancel and close"
                className={classes.ResponsiveCloseButton}
                data-component="SelectPanel.CloseButton"
                onClick={() => {
                  onCancel?.()
                  onCancelRequested()
                }}
              />
            ) : null}
          </SelectPanelHeader>
          {notice && (
            <div ref={noticeRef} data-component="SelectPanel.Notice">
              <Banner
                variant={notice.variant === 'error' ? 'critical' : notice.variant}
                description={notice.text}
                title="Notice"
                hideTitle
                className={classes.Notice}
                layout="compact"
              />
            </div>
          )}
          <Collection
            filterValue={filterValue}
            onFilterChange={onFilterChange}
            onListContainerRefChanged={onListContainerRefChanged}
            onInputRefChanged={onInputRefChanged}
            placeholderText={placeholderText}
            {...listProps}
            variant={listProps.groupMetadata?.length ? 'horizontal-inset' : 'inset'}
            role="listbox"
            // browsers give aria-labelledby precedence over aria-label so we need to make sure
            // we don't accidentally override props.aria-label
            aria-labelledby={listProps['aria-label'] ? undefined : titleId}
            aria-multiselectable={isMultiSelectVariant(selected) ? 'true' : 'false'}
            selectionVariant={isSingleSelectModal ? 'radio' : isMultiSelectVariant(selected) ? 'multiple' : 'single'}
            items={itemsToRender}
            textInputProps={extendedTextInputProps}
            loading={loading || (isLoading && !message)}
            loadingType={loadingType()}
            onSelectAllChange={showSelectAll ? handleSelectAllChange : undefined}
            // hack because the deprecated ActionList does not support this prop
            message={getMessage()}
            messageText={{
              title: message?.title || EMPTY_MESSAGE.title,
              description:
                typeof message?.body === 'string'
                  ? message.body
                  : EMPTY_MESSAGE.description || EMPTY_MESSAGE.description,
            }}
            fullScreenOnNarrow={usingFullScreenOnNarrow}
            className={clsx(className, classes.FilteredActionList, native.dialog && nativeClasses.ConfiguredCollection)}
            focusPrependedElements={focusPrependedElements}
            virtualized={virtualized}
          />
          {footer ? (
            <SelectPanelFooter data-component="SelectPanel.Footer">{footer}</SelectPanelFooter>
          ) : renderFooter ? (
            <SelectPanelFooter
              data-display-footer={displayFooter}
              data-stretch-secondary-action={stretchSecondaryAction}
              data-stretch-save-button={stretchSaveButton}
              className={classes.ResponsiveFooter}
              data-component="SelectPanel.Footer"
            >
              <div
                data-stretch-secondary-action={stretchSecondaryAction}
                className={classes.SecondaryAction}
                data-component="SelectPanel.SecondaryAction"
              >
                {secondaryAction}
              </div>
              {showPermanentCancelSaveButtons || showResponsiveCancelSaveButtons ? (
                <div
                  data-stretch-save-button={stretchSaveButton}
                  className={clsx(classes.CancelSaveButtons, {
                    [classes.ResponsiveSaveButton]: showResponsiveCancelSaveButtons,
                  })}
                >
                  <Button
                    size="medium"
                    data-component="SelectPanel.CancelButton"
                    onClick={() => {
                      onCancel?.()
                      onCancelRequested()
                    }}
                  >
                    Cancel
                  </Button>
                  <Button
                    block={onCancel === undefined}
                    variant="primary"
                    size="medium"
                    data-component="SelectPanel.SaveButton"
                    onClick={() => {
                      if (isSingleSelectModal) {
                        const singleSelectOnChange = onSelectedChange as SelectPanelSingleSelection['onSelectedChange']
                        singleSelectOnChange(intermediateSelected)
                      }
                      onClose(variant === 'modal' ? 'selection' : 'click-outside')
                    }}
                  >
                    Save
                  </Button>
                </div>
              ) : null}
              {showResponsiveSaveAndCloseButton ? (
                <div className={classes.ResponsiveSaveButton} data-stretch-save-button={stretchSaveButton}>
                  <Button
                    block
                    variant="primary"
                    size="medium"
                    data-component="SelectPanel.SaveAndCloseButton"
                    onClick={() => {
                      onClose('click-outside')
                    }}
                  >
                    Save and close
                  </Button>
                </div>
              ) : null}
            </SelectPanelFooter>
          ) : null}
        </SelectPanelContent>
      </ConfiguredSelectPanelOverlay>
      {variant === 'modal' && open && !native.dialog ? (
        <div className={classes.Backdrop} data-component="SelectPanel.Backdrop" />
      ) : null}
    </>
  )
  return composable ? <SelectPanelContext.Provider value={panelState}>{content}</SelectPanelContext.Provider> : content
}

const SecondaryButton: React.FC<ButtonProps> = props => {
  return (
    <Button block data-component="SelectPanel.SecondaryActionButton" {...props}>
      {props.children}
    </Button>
  )
}

const SecondaryLink: React.FC<LinkButtonProps & ButtonProps> = props => {
  return (
    <LinkButton {...props} variant="invisible" block data-component="SelectPanel.SecondaryActionLink">
      {props.children}
    </LinkButton>
  )
}

function ConfiguredSelectPanel(props: SelectPanelProps) {
  const composable = useFeatureFlag('primer_react_select_panel_composable_adapter')
  const nativeCompatible = useConfiguredNativeOverlay(props)
  return (
    <NativeSelectPanelProvider enabled={composable && nativeCompatible}>
      <Panel
        {...props}
        composable={composable}
        Collection={composable ? ConfiguredSelectPanelCollection : FilteredActionList}
      />
    </NativeSelectPanelProvider>
  )
}

export const SelectPanel = Object.assign(ConfiguredSelectPanel, {
  __SLOT__: Symbol('SelectPanel'),
  SecondaryActionButton: SecondaryButton,
  SecondaryActionLink: SecondaryLink,
  Root: SelectPanelRoot,
  Trigger: SelectPanelTrigger,
  Overlay: SelectPanelOverlay,
  Content: SelectPanelContent,
  Header: SelectPanelHeader,
  Title: SelectPanelTitle,
  Description: SelectPanelDescription,
  SearchInput: SelectPanelSearchInput,
  List: SelectPanelList,
  Item: SelectPanelItem,
  Group: SelectPanelGroup,
  Footer: SelectPanelFooter,
  CloseButton: SelectPanelCloseButton,
  CancelButton: SelectPanelCancelButton,
  SubmitButton: SelectPanelSubmitButton,
  ClearSelectionButton: SelectPanelClearSelectionButton,
  ClearSearchButton: SelectPanelClearSearchButton,
  BackButton: SelectPanelBackButton,
  Form: SelectPanelForm,
  Loading: SelectPanelLoading,
  Message: ComposableSelectPanelMessage,
})
