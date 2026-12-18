import {clsx} from 'clsx'
import type {To} from 'history'
import React from 'react'

import styles from './SubNav.module.css'
import {fixedForwardRef, type PolymorphicProps} from '../utils/modern-polymorphic'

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
type SubNavLinkOwnProps = {
  /**
   * Class name(s) for custom styling.
   */
  className?: string
  /**
   * Used when the item is rendered using a component like React Router's `Link`. The path to navigate to.
   */
  to?: To
  /**
   * Whether this item represents the current page. Sets `aria-current` and the selected styles.
   */
  selected?: boolean
}
export type SubNavLinkProps<As extends React.ElementType = 'a'> = PolymorphicProps<As, 'a', SubNavLinkOwnProps>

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

const SubNavLink = fixedForwardRef(
  <As extends React.ElementType = 'a'>(
    props: SubNavLinkProps<As>,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    forwardRef: React.ForwardedRef<any>,
  ) => {
    const {as: Component = 'a', children, className, selected, ...rest} = props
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
)

export default Object.assign(SubNav, {
  Link: Object.assign(SubNavLink, {displayName: 'SubNav.Link', __SLOT__: Symbol('SubNav.Link')}),
  Links: SubNavLinks,
  __SLOT__: Symbol('SubNav'),
})
