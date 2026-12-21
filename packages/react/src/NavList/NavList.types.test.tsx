import type React from 'react'
import {NavList} from './index'

const NavLinkLike: React.FC<{
  to: string
  className?: string | ((state: {isActive: boolean}) => string)
  children?: React.ReactNode
}> = () => null

export function shouldAcceptStringClassNameFromCustomAs() {
  return (
    <NavList.Item as={NavLinkLike} to="/home" className="custom">
      Home
    </NavList.Item>
  )
}

export function shouldStillAcceptDeprecatedFunctionClassNameFromCustomAs() {
  return (
    <NavList.Item as={NavLinkLike} to="/home" className={({isActive}) => (isActive ? 'active' : '')}>
      Home
    </NavList.Item>
  )
}
