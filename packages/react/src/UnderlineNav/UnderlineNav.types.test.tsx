import React from 'react'
import {UnderlineNav} from './index'
import type {UnderlineNavItemProps} from './index'

export function shouldAcceptAllAnchorAttributesInItemProps(): UnderlineNavItemProps {
  return {
    href: '/code',
    target: '_blank',
    rel: 'noopener',
    download: 'file.txt',
    title: 'Code',
    className: 'item',
    onClick: event => {
      type Event = Expect<Equal<typeof event, React.MouseEvent<HTMLAnchorElement>>>
    },
    onSelect: event => {
      type Event = Expect<
        Equal<typeof event, React.MouseEvent<HTMLAnchorElement> | React.KeyboardEvent<HTMLAnchorElement>>
      >
    },
  }
}

export function shouldKeepAnchorEventTypesByDefault() {
  return (
    <UnderlineNav.Item
      href="/code"
      target="_blank"
      rel="noopener"
      download="file.txt"
      ref={React.createRef<HTMLAnchorElement>()}
      onClick={event => {
        type Event = Expect<Equal<typeof event, React.MouseEvent<HTMLAnchorElement>>>
      }}
      onSelect={event => {
        type Event = Expect<
          Equal<typeof event, React.MouseEvent<HTMLAnchorElement> | React.KeyboardEvent<HTMLAnchorElement>>
        >
      }}
    >
      Code
    </UnderlineNav.Item>
  )
}

export function shouldInferButtonEventTypesFromAs() {
  return (
    <UnderlineNav.Item
      as="button"
      onClick={event => {
        type Event = Expect<Equal<typeof event, React.MouseEvent<HTMLButtonElement>>>
      }}
    >
      Code
    </UnderlineNav.Item>
  )
}

const CustomLink = React.forwardRef<
  HTMLAnchorElement,
  {
    to: string
    style?: (state: {isActive: boolean}) => React.CSSProperties
    className?: string | ((state: {isActive: boolean}) => string | undefined)
    children?: React.ReactNode
  }
>(({to, style, className, children}, ref) => (
  <a
    href={to}
    style={style?.({isActive: false})}
    className={typeof className === 'function' ? className({isActive: false}) : className}
    ref={ref}
  >
    {children}
  </a>
))

export function shouldKeepOverlappingPropTypesFromCustomAs() {
  return (
    <UnderlineNav.Item as={CustomLink} to="/code" style={({isActive}) => ({fontWeight: isActive ? 'bold' : 'normal'})}>
      Code
    </UnderlineNav.Item>
  )
}

export function shouldRequireCustomAsProps() {
  // @ts-expect-error the custom component requires to
  return <UnderlineNav.Item as={CustomLink}>Code</UnderlineNav.Item>
}

export function shouldInferClassNameCallbackStateFromCustomAs() {
  return (
    <UnderlineNav.Item
      as={CustomLink}
      to="/code"
      ref={React.createRef<HTMLAnchorElement>()}
      className={({isActive}) => {
        type State = Expect<Equal<typeof isActive, boolean>>
        return isActive ? 'active' : undefined
      }}
    >
      Code
    </UnderlineNav.Item>
  )
}

export function shouldRejectClassNameCallbacksForNativeElements() {
  // @ts-expect-error native anchors accept string class names
  return <UnderlineNav.Item className={() => 'active'}>Code</UnderlineNav.Item>
}

export function shouldTypeRefsFromAs() {
  return (
    <>
      <UnderlineNav.Item ref={React.createRef<HTMLAnchorElement>()}>Code</UnderlineNav.Item>
      <UnderlineNav.Item as="button" ref={React.createRef<HTMLButtonElement>()}>
        Code
      </UnderlineNav.Item>
      {/* @ts-expect-error the default element is an anchor */}
      <UnderlineNav.Item ref={React.createRef<HTMLButtonElement>()}>Code</UnderlineNav.Item>
    </>
  )
}

type Expect<T extends true> = T
type Equal<X, Y> = (<T>() => T extends X ? 1 : 2) extends <T>() => T extends Y ? 1 : 2 ? true : false

const NavLinkLike: React.FC<{
  to: string
  className?: string | ((state: {isActive: boolean}) => string)
  children?: React.ReactNode
}> = () => null

export function shouldAcceptStringClassNameFromCustomAs() {
  return <UnderlineNav.Item as={NavLinkLike} to="/home" className="custom" />
}

export function shouldStillAcceptDeprecatedFunctionClassNameFromCustomAs() {
  return <UnderlineNav.Item as={NavLinkLike} to="/home" className={({isActive}) => (isActive ? 'active' : '')} />
}
