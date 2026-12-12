import React, {forwardRef, useRef, useContext} from 'react'
import type {ForwardRefComponent as PolymorphicForwardRefComponent} from '../utils/polymorphic'
import {UnderlineNavContext} from './UnderlineNavContext'
import {UnderlineItem} from '../internal/components/UnderlineTabbedInterface'
import classes from './UnderlineNavItem.module.css'
import {type UnderlineNavItemOwnProps, UnderlineNavItemsRegistry} from './UnderlineNavItemsRegistry'
import {useIsClipped} from '../internal/hooks/useOverflowObserver'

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
    onClick,
    onKeyDown,
    'aria-current': ariaCurrent,
    icon: Icon,
    leadingVisual,
    ...props
  } = allProps
  const hrefProps = Component === 'a' ? {href: href ?? '#'} : href === undefined ? {} : {href}

  const ref = useRef<HTMLLIElement>(null)

  const {loadingCounters} = useContext(UnderlineNavContext)

  // Observe the wrapping `<li>` directly so a root-scoped IntersectionObserver can detect when the item is clipped
  // onto the hidden next row.
  const isOverflowing = useIsClipped(ref)

  UnderlineNavItemsRegistry.useRegisterDescendant(isOverflowing ? allProps : null)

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
        onKeyDown={keyDownHandler}
        onClick={clickHandler}
        counter={counter}
        icon={leadingVisual ?? Icon}
        loadingCounters={loadingCounters}
        {...props}
        tabIndex={isOverflowing ? -1 : allProps.tabIndex}
      >
        {children}
      </UnderlineItem>
    </li>
  )
}) as PolymorphicForwardRefComponent<'a', UnderlineNavItemOwnProps>

UnderlineNavItem.displayName = 'UnderlineNavItem'
