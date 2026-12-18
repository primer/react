import React, {forwardRef, useRef, useContext} from 'react'
import type {StringClassNameForwardRefComponent} from '../internal/types/StringClassNameComponent'
import {useFunctionClassNameWarning} from '../internal/hooks/useFunctionClassNameWarning'
import {UnderlineNavContext} from './UnderlineNavContext'
import {UnderlineItem} from '../internal/components/UnderlineTabbedInterface'
import classes from './UnderlineNavItem.module.css'
import {type UnderlineNavItemOwnProps, UnderlineNavItemsRegistry} from './UnderlineNavItemsRegistry'
import {useIsClipped} from '../internal/hooks/useOverflowObserver'
import {useConsumerFirstSelectHandlers} from '../internal/hooks/useConsumerFirstSelectHandlers'

// Enter on a link or button, and Space on a button, also dispatch a click, which calls onSelect.
function activatesWithClick(element: HTMLElement, key: string) {
  if (element instanceof HTMLButtonElement) return key === 'Enter' || key === ' '
  return key === 'Enter' && element instanceof HTMLAnchorElement && element.hasAttribute('href')
}

export const UnderlineNavItem = forwardRef((allProps, forwardedRef) => {
  const {
    as: Component = 'a',
    href,
    children,
    counter,
    onSelect,
    'aria-current': ariaCurrent,
    icon: Icon,
    leadingVisual,
    ...props
  } = allProps
  useFunctionClassNameWarning('UnderlineNav.Item', allProps.className)
  const hrefProps = Component === 'a' ? {href: href ?? '#'} : href === undefined ? {} : {href}

  const ref = useRef<HTMLLIElement>(null)

  const {loadingCounters} = useContext(UnderlineNavContext)

  // Observe the wrapping `<li>` directly so a root-scoped IntersectionObserver can detect when the item is clipped
  // onto the hidden next row.
  const isOverflowing = useIsClipped(ref)

  UnderlineNavItemsRegistry.useRegisterDescendant(isOverflowing ? allProps : null)

  const consumerFirstSelect = useConsumerFirstSelectHandlers()
  const {onClick, onKeyDown} = allProps

  // primer_react_consumer_first_select_handlers off: a consumer onClick or onKeyDown in props replaces these
  // handlers, and Enter on a link calls onSelect from both keydown and the native click.
  const legacyKeyDownHandler = React.useCallback(
    (event: React.KeyboardEvent<HTMLAnchorElement>) => {
      if ((event.key === ' ' || event.key === 'Enter') && !event.defaultPrevented && typeof onSelect === 'function') {
        onSelect(event)
      }
    },
    [onSelect],
  )
  const legacyClickHandler = React.useCallback(
    (event: React.MouseEvent<HTMLAnchorElement>) => {
      if (!event.defaultPrevented && typeof onSelect === 'function') {
        onSelect(event)
      }
    },
    [onSelect],
  )

  const keyDownHandler = React.useCallback(
    (event: React.KeyboardEvent<HTMLAnchorElement>) => {
      onKeyDown?.(event)
      if (
        event.defaultPrevented ||
        (event.key !== ' ' && event.key !== 'Enter') ||
        activatesWithClick(event.currentTarget, event.key) ||
        typeof onSelect !== 'function'
      ) {
        return
      }

      onSelect(event)
    },
    [onKeyDown, onSelect],
  )
  const clickHandler = React.useCallback(
    (event: React.MouseEvent<HTMLAnchorElement>) => {
      // A callback passed as both onClick and onSelect runs once, as onSelect.
      if (onClick !== onSelect) onClick?.(event)
      if (event.defaultPrevented || typeof onSelect !== 'function') {
        return
      }

      onSelect(event)
    },
    [onClick, onSelect],
  )

  return (
    <li className={classes.UnderlineNavItem} ref={ref} aria-hidden={isOverflowing ? true : allProps['aria-hidden']}>
      <UnderlineItem
        ref={forwardedRef}
        as={Component}
        {...hrefProps}
        aria-current={ariaCurrent}
        onKeyDown={legacyKeyDownHandler}
        onClick={legacyClickHandler}
        counter={counter}
        icon={leadingVisual ?? Icon}
        loadingCounters={loadingCounters}
        {...props}
        {...(consumerFirstSelect ? {onKeyDown: keyDownHandler, onClick: clickHandler} : undefined)}
        tabIndex={isOverflowing ? -1 : allProps.tabIndex}
      >
        {children}
      </UnderlineItem>
    </li>
  )
}) as StringClassNameForwardRefComponent<'a', UnderlineNavItemOwnProps>

UnderlineNavItem.displayName = 'UnderlineNavItem'
