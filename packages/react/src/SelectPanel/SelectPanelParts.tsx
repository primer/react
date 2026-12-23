import React from 'react'
import {clsx} from 'clsx'
import {SearchIcon} from '@primer/octicons-react'
import {ActionList, type ActionListItemProps, type ActionListGroupProps} from '../ActionList'
import actionListClasses from '../ActionList/ActionList.module.css'
import {Button, type ButtonProps} from '../Button'
import buttonClasses from '../Button/ButtonBase.module.css'
import {Dialog} from '../Dialog/Dialog'
import {useId} from '../hooks/useId'
import {useSlots} from '../hooks/useSlots'
import {useOnOutsideClick} from '../hooks/useOnOutsideClick'
import VisuallyHidden from '../_VisuallyHidden'
import {useFormControlForwardedProps} from '../FormControl/_FormControlContext'
import Heading from '../Heading'
import {getAccessibleKeybindingHintString} from '../KeybindingHint'
import {usePlatform} from '../KeybindingHint/platform'
import TextInput, {type TextInputProps} from '../TextInput'
import {useMergedRefs} from '../hooks/useMergedRefs'
import {getListboxOptions, isListboxInputAvailable, useListboxFocus} from '../internal/hooks/useListboxFocus'
import {useVirtualSelectPanelList, VirtualSelectPanelContext} from '../internal/hooks/useVirtualSelectPanelList'
import type {SelectPanelListProps} from './SelectPanelList.types'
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

export {SelectPanelOverlay, type SelectPanelOverlayProps} from './SelectPanelOverlay'

export interface SelectPanelRootProps extends Omit<SelectPanelStateOptions, 'isItemEqual' | 'isItemDisabled'> {
  children?: React.ReactNode
}

export const SelectPanelRoot: React.FC<SelectPanelRootProps> = ({children, ...options}) => {
  // Create shared state for this panel and keep the parent panel available for nested panels.
  const parent = React.useContext(SelectPanelContext)
  const state = useSelectPanel(options)
  const [forms, setForms] = React.useState<ReadonlySet<HTMLFormElement>>(() => new Set())
  const registerForm = React.useCallback((form: HTMLFormElement) => {
    setForms(current => new Set(current).add(form))
    return () => {
      setForms(current => {
        const next = new Set(current)
        next.delete(form)
        return next
      })
    }
  }, [])
  return (
    <ParentPanelContext.Provider value={parent}>
      <SelectPanelContext.Provider value={{...state, forms, registerForm}}>
        <SelectPanelSelectionContext.Provider value={state}>
          <SelectPanelDialogContext.Provider value={false}>{children}</SelectPanelDialogContext.Provider>
        </SelectPanelSelectionContext.Provider>
      </SelectPanelContext.Provider>
    </ParentPanelContext.Provider>
  )
}

interface SelectPanelTriggerRenderProps extends ButtonProps {
  ref: React.Ref<HTMLButtonElement>
}

export interface SelectPanelTriggerProps extends ButtonProps {
  render?: (props: SelectPanelTriggerRenderProps) => React.ReactElement
}

export const SelectPanelTrigger = React.forwardRef<HTMLButtonElement, SelectPanelTriggerProps>(
  function SelectPanelTrigger({render, onClick, onKeyDown, ...props}, forwardedRef) {
    const {open, requestOpenChange, dismiss, anchorRef, panelId} = useSelectPanelContext()
    const formControlProps = useFormControlForwardedProps(props)
    const setAnchor = React.useCallback(
      (element: HTMLButtonElement | null) => {
        anchorRef.current = element
      },
      [anchorRef],
    )
    const ref = useMergedRefs(forwardedRef, setAnchor)
    const triggerProps: SelectPanelTriggerRenderProps = {
      ...props,
      id: formControlProps.id,
      disabled: formControlProps.disabled,
      'aria-describedby': formControlProps['aria-describedby'],
      ref,
      type: 'button',
      'aria-haspopup': 'dialog',
      'aria-expanded': open,
      'aria-controls': open ? panelId : undefined,
      onClick: event => {
        if (formControlProps.disabled) {
          event.preventDefault()
          return
        }
        onClick?.(event)
        if (!event.defaultPrevented) {
          if (open) dismiss('anchor-click')
          else requestOpenChange(true, 'anchor-click')
        }
      },
      onKeyDown: event => {
        if (formControlProps.disabled) {
          event.preventDefault()
          return
        }
        onKeyDown?.(event)
        if (!event.defaultPrevented && !open && (event.key === 'ArrowDown' || event.key === 'ArrowUp')) {
          event.preventDefault()
          requestOpenChange(true, 'anchor-key-press')
        }
      },
    }
    return render ? render(triggerProps) : <Button {...triggerProps} />
  },
)

export const SelectPanelContent = React.forwardRef<HTMLElement, React.ComponentPropsWithoutRef<'div'>>(
  function SelectPanelContent({className, ...props}, ref) {
    return (
      <div
        {...props}
        data-component="SelectPanel.Content"
        className={clsx(classes.Wrapper, className)}
        ref={ref as React.Ref<HTMLDivElement>}
      />
    )
  },
)

export const SelectPanelHeader = React.forwardRef<HTMLElement, React.ComponentPropsWithoutRef<'div'>>(
  function SelectPanelHeader({className, ...props}, ref) {
    return (
      <div
        {...props}
        data-component="SelectPanel.Header"
        className={clsx(classes.Header, className)}
        ref={ref as React.Ref<HTMLDivElement>}
      />
    )
  },
)

export const SelectPanelTitle = React.forwardRef<HTMLElement, React.ComponentPropsWithoutRef<typeof Heading>>(
  function SelectPanelTitle({id: suppliedId, className, as, ...props}, ref) {
    const {titleId, setLabelledBy} = useSelectPanelContext()
    const inDialog = React.useContext(SelectPanelDialogContext)
    const id = suppliedId ?? titleId
    // Register the title so the panel and list can use it as their accessible name.
    const registerTitle = React.useCallback(
      (node: HTMLElement | null) => setLabelledBy(node ? id : undefined),
      [id, setLabelledBy],
    )
    const mergedRef = useMergedRefs(ref, registerTitle)
    return (
      <Heading
        {...props}
        as={as ?? (inDialog ? 'h1' : 'h2')}
        id={id}
        className={clsx(classes.Title, className)}
        ref={mergedRef}
      />
    )
  },
)

export const SelectPanelDescription = React.forwardRef<HTMLElement, React.ComponentPropsWithoutRef<'div'>>(
  function SelectPanelDescription({id: suppliedId, className, ...props}, ref) {
    const {descriptionId, setDescribedBy} = useSelectPanelContext()
    const id = suppliedId ?? descriptionId
    const registerDescription = React.useCallback(
      (node: HTMLElement | null) => setDescribedBy(node ? id : undefined),
      [id, setDescribedBy],
    )
    const mergedRef = useMergedRefs(ref, registerDescription)
    return (
      <div
        {...props}
        data-component="SelectPanel.Description"
        id={id}
        className={clsx(classes.Subtitle, className)}
        ref={mergedRef as React.Ref<HTMLDivElement>}
      />
    )
  },
)

export type SelectPanelSearchInputProps = Omit<TextInputProps, 'value' | 'defaultValue'>

export const SelectPanelSearchInput = React.forwardRef<HTMLInputElement, SelectPanelSearchInputProps>(
  function SelectPanelSearchInput(
    {onChange, onKeyDown, className, placeholder = 'Filter items', ...props},
    forwardedRef,
  ) {
    const state = useSelectPanelContext()
    const ref = useMergedRefs(forwardedRef, state.registerInput)
    const activeDescendant = state.focusStrategy === 'active-descendant'
    return (
      <TextInput
        block
        contrast
        leadingVisual={SearchIcon}
        placeholder={placeholder}
        aria-label={placeholder}
        {...props}
        ref={ref}
        className={clsx(classes.TextInput, classes.SearchInput, className)}
        aria-controls={state.collectionElement?.id}
        {...(activeDescendant
          ? {role: 'combobox', 'aria-expanded': Boolean(state.collectionElement), 'aria-autocomplete': 'list' as const}
          : {})}
        value={state.filterValue}
        onChange={event => {
          onChange?.(event)
          if (!event.defaultPrevented) state.setFilterValue(event.target.value, event)
        }}
        onKeyDown={event => {
          onKeyDown?.(event)
          if (event.defaultPrevented || event.nativeEvent.isComposing) return
          if (activeDescendant || state.collectionElement?.hasAttribute('data-virtualized')) {
            // Virtualized lists also handle navigation to options that have not mounted.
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
        }}
      />
    )
  },
)

export const SelectPanelList = React.forwardRef<HTMLUListElement, SelectPanelListProps>(function SelectPanelList(
  {virtualization, children, ...props},
  ref,
) {
  if (virtualization) {
    return (
      <VirtualSelectPanelList {...props} virtualization={virtualization} ref={ref}>
        {children}
      </VirtualSelectPanelList>
    )
  }
  if (typeof children === 'function') {
    throw new Error('SelectPanel.List render children require virtualization.')
  }
  return (
    <NonVirtualSelectPanelList {...props} ref={ref}>
      {children}
    </NonVirtualSelectPanelList>
  )
})

const VirtualSelectPanelList = React.forwardRef<
  HTMLUListElement,
  SelectPanelListProps & {virtualization: NonNullable<SelectPanelListProps['virtualization']>}
>(function VirtualSelectPanelList({virtualization, children, ...props}, forwardedRef) {
  const state = useSelectPanelContext()
  const [container, setContainer] = React.useState<HTMLUListElement | null>(null)
  const ref = useMergedRefs(forwardedRef, useMergedRefs<HTMLUListElement>(setContainer, state.setCollectionElement))
  const navigation = useVirtualSelectPanelList({
    ...virtualization,
    container,
    input: state.inputElement,
    activeDescendant: state.focusStrategy === 'active-descendant',
    open: state.open,
  })
  const {setCollectionKeyDown, collectionKeyDownRef} = state
  const {onKeyDown} = navigation
  useLayoutEffect(() => {
    setCollectionKeyDown(onKeyDown)
    return () => {
      // This is a handler registry, not a DOM ref: an old list must not clear its replacement's handler.
      // eslint-disable-next-line react-hooks/exhaustive-deps
      if (collectionKeyDownRef.current === onKeyDown) setCollectionKeyDown(undefined)
    }
  }, [setCollectionKeyDown, collectionKeyDownRef, onKeyDown])
  return (
    <VirtualSelectPanelContext.Provider value={{items: virtualization.items, register: navigation.register}}>
      <SelectPanelListBox
        {...props}
        ref={ref}
        data-virtualized=""
        onKeyDownCapture={event => {
          props.onKeyDownCapture?.(event)
          onKeyDown(event)
        }}
      >
        {typeof children === 'function' ? children(navigation.state) : children}
      </SelectPanelListBox>
    </VirtualSelectPanelContext.Provider>
  )
})

const NonVirtualSelectPanelList = React.forwardRef<HTMLUListElement, React.ComponentPropsWithoutRef<'ul'>>(
  function NonVirtualSelectPanelList(props, forwardedRef) {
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
    return (
      <SelectPanelListBox
        {...props}
        ref={ref}
        onKeyDown={event => {
          props.onKeyDown?.(event)
          onNavigationKeyDown(event)
        }}
      />
    )
  },
)

const SelectPanelListBox = React.forwardRef<HTMLUListElement, React.ComponentPropsWithoutRef<'ul'>>(
  function SelectPanelListBox({className, ...props}, ref) {
    const state = useSelectPanelContext()
    const input = state.focusStrategy === 'active-descendant' ? state.inputElement : null
    return (
      <ActionList
        {...props}
        ref={ref}
        id={props.id ?? state.listId}
        role="listbox"
        disableFocusZone
        selectionVariant={state.selectionMode}
        aria-multiselectable={state.selectionMode === 'multiple' ? true : undefined}
        aria-labelledby={props['aria-label'] ? undefined : (props['aria-labelledby'] ?? state.labelledBy)}
        className={clsx(classes.List, className)}
        onMouseDown={event => {
          props.onMouseDown?.(event)
          // Keep mouse selection from moving focus out of the search input.
          if (isListboxInputAvailable(input) && !event.defaultPrevented && event.target instanceof Element) {
            const option = event.target.closest('[role="option"]')
            if (option?.closest('[role="listbox"]') === event.currentTarget) {
              event.preventDefault()
              input.focus()
            }
          }
        }}
      />
    )
  },
)

export interface SelectPanelItemAction {
  label: string
  icon: React.ElementType
  onClick: () => void
  disabled?: boolean
}
const noItemActions: readonly SelectPanelItemAction[] = []
export type SelectPanelItemProps = Omit<ActionListItemProps, 'selected' | 'value'> & {
  value: SelectPanelValue
  secondaryActions?: readonly SelectPanelItemAction[]
}

export const SelectPanelItem = React.forwardRef<HTMLLIElement, SelectPanelItemProps>(function SelectPanelItem(
  {value, ...props},
  forwardedRef,
) {
  const {isSelected, selectItem} = useSelectPanelSelection()
  const virtual = React.useContext(VirtualSelectPanelContext)
  const register = virtual?.register
  const registerItem = React.useCallback((node: HTMLLIElement | null) => register?.(value, node), [register, value])
  const ref = useMergedRefs(forwardedRef, registerItem)
  const index = virtual?.items.findIndex(item => Object.is(item.value, value)) ?? -1
  return (
    <SelectPanelItemBase
      {...props}
      {...(virtual
        ? {
            disabled: props.disabled || virtual.items[index]?.disabled,
            'aria-posinset': index >= 0 ? index + 1 : undefined,
            'aria-setsize': virtual.items.length,
          }
        : {})}
      ref={ref}
      selectionValue={value}
      selected={isSelected(value)}
      onSelectItem={() => selectItem(value)}
    />
  )
})

interface SelectPanelItemBaseProps extends ActionListItemProps {
  selectionValue?: SelectPanelValue
  secondaryActions?: readonly SelectPanelItemAction[]
  onSelectItem?: () => void
}

export const SelectPanelItemBase = React.forwardRef<HTMLLIElement, SelectPanelItemBaseProps>(
  function SelectPanelItemBase(
    {
      selectionValue,
      selected,
      onSelectItem,
      children,
      secondaryActions = noItemActions,
      onSelect,
      onClick,
      onKeyDown,
      onKeyPress,
      disabled: suppliedDisabled,
      ...props
    },
    forwardedRef,
  ) {
    const itemRef = React.useRef<HTMLLIElement>(null)
    const panel = React.useContext(SelectPanelContext)
    const returnFocusRef =
      panel?.focusStrategy === 'active-descendant' && isListboxInputAvailable(panel.inputElement)
        ? panel.inputRef
        : itemRef
    const ref = useMergedRefs(itemRef, forwardedRef)
    const itemId = useId(props.id)
    const shortcutId = useId()
    const platform = usePlatform()
    const [slots, childrenWithoutSlots] = useSlots(children, {
      description: ActionList.Description,
      trailingVisual: ActionList.TrailingVisual,
    })
    const [actionsOpen, setActionsOpen] = React.useState(false)
    const disabled = Boolean(suppliedDisabled || props['aria-disabled'] === true || props['aria-disabled'] === 'true')
    const unavailable = disabled || props.loading || Boolean(props.inactiveText)
    const hasActions = secondaryActions.length > 0
    const shortcutAvailable = !unavailable && secondaryActions.some(action => !action.disabled)
    const shortcutText = shortcutAvailable
      ? getAccessibleKeybindingHintString(`Shift+${platform === 'apple' ? 'Meta' : 'Control'}+U`, platform)
      : undefined
    const closeActions = () => setActionsOpen(false)
    const activateAction = (action: SelectPanelItemAction) => {
      if (unavailable || action.disabled) return
      returnFocusRef.current?.focus()
      action.onClick()
    }
    const select = (event: React.MouseEvent<HTMLElement> | React.KeyboardEvent<HTMLElement>) => {
      if (
        unavailable ||
        event.defaultPrevented ||
        !(event.target instanceof Node) ||
        !event.currentTarget.contains(event.target)
      ) {
        return
      }
      onSelect?.(event)
      if (!event.isDefaultPrevented()) onSelectItem?.()
    }
    return (
      <>
        <ActionList.Item
          {...props}
          ref={ref}
          id={itemId}
          role="option"
          {...(selectionValue !== undefined ? {'data-id': selectionValue} : {})}
          disabled={disabled}
          aria-disabled={disabled || undefined}
          {...(disabled ? {tabIndex: -1} : {})}
          selected={selected}
          aria-selected={selected}
          {...(shortcutAvailable
            ? {
                'aria-describedby': [
                  props['aria-describedby'],
                  slots.description
                    ? `${itemId}--${slots.description.props.variant === 'block' ? 'block' : 'inline'}-description`
                    : undefined,
                  shortcutId,
                ]
                  .filter(Boolean)
                  .join(' '),
              }
            : {})}
          aria-keyshortcuts={shortcutAvailable ? 'Meta+Shift+U Control+Shift+U' : undefined}
          onClick={event => {
            if (unavailable) return
            onClick?.(event)
            select(event)
          }}
          onKeyDown={event => {
            if (unavailable) return
            onKeyDown?.(event)
            if (event.defaultPrevented) return
            if (event.target !== event.currentTarget) return
            if (
              shortcutAvailable &&
              event.key.toLowerCase() === 'u' &&
              event.shiftKey &&
              (event.metaKey || event.ctrlKey) &&
              !event.altKey
            ) {
              event.preventDefault()
              event.stopPropagation()
              if (event.repeat) return
              if (secondaryActions.length === 1) activateAction(secondaryActions[0])
              else setActionsOpen(true)
              return
            }
            if (event.key === 'Enter' || event.key === ' ') {
              if (!event.repeat) select(event)
              event.preventDefault()
            }
          }}
          onKeyPress={event => {
            if (unavailable) return
            onKeyPress?.(event)
            if (event.defaultPrevented) return
            // Configured comboboxes forward activation to the active option as a keypress.
            if (event.key === 'Enter' || event.key === ' ') {
              select(event)
              event.preventDefault()
            }
          }}
        >
          {childrenWithoutSlots}
          {slots.description}
          {shortcutAvailable ? (
            <VisuallyHidden id={shortcutId} aria-hidden="true">
              {secondaryActions.length === 1
                ? `Press ${shortcutText} to activate "${secondaryActions[0].label}".`
                : `Press ${shortcutText} for more actions.`}
            </VisuallyHidden>
          ) : null}
          {hasActions ? (
            // The supplied visual owns the label ID; don't duplicate it on the grouping span.
            <ActionList.TrailingVisual
              {...(slots.trailingVisual ? {id: undefined} : {})}
              className={classes.ItemTrailingVisual}
              data-size={props.size}
            >
              {slots.trailingVisual}
              <span
                className={classes.ItemActions}
                aria-hidden="true"
                onClick={event => event.stopPropagation()}
                onKeyDown={event => event.stopPropagation()}
                onKeyPress={event => event.stopPropagation()}
                onMouseDown={event => event.preventDefault()}
              >
                {/* Even a tabindex=-1 button would be a focusable descendant of the option. */}
                {secondaryActions.map((action, index) => (
                  // eslint-disable-next-line github/a11y-no-title-attribute -- Pointer-only hint; keyboard and AT access use the option shortcut.
                  <span
                    key={index}
                    data-component="SelectPanel.Item.SecondaryAction"
                    className={clsx(
                      buttonClasses.ButtonBase,
                      buttonClasses.IconButton,
                      actionListClasses.TrailingActionButton,
                    )}
                    aria-hidden="true"
                    data-disabled={Boolean(unavailable || action.disabled) || undefined}
                    data-inactive={Boolean(unavailable || action.disabled) || undefined}
                    title={action.label}
                    data-variant="invisible"
                    data-size="medium"
                    data-no-visuals="true"
                    onClick={() => activateAction(action)}
                  >
                    <action.icon />
                  </span>
                ))}
              </span>
            </ActionList.TrailingVisual>
          ) : (
            slots.trailingVisual
          )}
        </ActionList.Item>
        {actionsOpen && !unavailable ? (
          <SelectPanelItemActionDialog actions={secondaryActions} onClose={closeActions} itemRef={returnFocusRef} />
        ) : null}
      </>
    )
  },
)

function SelectPanelItemActionDialog({
  actions,
  onClose,
  itemRef,
}: {
  actions: readonly SelectPanelItemAction[]
  onClose: () => void
  itemRef: React.RefObject<HTMLElement | null>
}) {
  const dialogRef = React.useRef<HTMLDivElement>(null)
  const initialFocusRef = React.useRef<HTMLLIElement>(null)
  const panel = React.useContext(SelectPanelContext)
  const input = panel?.inputElement
  const collectionElement = panel?.collectionElement
  const firstEnabledIndex = actions.findIndex(action => !action.disabled)
  React.useEffect(() => {
    const returnTarget = itemRef.current
    const collection = collectionElement ?? returnTarget?.closest<HTMLElement>('[role="listbox"]')
    return () => {
      // Wait for row removal and the dialog's focus-trap cleanup before choosing a fallback.
      queueMicrotask(() => {
        if (!collection?.isConnected || returnTarget?.isConnected) return
        if (collection.ownerDocument.activeElement !== collection.ownerDocument.body) return
        const target =
          input?.isConnected && isListboxInputAvailable(input) ? input : getListboxOptions(collection).at(0)
        target?.focus()
      })
    }
  }, [collectionElement, input, itemRef])
  useOnOutsideClick({
    containerRef: dialogRef,
    onClickOutside: event => {
      event.preventDefault()
      onClose()
    },
  })
  return (
    <Dialog
      ref={dialogRef}
      title="Supplemental actions"
      onClose={onClose}
      initialFocusRef={initialFocusRef}
      returnFocusRef={itemRef}
    >
      <ActionList>
        {actions.map((action, index) => (
          <ActionList.Item
            ref={index === firstEnabledIndex ? initialFocusRef : undefined}
            key={index}
            disabled={action.disabled}
            onSelect={() => {
              onClose()
              action.onClick()
            }}
          >
            <ActionList.LeadingVisual>
              <action.icon />
            </ActionList.LeadingVisual>
            {action.label}
          </ActionList.Item>
        ))}
      </ActionList>
    </Dialog>
  )
}

export const SelectPanelGroup: React.FC<ActionListGroupProps & {label: string}> = ({
  label,
  children,
  variant,
  ...props
}) => (
  <ActionList.Group {...props} variant={variant}>
    <ActionList.GroupHeading variant={variant}>{label}</ActionList.GroupHeading>
    {children}
  </ActionList.Group>
)

export const SelectPanelFooter = React.forwardRef<HTMLElement, React.ComponentPropsWithoutRef<'div'>>(
  function SelectPanelFooter({className, ...props}, ref) {
    return (
      <div
        {...props}
        data-component="SelectPanel.Footer"
        className={clsx(classes.Footer, className)}
        ref={ref as React.Ref<HTMLDivElement>}
      />
    )
  },
)
