import React from 'react'
import Breadcrumbs from '../Breadcrumbs'

export function shouldAcceptCallWithNoProps() {
  return (
    <>
      <Breadcrumbs />
      <Breadcrumbs.Item />
    </>
  )
}

export function shouldNotAcceptSystemProps() {
  return (
    <>
      {/* @ts-expect-error system props should not be accepted */}
      <Breadcrumbs backgroundColor="maroon" />
      {/* @ts-expect-error system props should not be accepted */}
      <Breadcrumbs.Item backgroundColor="fuchsia" />
    </>
  )
}

const RouterLink = React.forwardRef<
  HTMLAnchorElement,
  {
    to: string
    className?: string | ((state: {isActive: boolean}) => string)
    children?: React.ReactNode
  }
>(({to, children}, ref) => (
  <a href={to} ref={ref}>
    {children}
  </a>
))

export function shouldAcceptRouterLinkAs() {
  return (
    <>
      <Breadcrumbs.Item as={RouterLink} to="/home" className="custom">
        Home
      </Breadcrumbs.Item>
      {/* @ts-expect-error the custom component requires to */}
      <Breadcrumbs.Item as={RouterLink}>Home</Breadcrumbs.Item>
    </>
  )
}

export function shouldRejectFunctionClassNameFromCustomAs() {
  // @ts-expect-error className is merged with Primer styles and must be a string
  return <Breadcrumbs.Item as={RouterLink} to="/home" className={({isActive}) => (isActive ? 'active' : '')} />
}
