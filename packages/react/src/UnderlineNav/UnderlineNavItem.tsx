import React, {forwardRef, useRef, useContext} from 'react'
import type {StringClassNameForwardRefComponent} from '../internal/types/StringClassNameComponent'
import {useFunctionClassNameWarning} from '../internal/hooks/useFunctionClassNameWarning'
import {UnderlineNavContext} from './UnderlineNavContext'
import {UnderlineItem} from '../internal/components/UnderlineTabbedInterface'
import classes from './UnderlineNavItem.module.css'
import {type UnderlineNavItemOwnProps, UnderlineNavItemsRegistry} from './UnderlineNavItemsRegistry'
import {useIsClipped} from '../internal/hooks/useOverflowObserver'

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

  const {loadingCounters, menuOpen} = useContext(UnderlineNavContext)

  // Observe the wrapping `<li>` directly so a root-scoped IntersectionObserver can detect when the item is clipped
  // onto the hidden next row.
  const isOverflowing = useIsClipped(ref)

  UnderlineNavItemsRegistry.useRegisterDescendant(isOverflowing ? allProps : null)

  const keyDownHandler = React.useCallback(
    (event: React.KeyboardEvent<HTMLAnchorElement>) => {
      if ((event.key === ' ' || event.key === 'Enter') && !event.defaultPrevented && typeof onSelect === 'function') {
        onSelect(event)
      }
    },
    [onSelect],
  )
  const clickHandler = React.useCallback(
    (event: React.MouseEvent<HTMLAnchorElement>) => {
      if (!event.defaultPrevented && typeof onSelect === 'function') {
        onSelect(event)
      }
    },
    [onSelect],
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
        id={isOverflowing && menuOpen ? undefined : allProps.id}
        tabIndex={isOverflowing ? -1 : allProps.tabIndex}
      >
        {children}
      </UnderlineItem>
    </li>
  )
}) as StringClassNameForwardRefComponent<'a', UnderlineNavItemOwnProps>

UnderlineNavItem.displayName = 'UnderlineNavItem'
