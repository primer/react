import {clsx} from 'clsx'
import type {To} from 'history'
import React from 'react'

import styles from './SubNav.module.css'
import type {WithSlotMarker} from '../utils/types'

export type SubNavProps = React.ComponentProps<'nav'> & {
  /**
   * Place another element, such as a button, to the opposite side of the navigation items.
   */
  actions?: React.ReactNode
  /**
   * Use `right` to have navigation items aligned right.
   */
  align?: 'right'
  /**
   * Used to make navigation fill the width of the container.
   */
  full?: boolean
  /**
   * Used to set the `aria-label` on the top level `<nav>` element.
   */
  label?: string
}
export type SubNavLinksProps = React.ComponentProps<'div'>
export type SubNavLinkProps = React.ComponentProps<'a'> & {
  /**
   * Used when the item is rendered using a component like React Router's `Link`. The path to navigate to.
   */
  to?: To
  /**
   * Whether this item represents the current page. Sets `aria-current` and the selected styles.
   */
  selected?: boolean
}

const SubNav = React.forwardRef<HTMLElement, SubNavProps>(function SubNav(
  {actions, className, children, label, ...rest},
  forwardRef,
) {
  return (
    <nav
      ref={forwardRef}
      className={clsx(className, 'SubNav', styles.SubNav)}
      aria-label={label}
      {...rest}
      data-component="SubNav"
    >
      <div className={clsx('SubNav-body', styles.Body)}>{children}</div>
      {actions && <div className={clsx('SubNav-actions', styles.Actions)}>{actions}</div>}
    </nav>
  )
})
SubNav.displayName = 'SubNav'

// SubNav.Links

const SubNavLinks = React.forwardRef<HTMLDivElement, SubNavLinksProps>(({children, className, ...rest}, forwardRef) => {
  return (
    <div ref={forwardRef} className={clsx(className, styles.Links)} {...rest} data-component="SubNav.Links">
      {children}
    </div>
  )
})
SubNavLinks.displayName = 'SubNav.Links'

// SubNav.Link

const SubNavLink = React.forwardRef<HTMLAnchorElement, SubNavLinkProps>(
  ({children, className, ...rest}, forwardRef) => {
    return (
      <a
        ref={forwardRef}
        className={clsx(className, styles.Link)}
        data-selected={rest.selected}
        aria-current={rest.selected}
        {...rest}
        data-component="SubNav.Link"
      >
        {children}
      </a>
    )
  },
)

SubNavLink.displayName = 'SubNav.Link'

export default Object.assign(SubNav, {
  Link: SubNavLink as WithSlotMarker<typeof SubNavLink>,
  Links: SubNavLinks,
  __SLOT__: Symbol('SubNav'),
})
;(SubNavLink as WithSlotMarker<typeof SubNavLink>).__SLOT__ = Symbol('SubNav.Link')
