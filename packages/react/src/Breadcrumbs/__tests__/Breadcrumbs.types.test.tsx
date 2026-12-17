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

const RouterLink = React.forwardRef<HTMLAnchorElement, {to: string; children?: React.ReactNode}>(
  ({to, children}, ref) => (
    <a href={to} ref={ref}>
      {children}
    </a>
  ),
)

export function shouldAcceptRouterLinkAs() {
  return (
    <>
      <Breadcrumbs.Item as={RouterLink} to="/home">
        Home
      </Breadcrumbs.Item>
      {/* @ts-expect-error the custom component requires to */}
      <Breadcrumbs.Item as={RouterLink}>Home</Breadcrumbs.Item>
    </>
  )
}

const NavLinkLike: React.FC<{
  to: string
  className?: string | ((state: {isActive: boolean}) => string)
  children?: React.ReactNode
}> = () => null

export function shouldAcceptStringClassNameFromCustomAs() {
  return <Breadcrumbs.Item as={NavLinkLike} to="/home" className="custom" />
}

export function shouldStillAcceptDeprecatedFunctionClassNameFromCustomAs() {
  return <Breadcrumbs.Item as={NavLinkLike} to="/home" className={({isActive}) => (isActive ? 'active' : '')} />
}
