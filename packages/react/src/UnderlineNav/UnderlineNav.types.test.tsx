import React from 'react'
import {UnderlineNav} from './index'
import type {UnderlineNavItemProps} from './index'

export function shouldAcceptAllAnchorAttributesInItemProps(): UnderlineNavItemProps {
  return {
    href: '/code',
    target: '_blank',
    rel: 'noopener',
    download: 'file.txt',
    hrefLang: 'en',
    media: 'print',
    ping: '/ping',
    type: 'text/html',
    referrerPolicy: 'no-referrer',
    title: 'Code',
    id: 'code',
    className: 'item',
    tabIndex: 0,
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
  {to: string; className?: (state: {isActive: boolean}) => string; children?: React.ReactNode}
>(({to, className, children}, ref) => (
  <a href={to} className={className?.({isActive: false})} ref={ref}>
    {children}
  </a>
))

export function shouldKeepOverlappingPropTypesFromCustomAs() {
  return (
    <UnderlineNav.Item as={CustomLink} to="/code" className={({isActive}) => (isActive ? 'active' : '')}>
      Code
    </UnderlineNav.Item>
  )
}

type Expect<T extends true> = T
type Equal<X, Y> = (<T>() => T extends X ? 1 : 2) extends <T>() => T extends Y ? 1 : 2 ? true : false
