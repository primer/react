import React, {type JSX} from 'react'
import {useId} from '../hooks/useId'
import {useSlots} from '../hooks/useSlots'
import {ActionListContainerContext} from './ActionListContainerContext'
import {Description} from './Description'
import {GroupContext} from './GroupContext'
import type {ActionListItemProps, ActionListProps} from './shared'
import {Selection} from './Selection'
import {LeadingVisual, TrailingVisual, VisualOrIndicator} from './Visuals'
import {ItemContext, ListContext} from './shared'
import {TrailingAction} from './TrailingAction'
import {ConditionalWrapper} from '../internal/components/ConditionalWrapper'
import {invariant} from '../utils/invariant'
import VisuallyHidden from '../_VisuallyHidden'
import classes from './ActionList.module.css'
import {clsx} from 'clsx'
import {fixedForwardRef} from '../utils/modern-polymorphic'
import {Tooltip} from '../TooltipV2'
import {TooltipContext} from '../TooltipV2/TooltipContext'
import {useConsumerFirstSelectHandlers} from '../internal/hooks/useConsumerFirstSelectHandlers'

type ActionListSubItemProps = {
  children?: React.ReactNode
}

/**
 * Wraps button-semantic items with Tooltip, disabled when not truncated
 * For non-button-semantic items, renders children directly.
 */
const ConditionalTooltip = React.forwardRef<
  HTMLElement,
  {
    text: string | undefined
    enabled: boolean
    children: React.ReactElement
  }
>(function ConditionalTooltip({text, enabled, children}, forwardedRef) {
  if (!enabled || !text) {
    return children
  }
  return (
    <Tooltip ref={forwardedRef} text={text || ''} direction="e" delay="medium">
      {children}
    </Tooltip>
  )
})

export const SubItem: React.FC<ActionListSubItemProps> = ({children}) => {
  return <>{children}</>
}

SubItem.displayName = 'ActionList.SubItem'

const ButtonItemContainer = React.forwardRef<HTMLButtonElement, React.HTMLAttributes<HTMLButtonElement>>(
  ({children, style, ...props}, forwardedRef) => {
    return (
      <button type="button" ref={forwardedRef as React.Ref<HTMLButtonElement>} style={style} {...props}>
        {children}
      </button>
    )
  },
)

const DivItemContainer = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({children, ...props}, forwardedRef) => {
    return (
      <div ref={forwardedRef as React.Ref<HTMLDivElement>} {...props}>
        {children}
      </div>
    )
  },
)

const baseSlots = {
  leadingVisual: LeadingVisual,
  trailingVisual: TrailingVisual,
  trailingAction: TrailingAction,
  subItem: SubItem,
}

const slotsConfig = {...baseSlots, description: Description}

// Pre-allocated array for selectableRoles check, avoids per-render allocation
const selectableRoles = ['menuitemradio', 'menuitemcheckbox', 'option', 'treeitem']
const listRoleTypes = ['listbox', 'menu', 'list', 'tree']

const isTrailingActionClick = (event: React.MouseEvent<HTMLElement>) =>
  event.target instanceof Element && event.target.closest('[data-component="ActionList.TrailingAction"]') !== null

const hasPopup = (ariaHasPopup: React.AriaAttributes['aria-haspopup']) =>
  ariaHasPopup !== undefined && ariaHasPopup !== false && ariaHasPopup !== 'false'

const UnwrappedItem = <As extends React.ElementType = 'li'>(
  {
    variant = 'default',
    size = 'medium',
    disabled = false,
    inactiveText,
    selected = undefined,
    active = false,
    onSelect: onSelectUser,
    closeOnSelect,
    id,
    role,
    loading,
    _PrivateItemWrapper,
    _PrivateTooltipText,
    className,
    groupId: _groupId,
    renderItem: _renderItem,
    handleAddItem: _handleAddItem,
    ...props
  }: ActionListItemProps<As>,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  forwardedRef: React.Ref<any>,
): JSX.Element => {
  const [partialSlots, childrenWithoutSlots] = useSlots(props.children, slotsConfig)

  const slots = {description: undefined, ...partialSlots}

  const {container, afterSelect, selectionAttribute, defaultTrailingVisual} =
    React.useContext(ActionListContainerContext)

  // Be sure to avoid rendering the container unless there is a default
  const wrappedDefaultTrailingVisual = defaultTrailingVisual ? (
    <TrailingVisual>{defaultTrailingVisual}</TrailingVisual>
  ) : null
  const trailingVisual = slots.trailingVisual ?? wrappedDefaultTrailingVisual

  const {role: listRole, selectionVariant: listSelectionVariant} = React.useContext(ListContext)
  const {selectionVariant: groupSelectionVariant} = React.useContext(GroupContext)
  const inactive = Boolean(inactiveText)
  // TODO change `menuContext` check to ```listRole !== undefined && ['menu', 'listbox'].includes(listRole)```
  // once we have a better way to handle existing usage in dotcom that incorrectly use ActionList.TrailingAction
  const menuContext = container === 'ActionMenu' || container === 'SelectPanel' || container === 'FilteredActionList'
  // TODO: when we change `menuContext` to check `listRole` instead of `container`
  const showInactiveIndicator = inactive && !(listRole !== undefined && ['menu', 'listbox'].includes(listRole))

  const onSelect = React.useCallback(
    (
      event: React.MouseEvent<HTMLElement> | React.KeyboardEvent<HTMLElement>,
      // eslint-disable-next-line @typescript-eslint/no-unsafe-function-type
      afterSelect?: Function,
    ) => {
      if (typeof onSelectUser === 'function') onSelectUser(event)
      if (event.defaultPrevented) return
      if (typeof afterSelect === 'function') afterSelect(event)
    },
    [onSelectUser],
  )

  const selectionVariant: ActionListProps['selectionVariant'] = groupSelectionVariant
    ? groupSelectionVariant
    : listSelectionVariant

  /** Infer item role based on the container */
  let inferredItemRole: ActionListItemProps['role']
  if (container === 'ActionMenu') {
    if (selectionVariant === 'single') inferredItemRole = 'menuitemradio'
    else if (selectionVariant === 'multiple') inferredItemRole = 'menuitemcheckbox'
    else inferredItemRole = 'menuitem'
  } else if (listRole === 'listbox') {
    if (selectionVariant !== undefined && !role) inferredItemRole = 'option'
  } else if (listRole === 'tablist') {
    inferredItemRole = 'tab'
  }

  const itemRole = role || inferredItemRole

  if (slots.trailingAction) {
    invariant(
      !menuContext,
      `ActionList.TrailingAction can not be used within a list with an ARIA role of "menu" or "listbox".`,
    )
  }

  /** Infer the proper selection attribute based on the item's role */
  let inferredSelectionAttribute: 'aria-selected' | 'aria-checked' | undefined
  if (itemRole === 'menuitemradio' || itemRole === 'menuitemcheckbox') inferredSelectionAttribute = 'aria-checked'
  else if (itemRole === 'option') inferredSelectionAttribute = 'aria-selected'

  const itemSelectionAttribute = selectionAttribute || inferredSelectionAttribute
  // Ensures ActionList.Item retains list item semantics if a valid ARIA role is applied, or if item is inactive
  const listItemSemantics =
    itemRole === 'option' ||
    itemRole === 'menuitem' ||
    itemRole === 'menuitemradio' ||
    itemRole === 'menuitemcheckbox' ||
    itemRole === 'tab'

  const listSemantics = (listRole && listRoleTypes.includes(listRole)) || inactive || listItemSemantics
  const buttonSemantics = !listSemantics && !_PrivateItemWrapper

  const consumerFirstSelect = useConsumerFirstSelectHandlers()
  const onClickUser = props.onClick as React.MouseEventHandler<HTMLElement> | undefined

  // An item with aria-haspopup and onClick is an overlay anchor, such as SelectPanel's renderAnchor props.
  // Closing the menu on select would unmount the anchor before its overlay opens. Only ActionMenu's afterSelect
  // closes a menu; other containers use it for their own selection behavior.
  // primer_react_consumer_first_select_handlers off: closeOnSelect defaults to true for every item.
  const isOverlayAnchor =
    consumerFirstSelect && onClickUser !== undefined && hasPopup((props as React.AriaAttributes)['aria-haspopup'])
  const keepMenuOpen = container === 'ActionMenu' && !(closeOnSelect ?? !isOverlayAnchor)
  const itemAfterSelect = keepMenuOpen ? undefined : afterSelect

  const clickHandler = React.useCallback(
    (event: React.MouseEvent<HTMLElement>) => {
      if (disabled || inactive || loading) return
      onSelect(event, itemAfterSelect)
    },
    [onSelect, disabled, inactive, itemAfterSelect, loading],
  )

  // The consumer onClick runs before selection and can call preventDefault() to skip it.
  // A callback passed as both onClick and onSelect runs once, as onSelect.
  const composedClickHandler = React.useCallback(
    (event: React.MouseEvent<HTMLElement>) => {
      if (disabled || inactive || loading) return
      const trailingActionClick = isTrailingActionClick(event)
      if (onClickUser !== onSelectUser || trailingActionClick) onClickUser?.(event)
      if (event.defaultPrevented || trailingActionClick) return
      onSelect(event, itemAfterSelect)
    },
    [onClickUser, onSelectUser, onSelect, disabled, inactive, itemAfterSelect, loading],
  )
  const itemClickProps = consumerFirstSelect
    ? {onClick: composedClickHandler}
    : // primer_react_consumer_first_select_handlers off: a consumer onClick in props replaces clickHandler.
      undefined

  const keyPressHandler = React.useCallback(
    (event: React.KeyboardEvent<HTMLElement>) => {
      if (disabled || inactive || loading) return
      if (event.key === ' ' || event.key === 'Enter') {
        if (event.key === ' ') {
          event.preventDefault() // prevent scrolling on Space
          // immediately reset defaultPrevented once its job is done
          // so as to not disturb the functions that use that event after this
          event.defaultPrevented = false
        }
        onSelect(event, itemAfterSelect)
      }
    },
    [onSelect, disabled, loading, inactive, itemAfterSelect],
  )

  const itemId = useId(id)
  const labelId = `${itemId}--label`
  const inlineDescriptionId = `${itemId}--inline-description`
  const blockDescriptionId = `${itemId}--block-description`
  const trailingVisualId = `${itemId}--trailing-visual`
  const inactiveWarningId = inactive && !showInactiveIndicator ? `${itemId}--warning-message` : undefined

  const [truncatedText, setTruncatedText] = React.useState<string | undefined>(undefined)

  const DefaultItemWrapper = listSemantics ? DivItemContainer : ButtonItemContainer

  const ItemWrapper = _PrivateItemWrapper || DefaultItemWrapper

  const includeSelectionAttribute = itemSelectionAttribute && itemRole && selectableRoles.includes(itemRole)

  const focusable = showInactiveIndicator ? true : undefined

  // Extract the variant prop value from the description slot component
  const descriptionVariant = slots.description?.props.variant ?? 'inline'

  const hasTrailingVisualSlot = Boolean(slots.trailingVisual)
  const hasDescriptionSlot = Boolean(slots.description)

  const ariaLabelledBy = React.useMemo(() => {
    const parts = [labelId]
    if (hasTrailingVisualSlot) parts.push(trailingVisualId)
    return parts.join(' ')
  }, [labelId, hasTrailingVisualSlot, trailingVisualId])

  const ariaDescribedBy = React.useMemo(() => {
    const parts: string[] = []
    if (hasDescriptionSlot && descriptionVariant === 'block') parts.push(blockDescriptionId)
    if (hasDescriptionSlot && descriptionVariant === 'inline') parts.push(inlineDescriptionId)
    if (inactiveWarningId) parts.push(inactiveWarningId)
    return parts.length > 0 ? parts.join(' ') : undefined
  }, [hasDescriptionSlot, descriptionVariant, blockDescriptionId, inlineDescriptionId, inactiveWarningId])

  const menuItemProps = React.useMemo(
    () => ({
      onClick: clickHandler,
      onKeyPress: !buttonSemantics ? keyPressHandler : undefined,
      'aria-disabled': disabled ? true : undefined,
      'data-inactive': inactive ? true : undefined,
      'data-loading': loading && !inactive ? true : undefined,
      tabIndex: focusable ? undefined : 0,
      'aria-labelledby': ariaLabelledBy,
      'aria-describedby': ariaDescribedBy,
      ...(includeSelectionAttribute && {[itemSelectionAttribute]: selected}),
      role: itemRole,
      id: itemId,
    }),
    [
      clickHandler,
      buttonSemantics,
      keyPressHandler,
      disabled,
      inactive,
      loading,
      focusable,
      ariaLabelledBy,
      ariaDescribedBy,
      includeSelectionAttribute,
      itemSelectionAttribute,
      selected,
      itemRole,
      itemId,
    ],
  )

  const containerProps = _PrivateItemWrapper
    ? {role: itemRole ? 'none' : undefined, ...props}
    : // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
      (listSemantics && {...menuItemProps, ...props, ...itemClickProps, ref: forwardedRef}) || {}

  const wrapperProps = _PrivateItemWrapper
    ? menuItemProps
    : !listSemantics && {
        ...menuItemProps,
        ...props,
        ...itemClickProps,
        ref: forwardedRef,
      }

  const itemContextValue = React.useMemo(
    () => ({
      variant,
      size,
      disabled,
      inactive: Boolean(inactiveText),
      inlineDescriptionId,
      blockDescriptionId,
      trailingVisualId,
      setTruncatedText: buttonSemantics ? setTruncatedText : undefined,
    }),
    [
      variant,
      size,
      disabled,
      inactiveText,
      inlineDescriptionId,
      blockDescriptionId,
      trailingVisualId,
      buttonSemantics,
      setTruncatedText,
    ],
  )

  // The trailing action element is only rendered when none of these gates apply
  // (see the JSX below). Mirror the same condition for the styling-related data
  // attributes so the CSS only kicks in when the action is actually in the DOM.
  const trailingActionRendered = !inactive && !loading && !menuContext && Boolean(slots.trailingAction)

  return (
    <ItemContext.Provider value={itemContextValue}>
      <li
        {...containerProps}
        ref={listSemantics ? forwardedRef : null}
        data-component="ActionList.Item"
        data-variant={variant === 'danger' ? variant : undefined}
        data-active={active ? true : undefined}
        data-inactive={inactiveText ? true : undefined}
        data-is-disabled={disabled ? true : undefined}
        data-has-subitem={slots.subItem ? true : undefined}
        data-has-description={slots.description ? true : false}
        data-has-trailing-action={trailingActionRendered ? true : undefined}
        data-trailing-action-loading={trailingActionRendered && slots.trailingAction?.props.loading ? true : undefined}
        className={clsx(classes.ActionListItem, className)}
      >
        <ConditionalTooltip ref={forwardedRef} text={_PrivateTooltipText ?? truncatedText} enabled={buttonSemantics}>
          <ItemWrapper
            {...wrapperProps}
            className={classes.ActionListContent}
            data-size={size}
            // @ts-ignore: ItemWrapper is polymorphic and the ref type depends on the rendered element ('button' or 'li')
            ref={listSemantics ? null : forwardedRef}
          >
            {/* Reset TooltipContext so that child components don't detect
                the ConditionalTooltip and suppress their own internal tooltips. */}
            <TooltipContext.Provider value={{}}>
              <span className={classes.Spacer} />
              <Selection selected={selected} className={classes.LeadingAction} />
              <VisualOrIndicator
                inactiveText={showInactiveIndicator ? inactiveText : undefined}
                itemHasLeadingVisual={Boolean(slots.leadingVisual)}
                labelId={labelId}
                loading={loading}
                position="leading"
              >
                {slots.leadingVisual}
              </VisualOrIndicator>
              {/* TODO: next-major: change to data-component="ActionList.Item.DividerContainer" next major version */}
              <span className={classes.ActionListSubContent} data-component="ActionList.Item--DividerContainer">
                <ConditionalWrapper
                  if={!!slots.description}
                  className={classes.ItemDescriptionWrap}
                  data-description-variant={descriptionVariant}
                >
                  <span id={labelId} className={classes.ItemLabel} data-component="ActionList.Item.Label">
                    {childrenWithoutSlots}
                    {/* Loading message needs to be in here so it is read with the label */}
                    {/* If the item is inactive, we do not simultaneously announce that it is loading */}
                    {loading === true && !inactive && <VisuallyHidden>Loading</VisuallyHidden>}
                  </span>
                  {slots.description}
                </ConditionalWrapper>
                <VisualOrIndicator
                  inactiveText={showInactiveIndicator ? inactiveText : undefined}
                  itemHasLeadingVisual={Boolean(slots.leadingVisual)}
                  labelId={labelId}
                  loading={loading}
                  position="trailing"
                >
                  {trailingVisual}
                </VisualOrIndicator>

                {
                  // If the item is inactive, but it's not in an overlay (e.g. ActionMenu, SelectPanel),
                  // render the inactive warning message directly in the item.
                  !showInactiveIndicator && inactiveText ? (
                    <span className={classes.InactiveWarning} id={inactiveWarningId}>
                      {inactiveText}
                    </span>
                  ) : null
                }
              </span>
            </TooltipContext.Provider>
          </ItemWrapper>
        </ConditionalTooltip>
        {!inactive && !loading && !menuContext && Boolean(slots.trailingAction) && slots.trailingAction}
        {slots.subItem}
      </li>
    </ItemContext.Provider>
  )
}

const Item = Object.assign(fixedForwardRef(UnwrappedItem), {
  displayName: 'ActionList.Item',
  __SLOT__: Symbol('ActionList.Item'),
})

export {Item}
