import {clsx} from 'clsx'
import type {To} from 'history'
import React from 'react'

import styles from './SubNav.module.css'
import type {WithSlotMarker} from '../utils/types'
import type {ForwardRefComponent as PolymorphicForwardRefComponent} from '../utils/polymorphic'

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
  {actions, className, children, label, align, full, ...rest},
  forwardRef,
) {
  return (
    <nav
      ref={forwardRef}
      className={clsx(className, 'SubNav', styles.SubNav)}
      aria-label={label}
      {...rest}
      data-align={align}
      data-full={full ? '' : undefined}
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

// `to` is left to the `as` component so its destination type and requiredness apply
type SubNavLinkOwnProps = Omit<SubNavLinkProps, keyof React.ComponentProps<'a'> | 'to'> & {
  /**
   * Class name(s) for custom styling.
   */
  className?: string
  /**
   * The element or component to render, such as React Router's `Link`.
   *
   * @default 'a'
   */
  as?: React.ElementType
}

// Native anchor props come from the `as` element so its ref and event handler types apply. The `SubNavLinkProps`
// signature keeps spreading a `SubNavLinkProps` object (whose `ref` allows legacy string refs) working. It comes
// first so prop extraction and docs read the polymorphic signature
type SubNavLinkComponent = ((props: SubNavLinkProps & {as?: never}) => React.ReactElement | null) &
  PolymorphicForwardRefComponent<'a', SubNavLinkOwnProps>

const SubNavLink = React.forwardRef<HTMLAnchorElement, SubNavLinkProps & Pick<SubNavLinkOwnProps, 'as'>>(
  ({as: Component = 'a', children, className, selected, ...rest}, forwardRef) => {
    return (
      <Component
        ref={forwardRef}
        className={clsx(className, styles.Link)}
        data-selected={selected}
        aria-current={selected}
        {...rest}
        data-component="SubNav.Link"
      >
        {children}
      </Component>
    )
  },
) as SubNavLinkComponent

SubNavLink.displayName = 'SubNav.Link'

export default Object.assign(SubNav, {
  Link: SubNavLink as WithSlotMarker<typeof SubNavLink>,
  Links: SubNavLinks,
  __SLOT__: Symbol('SubNav'),
})
;(SubNavLink as WithSlotMarker<typeof SubNavLink>).__SLOT__ = Symbol('SubNav.Link')
