import React from 'react'
import {useControllableState} from '../hooks/useControllableState'
import {useId} from '../hooks/useId'
import {invariant} from '../utils/invariant'

export type SelectPanelValue = string | number
export type SelectPanelDismissReason = 'toggle-popover' | 'outside-press' | 'escape-key' | 'close' | 'back'

export type SelectPanelOpenChangeReason =
  | SelectPanelDismissReason
  | 'trigger-keydown'
  | 'selection'
  | 'cancel'
  | 'submit'

export type SelectPanelEvent = React.SyntheticEvent | Event

export interface SelectPanelChange<Reason extends string> {
  reason: Reason
  event?: SelectPanelEvent
}

export interface SelectPanelOpenChange extends SelectPanelChange<SelectPanelOpenChangeReason> {
  open: boolean
  cancel(): void
}

export interface SelectPanelSelectedChange<T = SelectPanelValue> extends SelectPanelChange<'selection' | 'clear'> {
  selected: T[]
  cancel(): void
}

export interface SelectPanelFilterChange {
  reason: 'input'
  value: string
  event: React.ChangeEvent<HTMLInputElement> | null
  cancel(): void
}

function requestChange<Change>(
  change: Change,
  callback: ((change: Change & {cancel(): void}) => void) | undefined,
  apply: () => void,
) {
  const status = {canceled: false}
  callback?.({
    ...change,
    cancel: () => {
      status.canceled = true
    },
  })
  if (status.canceled) return false
  apply()
  return true
}

export interface SelectPanelStateOptions<T = SelectPanelValue> {
  id?: string
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: (change: SelectPanelOpenChange) => void
  selected?: T[]
  defaultSelected?: T[]
  onSelectedChange?: (change: SelectPanelSelectedChange<T>) => void
  onSubmit?: (change: SelectPanelChange<'submit'> & {selected: T[]}) => void
  onCancel?: (change: SelectPanelChange<'cancel'>) => void
  onDismiss?: (change: SelectPanelChange<SelectPanelDismissReason>) => void
  selectionMode?: 'single' | 'multiple'
  closeOnSelect?: boolean
  focusStrategy?: 'active-descendant' | 'roving'
  filterValue?: string
  defaultFilterValue?: string
  onFilterChange?: (change: SelectPanelFilterChange) => void
  isItemEqual?: (first: T, second: T) => boolean
  isItemDisabled?: (item: T) => boolean
}

export function getSelectedItems<T>(
  selected: T[],
  item: T,
  selectionMode: 'single' | 'multiple',
  isItemEqual: (first: T, second: T) => boolean = Object.is,
): T[] {
  const isSelected = selected.some(value => isItemEqual(value, item))
  // Selecting the current item clears it, including in single-selection mode.
  if (selectionMode === 'single') return isSelected ? [] : [item]
  return isSelected ? selected.filter(value => !isItemEqual(value, item)) : [...selected, item]
}

// Share state and actions between the panel parts. This hook does not render UI or filter items.
export function useSelectPanel<T = SelectPanelValue>({
  id: externalId,
  open: controlledOpen,
  defaultOpen = false,
  onOpenChange,
  selected: controlledSelected,
  defaultSelected = [],
  onSelectedChange,
  onSubmit,
  onCancel,
  onDismiss,
  selectionMode = 'single',
  closeOnSelect = false,
  focusStrategy = 'active-descendant',
  filterValue: controlledFilterValue,
  defaultFilterValue = '',
  onFilterChange,
  isItemEqual = Object.is,
  isItemDisabled,
}: SelectPanelStateOptions<T> = {}) {
  const id = useId(externalId)
  const [open, setOpen] = useControllableState({
    name: 'SelectPanel.open',
    value: controlledOpen,
    defaultValue: defaultOpen,
  })
  const [selected, setSelected] = useControllableState({
    name: 'SelectPanel.selected',
    value: controlledSelected,
    defaultValue: defaultSelected,
  })
  const [filterValue, setFilter] = useControllableState({
    name: 'SelectPanel.filterValue',
    value: controlledFilterValue,
    defaultValue: defaultFilterValue,
  })
  const anchorRef = React.useRef<HTMLElement | null>(null)
  const inputRef = React.useRef<HTMLInputElement | null>(null)
  const [inputElement, setInputElement] = React.useState<HTMLInputElement | null>(null)
  const collectionKeyDownRef = React.useRef<React.KeyboardEventHandler<HTMLElement>>()
  const setCollectionKeyDown = React.useCallback((handler?: React.KeyboardEventHandler<HTMLElement>) => {
    collectionKeyDownRef.current = handler
  }, [])
  const [collectionElement, updateCollectionElement] = React.useState<HTMLElement | null>(null)
  const collectionRef = React.useRef<HTMLElement | null>(null)
  const [panelId, setPanelId] = React.useState(`${id}-panel`)
  const [labelledBy, updateLabelledBy] = React.useState<string>()
  const labelledByRef = React.useRef<string>()
  const setLabelledBy = React.useCallback((id: string | undefined) => {
    labelledByRef.current = id
    updateLabelledBy(id)
  }, [])
  const [describedBy, setDescribedBy] = React.useState<string>()

  invariant(
    selectionMode === 'multiple' || selected.length <= 1,
    'Single-selection panels accept at most one selected item.',
  )

  // Request the change; when open is controlled, the caller decides whether to apply it.
  const requestOpenChange = React.useCallback(
    (nextOpen: boolean, reason: SelectPanelOpenChangeReason, event?: SelectPanelEvent) => {
      if (nextOpen === open) return true
      return requestChange({open: nextOpen, reason, event}, onOpenChange, () => setOpen(nextOpen))
    },
    [onOpenChange, open, setOpen],
  )

  const selectItem = React.useCallback(
    (item: T, event?: SelectPanelEvent) => {
      if (isItemDisabled?.(item)) return
      const nextSelected = getSelectedItems(selected, item, selectionMode, isItemEqual)
      const accepted = requestChange(
        {selected: nextSelected, reason: 'selection' as const, event},
        onSelectedChange,
        () => setSelected(nextSelected),
      )
      if (accepted && closeOnSelect) requestOpenChange(false, 'selection', event)
    },
    [
      closeOnSelect,
      isItemDisabled,
      isItemEqual,
      requestOpenChange,
      selected,
      selectionMode,
      setSelected,
      onSelectedChange,
    ],
  )

  const submit = React.useCallback(
    (event?: SelectPanelEvent) => {
      onSubmit?.({selected, reason: 'submit', event})
      requestOpenChange(false, 'submit', event)
    },
    [onSubmit, requestOpenChange, selected],
  )

  // Cancel closes the panel without restoring the previous selection.
  const cancel = React.useCallback(
    (event?: SelectPanelEvent) => {
      onCancel?.({reason: 'cancel', event})
      requestOpenChange(false, 'cancel', event)
    },
    [onCancel, requestOpenChange],
  )

  const dismiss = React.useCallback(
    (reason: SelectPanelDismissReason, event?: SelectPanelEvent) => {
      onDismiss?.({reason, event})
      return requestOpenChange(false, reason, event)
    },
    [onDismiss, requestOpenChange],
  )

  const clearSelection = React.useCallback(
    (event?: SelectPanelEvent) => {
      requestChange({selected: [], reason: 'clear' as const, event}, onSelectedChange, () => setSelected([]))
    },
    [setSelected, onSelectedChange],
  )

  const setFilterValue = React.useCallback(
    (value: string, event: React.ChangeEvent<HTMLInputElement> | null) => {
      requestChange({value, reason: 'input' as const, event}, onFilterChange, () => setFilter(value))
    },
    [onFilterChange, setFilter],
  )

  const registerInput = React.useCallback((element: HTMLInputElement | null) => {
    invariant(
      !element || !inputRef.current || inputRef.current === element,
      'Render only one SelectPanel.SearchInput per SelectPanel.Root.',
    )
    inputRef.current = element
    setInputElement(element)
  }, [])
  const setCollectionElement = React.useCallback((element: HTMLElement | null) => {
    invariant(
      !element || !collectionRef.current || collectionRef.current === element,
      'Render only one SelectPanel.List per SelectPanel.Root.',
    )
    collectionRef.current = element
    updateCollectionElement(element)
  }, [])
  const isSelected = React.useCallback(
    (item: T) => selected.some(value => isItemEqual(value, item)),
    [isItemEqual, selected],
  )

  return {
    id,
    open,
    requestOpenChange,
    selected,
    selectItem,
    isSelected,
    submit,
    cancel,
    dismiss,
    clearSelection,
    selectionMode,
    filterValue,
    setFilterValue,
    anchorRef,
    inputRef,
    inputElement,
    collectionKeyDownRef,
    setCollectionKeyDown,
    focusStrategy,
    registerInput,
    collectionElement,
    setCollectionElement,
    panelId,
    setPanelId,
    listId: `${id}-list`,
    titleId: `${id}-title`,
    descriptionId: `${id}-description`,
    labelledBy,
    labelledByRef,
    setLabelledBy,
    describedBy,
    setDescribedBy,
  }
}

export type SelectPanelState<T = SelectPanelValue> = ReturnType<typeof useSelectPanel<T>>
