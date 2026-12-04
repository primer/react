import React from 'react'
import {NavList} from './NavList'

const RouterLink = React.forwardRef<HTMLAnchorElement, {to: string; className?: string; children?: React.ReactNode}>(
  ({to, children, ...props}, ref) => (
    <a {...props} href={to} ref={ref}>
      {children}
    </a>
  ),
)

export function shouldAcceptExpandableRouterLinks() {
  return <NavList.GroupExpand items={[{text: 'Start', as: RouterLink, to: '/start'}]} />
}

export function shouldRequireRouterDestinations() {
  // @ts-expect-error RouterLink requires to
  return <NavList.GroupExpand items={[{text: 'Start', as: RouterLink}]} />
}

export function shouldAcceptNativeExpandableLinks() {
  return <NavList.GroupExpand items={[{text: 'Start', href: '/start'}]} ref={React.createRef<HTMLButtonElement>()} />
}

export function shouldRejectUnknownNativeLinkProps() {
  // @ts-expect-error anchor items do not have a to prop
  return <NavList.GroupExpand items={[{text: 'Start', href: '/start', to: '/start'}]} />
}
