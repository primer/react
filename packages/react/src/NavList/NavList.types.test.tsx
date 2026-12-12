import type React from 'react'
import {NavList} from './index'
import type {NavListItemProps} from './NavList'

const RouterLink: React.FC<{
  to: string
  className?: string | ((state: {isActive: boolean}) => string)
  children?: React.ReactNode
}> = () => null

export function shouldAcceptStringClassName() {
  return (
    <>
      <NavList.Item className="default" href="#">
        Default link
      </NavList.Item>
      <NavList.Item as="button" className="button">
        Button
      </NavList.Item>
      <NavList.Item as={RouterLink} to="/home" className="custom">
        Custom link
      </NavList.Item>
    </>
  )
}

export function shouldRejectFunctionClassNameFromCustomAs() {
  const active = ({isActive}: {isActive: boolean}) => (isActive ? 'active' : '')
  const props: NavListItemProps<typeof RouterLink> = {
    as: RouterLink,
    to: '/',
    // @ts-expect-error className is merged with Primer styles and must be a string
    className: active,
    children: 'Link',
  }
  return <NavList.Item {...props} />
}
