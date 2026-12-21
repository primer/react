import type {Location, Pathname} from 'history'
import React from 'react'
import {clsx} from 'clsx'
import classes from './Header.module.css'
import type {ForwardRefComponent as PolymorphicForwardRefComponent} from '../utils/polymorphic'

export type HeaderProps = React.ComponentProps<'header'> & {
  /**
   * The element type to render the header as
   *
   * @default 'header'
   */
  as?: React.ElementType
}
export type HeaderItemProps = React.ComponentProps<'div'> & {
  /** Stretches item to fill the available space */
  full?: boolean
}
export type HeaderLinkProps = React.ComponentProps<'a'> & {
  /** Passed to the `as` component, for router link components that navigate with a `to` prop */
  to?: Location | Pathname
  /**
   * The element type to render the link as
   *
   * @default 'a'
   */
  as?: React.ElementType
}

const Header = React.forwardRef<HTMLElement, HeaderProps>(function Header(
  {as: BaseComponent = 'header', children, className, ...rest},
  forwardRef,
) {
  return (
    <BaseComponent ref={forwardRef} className={clsx(className, classes.Header)} {...rest} data-component="Header">
      {children}
    </BaseComponent>
  )
}) as PolymorphicForwardRefComponent<'header', HeaderProps>

Header.displayName = 'Header'

const HeaderItem = React.forwardRef<HTMLDivElement, HeaderItemProps>(function HeaderItem(
  {children, className, full, ...rest},
  forwardRef,
) {
  return (
    <div
      ref={forwardRef}
      className={clsx(className, classes.HeaderItem)}
      data-full={full}
      {...rest}
      data-component="Header.Item"
    >
      {children}
    </div>
  )
})

HeaderItem.displayName = 'Header.Item'

const HeaderLink = React.forwardRef<HTMLAnchorElement, HeaderLinkProps>(function HeaderLink(
  {children, className, as: BaseComponent = 'a', ...rest},
  forwardRef,
) {
  return (
    <BaseComponent
      ref={forwardRef}
      className={clsx(className, classes.HeaderLink)}
      {...rest}
      data-component="Header.Link"
    >
      {children}
    </BaseComponent>
  )
})

HeaderLink.displayName = 'Header.Link'

export default Object.assign(Header, {Link: HeaderLink, Item: HeaderItem})
