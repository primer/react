import React from 'react'
import {render} from '@testing-library/react'
import {afterEach, describe, expect, it, vi} from 'vitest'
import Link from '../../../Link'
import Breadcrumbs from '../../../Breadcrumbs'
import {NavList} from '../../../NavList'
import {UnderlineNav} from '../../../UnderlineNav'

type ClassNameProp = string | ((state: {isActive: boolean}) => string)

const NavLinkLike = React.forwardRef<
  HTMLAnchorElement,
  Omit<React.ComponentPropsWithoutRef<'a'>, 'className'> & {className?: ClassNameProp}
>(({className, children, ...props}, ref) => (
  <a {...props} ref={ref} className={typeof className === 'string' ? className : undefined}>
    {children}
  </a>
))

const items: Array<[string, (className: ClassNameProp) => React.ReactElement]> = [
  [
    'Link',
    className => (
      <Link as={NavLinkLike} href="#" className={className}>
        Link
      </Link>
    ),
  ],
  [
    'Breadcrumbs.Item',
    className => (
      <Breadcrumbs.Item as={NavLinkLike} href="#" className={className}>
        Item
      </Breadcrumbs.Item>
    ),
  ],
  [
    'NavList.Item',
    className => (
      <NavList>
        <NavList.Item as={NavLinkLike} href="#" className={className}>
          Item
        </NavList.Item>
      </NavList>
    ),
  ],
  [
    'UnderlineNav.Item',
    className => (
      <UnderlineNav aria-label="Main">
        <UnderlineNav.Item as={NavLinkLike} href="#" className={className}>
          Item
        </UnderlineNav.Item>
      </UnderlineNav>
    ),
  ],
]

describe('useFunctionClassNameWarning', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it.each(items)('warns when %s receives a function `className`, and not for a string', (name, renderItem) => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})

    const {unmount} = render(renderItem('custom'))
    expect(warn).not.toHaveBeenCalled()
    unmount()

    render(renderItem(({isActive}) => (isActive ? 'active' : '')))
    expect(warn).toHaveBeenCalledWith(
      'Warning:',
      expect.stringContaining(`${name}: a function \`className\` is ignored`),
    )
  })
})
