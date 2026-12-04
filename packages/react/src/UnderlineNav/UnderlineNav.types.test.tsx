import React from 'react'
import {UnderlineNav} from '.'

type RouterLinkProps = {
  to: string
  className?: string | ((state: {isActive: boolean}) => string)
  children?: React.ReactNode
}

const RouterLink = React.forwardRef<HTMLAnchorElement, RouterLinkProps>(({to, className, children}, ref) => (
  <a ref={ref} href={to} className={typeof className === 'function' ? className({isActive: true}) : className}>
    {children}
  </a>
))

export function shouldAcceptStringClassName() {
  return (
    <UnderlineNav.Item as={RouterLink} to="/code" className="active">
      Code
    </UnderlineNav.Item>
  )
}

export function shouldRejectFunctionClassName() {
  const className = ({isActive}: {isActive: boolean}) => (isActive ? 'active' : '')
  // @ts-expect-error UnderlineNav.Item merges className as a string before passing it to the link
  return <UnderlineNav.Item as={RouterLink} to="/code" className={className} />
}

export function shouldRequireRouterLinkProps() {
  // @ts-expect-error RouterLink requires to
  return <UnderlineNav.Item as={RouterLink} className="active" />
}
