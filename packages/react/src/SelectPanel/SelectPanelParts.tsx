import React from 'react'
import {clsx} from 'clsx'
import {SearchIcon} from '@primer/octicons-react'
import {ActionList, type ActionListItemProps, type ActionListGroupProps} from '../ActionList'
import {Button, type ButtonProps} from '../Button'
import {useId} from '../hooks/useId'
import {useFormControlForwardedProps} from '../FormControl/_FormControlContext'
import Heading from '../Heading'
import TextInput, {type TextInputProps} from '../TextInput'
import {useMergedRefs} from '../hooks/useMergedRefs'
import {getListboxOptions, isListboxInputAvailable, useListboxFocus} from '../internal/hooks/useListboxFocus'
import useLayoutEffect from '../utils/useIsomorphicLayoutEffect'
import {
  ParentPanelContext,
  SelectPanelContext,
  SelectPanelDialogContext,
  SelectPanelSelectionContext,
  useSelectPanelContext,
  useSelectPanelSelection,
} from './SelectPanelContext'
import {useSelectPanel, type SelectPanelStateOptions, type SelectPanelValue} from './useSelectPanel'
import classes from './SelectPanel.module.css'
import {Part, PartElement, type PartProps, type PartComponent} from '../internal/components/Part'
import {mergeProps} from '../utils/mergeProps'
import type {AriaRole} from '../utils/types'

export {SelectPanelOverlay, type SelectPanelOverlayProps} from './SelectPanelOverlay'

export interface SelectPanelRootProps extends Omit<SelectPanelStateOptions, 'isItemEqual' | 'isItemDisabled'> {
  children?: React.ReactNode
}

export const SelectPanelRoot: React.FC<SelectPanelRootProps> = ({children, ...options}) => {
  // Create shared state for this panel and keep the parent panel available for nested panels.
  const parent = React.useContext(SelectPanelContext)
  const state = useSelectPanel(options)
  return (
    <ParentPanelContext.Provider value={parent}>
      <SelectPanelContext.Provider value={state}>
        <SelectPanelSelectionContext.Provider value={state}>
          <SelectPanelDialogContext.Provider value={false}>{children}</SelectPanelDialogContext.Provider>
        </SelectPanelSelectionContext.Provider>
      </SelectPanelContext.Provider>
    </ParentPanelContext.Provider>
  )
}

type TriggerOwnProps = Omit<ButtonProps, keyof React.ComponentPropsWithRef<'button'> | 'as' | 'render'>
export interface SelectPanelTriggerState {
  open: boolean
  disabled: boolean
}
export type SelectPanelTriggerProps = PartProps<'button', TriggerOwnProps, SelectPanelTriggerState>

export const SelectPanelTrigger = React.forwardRef<HTMLButtonElement, SelectPanelTriggerProps>(
  function SelectPanelTrigger({as, render, ...props}, forwardedRef) {
    const {open, requestOpenChange, dismiss, anchorRef, panelId} = useSelectPanelContext()
    const formControlProps = useFormControlForwardedProps(props)
    const setAnchor = React.useCallback(
      (element: HTMLButtonElement | null) => {
        anchorRef.current = element
      },
      [anchorRef],
    )
    const ref = useMergedRefs(forwardedRef, setAnchor)
    const triggerProps = mergeProps(
      {
        id: formControlProps.id,
        disabled: formControlProps.disabled,
        'aria-describedby': formControlProps['aria-describedby'],
        type: 'button',
        'aria-haspopup': 'dialog',
        'aria-expanded': open,
        'aria-controls': open ? panelId : undefined,
        onClick: (event: React.MouseEvent<HTMLButtonElement>) => {
          if (formControlProps.disabled) {
            event.preventDefault()
            return
          }
          if (!event.defaultPrevented) {
            if (open) dismiss('toggle-popover', event)
            else requestOpenChange(true, 'toggle-popover', event)
          }
        },
        onKeyDown: (event: React.KeyboardEvent<HTMLButtonElement>) => {
          if (formControlProps.disabled) {
            event.preventDefault()
            return
          }
          if (!event.defaultPrevented && !open && (event.key === 'ArrowDown' || event.key === 'ArrowUp')) {
            event.preventDefault()
            requestOpenChange(true, 'trigger-keydown', event)
          }
        },
      } satisfies ButtonProps,
      props,
    )
    return (
      <Part as={as} render={render} defaultAs="button" state={{open, disabled: Boolean(formControlProps.disabled)}}>
        <Button {...triggerProps} as={PartElement} ref={ref} />
      </Part>
    )
  },
) as PartComponent<'button', TriggerOwnProps, SelectPanelTriggerState>

export const SelectPanelContent = React.forwardRef<HTMLDivElement, PartProps<'div', object, object>>(
  function SelectPanelContent({as, render, className, ...props}, ref) {
    return (
      <Part as={as} render={render} defaultAs="div" state={{}}>
        <PartElement
          {...props}
          data-component="SelectPanel.Content"
          className={clsx(classes.Wrapper, className)}
          ref={ref}
        />
      </Part>
    )
  },
) as PartComponent<'div', object, object>

export const SelectPanelHeader = React.forwardRef<HTMLDivElement, PartProps<'div', object, object>>(
  function SelectPanelHeader({as, render, className, ...props}, ref) {
    return (
      <Part as={as} render={render} defaultAs="div" state={{}}>
        <PartElement
          {...props}
          data-component="SelectPanel.Header"
          className={clsx(classes.Header, className)}
          ref={ref}
        />
      </Part>
    )
  },
) as PartComponent<'div', object, object>

type TitleOwnProps = Omit<
  React.ComponentPropsWithoutRef<typeof Heading>,
  keyof React.ComponentPropsWithRef<'h2'> | 'as'
>
export const SelectPanelTitle = React.forwardRef<HTMLHeadingElement, PartProps<'h2', TitleOwnProps, object>>(
  function SelectPanelTitle({id: suppliedId, className, as, render, ...props}, ref) {
    const {titleId, setLabelledBy} = useSelectPanelContext()
    const inDialog = React.useContext(SelectPanelDialogContext)
    const id = suppliedId ?? titleId
    const elementRef = React.useRef<HTMLElement | null>(null)
    // Register the title so the panel and list can use it as their accessible name.
    const registerTitle = React.useCallback(
      (node: HTMLElement | null) => {
        elementRef.current = node
        setLabelledBy(node?.id || undefined)
      },
      [setLabelledBy],
    )
    const mergedRef = useMergedRefs(ref, registerTitle)
    useLayoutEffect(() => setLabelledBy(elementRef.current?.id || undefined))
    return (
      <Part as={as} render={render} defaultAs={inDialog ? 'h1' : 'h2'} state={{}} scope="heading">
        <Heading {...props} id={id} className={clsx(classes.Title, className)} ref={mergedRef} />
      </Part>
    )
  },
) as PartComponent<'h2', TitleOwnProps, object>

export const SelectPanelDescription = React.forwardRef<HTMLDivElement, PartProps<'div', object, object>>(
  function SelectPanelDescription({as, render, id: suppliedId, className, ...props}, ref) {
    const {descriptionId, setDescribedBy} = useSelectPanelContext()
    const id = suppliedId ?? descriptionId
    const elementRef = React.useRef<HTMLElement | null>(null)
    const registerDescription = React.useCallback(
      (node: HTMLElement | null) => {
        elementRef.current = node
        setDescribedBy(node?.id || undefined)
      },
      [setDescribedBy],
    )
    const mergedRef = useMergedRefs(ref, registerDescription)
    useLayoutEffect(() => setDescribedBy(elementRef.current?.id || undefined))
    return (
      <Part as={as} render={render} defaultAs="div" state={{}}>
        <PartElement
          {...props}
          data-component="SelectPanel.Description"
          id={id}
          className={clsx(classes.Subtitle, className)}
          ref={mergedRef}
        />
      </Part>
    )
  },
) as PartComponent<'div', object, object>

type SearchInputOwnProps = Omit<TextInputProps, keyof React.ComponentPropsWithRef<'input'>> &
  Pick<TextInputProps, 'size' | 'width'> & {
    value?: never
    defaultValue?: never
  }
export interface SelectPanelSearchInputState {
  value: string
  disabled: boolean
}
export type SelectPanelSearchInputProps = PartProps<'input', SearchInputOwnProps, SelectPanelSearchInputState>

export const SelectPanelSearchInput = React.forwardRef<HTMLInputElement, SelectPanelSearchInputProps>(
  function SelectPanelSearchInput({as, render, className, placeholder = 'Filter items', ...props}, forwardedRef) {
    const state = useSelectPanelContext()
    const ref = useMergedRefs(forwardedRef, state.registerInput)
    const activeDescendant = state.focusStrategy === 'active-descendant'
    const inputProps = mergeProps(
      {
        block: true,
        contrast: true,
        leadingVisual: SearchIcon,
        placeholder,
        'aria-label': placeholder,
        'aria-controls': state.collectionElement?.id,
        ...(activeDescendant
          ? {role: 'combobox', 'aria-expanded': Boolean(state.collectionElement), 'aria-autocomplete': 'list' as const}
          : {}),
        onChange: (event: React.ChangeEvent<HTMLInputElement>) => {
          if (!event.defaultPrevented) state.setFilterValue(event.target.value, event)
        },
        onKeyDown: (event: React.KeyboardEvent<HTMLInputElement>) => {
          if (event.defaultPrevented || event.nativeEvent.isComposing) return
          if (activeDescendant) {
            // Keep focus in the search input while the list handles option navigation.
            state.collectionKeyDownRef.current?.(event)
            if (event.key === 'Enter') event.preventDefault()
            return
          }
          if (event.key === 'ArrowDown' && !event.altKey && !event.ctrlKey && !event.metaKey) {
            const first = state.collectionElement && getListboxOptions(state.collectionElement)[0]
            if (first) {
              event.preventDefault()
              first.focus()
            }
          } else if (event.key === 'Enter') {
            event.preventDefault()
          }
        },
      },
      props,
    )
    return (
      <Part
        as={as}
        render={render}
        defaultAs="input"
        state={{value: state.filterValue, disabled: Boolean(props.disabled)}}
        scope="input"
      >
        <TextInput
          {...inputProps}
          ref={ref}
          value={state.filterValue}
          className={clsx(classes.TextInput, classes.SearchInput, className)}
        />
      </Part>
    )
  },
) as PartComponent<'input', SearchInputOwnProps, SelectPanelSearchInputState>

type ListOwnProps = {role?: AriaRole}
export const SelectPanelList = React.forwardRef<HTMLUListElement, PartProps<'ul', ListOwnProps, object>>(
  function SelectPanelList({as, render, className, ...props}, forwardedRef) {
    const state = useSelectPanelContext()
    const scrollRef = React.useRef<HTMLUListElement>(null)
    const {setCollectionKeyDown} = state
    const ref = useMergedRefs(forwardedRef, useMergedRefs(scrollRef, state.setCollectionElement))
    const input = state.focusStrategy === 'active-descendant' ? state.inputElement : null
    const onNavigationKeyDown = useListboxFocus({
      container: state.collectionElement,
      input,
      scrollContainerRef: scrollRef,
      fallbackFocusRef: state.inputRef,
    })
    useLayoutEffect(() => {
      setCollectionKeyDown(onNavigationKeyDown)
      return () => {
        setCollectionKeyDown(undefined)
      }
    }, [setCollectionKeyDown, onNavigationKeyDown])
    const listProps = mergeProps(
      {
        id: state.listId,
        role: 'listbox' as const,
        'aria-multiselectable': state.selectionMode === 'multiple' ? true : undefined,
        'aria-labelledby': props['aria-label'] ? undefined : state.labelledBy,
        onMouseDown: (event: React.MouseEvent<HTMLUListElement>) => {
          // Keep mouse selection from moving focus out of the search input.
          if (isListboxInputAvailable(input) && !event.defaultPrevented && event.target instanceof Element) {
            const option = event.target.closest('[role="option"]')
            if (option?.closest('[role="listbox"]') === event.currentTarget) {
              event.preventDefault()
              input.focus()
            }
          }
        },
        onKeyDown: onNavigationKeyDown,
      },
      props,
    )
    return (
      <Part as={as} render={render} defaultAs="ul" state={{}}>
        <ActionList
          {...listProps}
          as={PartElement}
          ref={ref}
          disableFocusZone
          selectionVariant={state.selectionMode}
          className={clsx(classes.List, className)}
        />
      </Part>
    )
  },
) as PartComponent<'ul', ListOwnProps, object>

type ItemOwnProps = Omit<ActionListItemProps, keyof React.ComponentPropsWithRef<'li'> | 'as' | 'selected'> & {
  value: SelectPanelValue
  role?: AriaRole
  selected?: never
  onSelect?: ActionListItemProps['onSelect']
}
export interface SelectPanelItemState {
  selected: boolean
  disabled: boolean
}
export type SelectPanelItemProps = PartProps<'li', ItemOwnProps, SelectPanelItemState>

export const SelectPanelItem = React.forwardRef<HTMLLIElement, SelectPanelItemProps>(function SelectPanelItem(
  {as, render, value, ...props},
  ref,
) {
  const {isSelected, selectItem} = useSelectPanelSelection()
  const selected = isSelected(value)
  return (
    <Part
      as={as}
      render={render}
      defaultAs="li"
      state={{
        selected,
        disabled: Boolean(
          props.disabled ||
            props.loading ||
            props.inactiveText ||
            props['aria-disabled'] === true ||
            props['aria-disabled'] === 'true',
        ),
      }}
      scope="item"
    >
      <SelectPanelItemBase
        {...props}
        ref={ref}
        selectionValue={value}
        selected={selected}
        onSelectItem={event => selectItem(value, event)}
      />
    </Part>
  )
}) as PartComponent<'li', ItemOwnProps, SelectPanelItemState>

interface SelectPanelItemBaseProps extends ActionListItemProps {
  selectionValue?: SelectPanelValue
  onSelectItem?: (event: React.MouseEvent<HTMLElement> | React.KeyboardEvent<HTMLElement>) => void
}

export const SelectPanelItemBase = React.forwardRef<HTMLLIElement, SelectPanelItemBaseProps>(
  function SelectPanelItemBase(
    {
      selectionValue,
      selected,
      onSelectItem,
      children,
      onSelect,
      onClick,
      onKeyDown,
      onKeyPress,
      disabled: suppliedDisabled,
      ...props
    },
    forwardedRef,
  ) {
    const itemId = useId(props.id)
    const disabled = Boolean(suppliedDisabled || props['aria-disabled'] === true || props['aria-disabled'] === 'true')
    const unavailable = disabled || props.loading || Boolean(props.inactiveText)
    const select = (event: React.MouseEvent<HTMLElement> | React.KeyboardEvent<HTMLElement>) => {
      if (
        unavailable ||
        event.defaultPrevented ||
        !(event.target instanceof Node) ||
        !event.currentTarget.contains(event.target)
      ) {
        return
      }
      onSelectItem?.(event)
      if (!event.isDefaultPrevented()) onSelect?.(event)
    }
    return (
      <ActionList.Item
        {...props}
        ref={forwardedRef}
        id={itemId}
        role="option"
        {...(selectionValue !== undefined ? {'data-id': selectionValue} : {})}
        disabled={disabled}
        aria-disabled={disabled || undefined}
        {...(disabled ? {tabIndex: -1} : {})}
        selected={selected}
        aria-selected={selected}
        onClick={event => {
          if (unavailable) return
          select(event)
          if (!event.isDefaultPrevented()) onClick?.(event)
        }}
        onKeyDown={event => {
          if (unavailable) return
          if (event.defaultPrevented) return
          if (event.target !== event.currentTarget) return
          if (event.key === 'Enter' || event.key === ' ') {
            if (!event.repeat) select(event)
            event.preventDefault()
          }
          if (!event.isDefaultPrevented()) onKeyDown?.(event)
        }}
        onKeyPress={event => {
          if (unavailable) return
          if (event.defaultPrevented) return
          // Configured comboboxes forward activation to the active option as a keypress.
          if (event.key === 'Enter' || event.key === ' ') {
            select(event)
            event.preventDefault()
          }
          if (!event.isDefaultPrevented()) onKeyPress?.(event)
        }}
      >
        {children}
      </ActionList.Item>
    )
  },
)

type GroupOwnProps = Omit<ActionListGroupProps, keyof React.ComponentPropsWithRef<'li'>> & {label: string}
export const SelectPanelGroup = React.forwardRef<HTMLLIElement, PartProps<'li', GroupOwnProps, object>>(
  function SelectPanelGroup({as, render, label, children, variant, ...props}, ref) {
    return (
      <Part as={as} render={render} defaultAs="li" state={{}} elementRef={ref} scope="group">
        <ActionList.Group {...props} variant={variant}>
          <ActionList.GroupHeading variant={variant}>{label}</ActionList.GroupHeading>
          {children}
        </ActionList.Group>
      </Part>
    )
  },
) as PartComponent<'li', GroupOwnProps, object>

export const SelectPanelFooter = React.forwardRef<HTMLDivElement, PartProps<'div', object, object>>(
  function SelectPanelFooter({as, render, className, ...props}, ref) {
    return (
      <Part as={as} render={render} defaultAs="div" state={{}}>
        <PartElement
          {...props}
          data-component="SelectPanel.Footer"
          className={clsx(classes.Footer, className)}
          ref={ref}
        />
      </Part>
    )
  },
) as PartComponent<'div', object, object>
