import React from 'react'
import {NavList} from './index'

const RouterLink = React.forwardRef<
  HTMLAnchorElement,
  {to: string; children?: React.ReactNode; onClick?: React.MouseEventHandler<HTMLAnchorElement>}
>(({to, children, ...props}, ref) => (
  <a href={to} ref={ref} {...props}>
    {children}
  </a>
))

export function shouldAcceptDefaultGroupExpandItems() {
  return (
    <NavList.GroupExpand
      items={[
        {
          text: 'Getting started',
          href: '/start',
          onClick: event => {
            type Event = Expect<Equal<typeof event, React.MouseEvent<HTMLAnchorElement>>>
          },
        },
      ]}
    />
  )
}

export function shouldAcceptAlternateIntrinsicGroupExpandItems() {
  return (
    <NavList.GroupExpand
      items={[
        {
          text: 'Action',
          as: 'button',
          ref: React.createRef<HTMLButtonElement>(),
          onClick: event => {
            type Event = Expect<Equal<typeof event, React.MouseEvent<HTMLButtonElement>>>
          },
        },
      ]}
    />
  )
}

export function shouldKeepDefaultAndAlternateGroupExpandItemsCorrelated() {
  return (
    <NavList.GroupExpand
      items={[
        {
          text: 'Default link',
          href: '/start',
          ref: React.createRef<HTMLAnchorElement>(),
          onClick: event => {
            type DefaultEvent = Expect<Equal<typeof event, React.MouseEvent<HTMLAnchorElement>>>
          },
        },
        {
          text: 'Action',
          as: 'button',
          ref: React.createRef<HTMLButtonElement>(),
          onClick: event => {
            type ButtonEvent = Expect<Equal<typeof event, React.MouseEvent<HTMLButtonElement>>>
          },
        },
      ]}
    />
  )
}

export function shouldAcceptCustomGroupExpandItems() {
  return (
    <NavList.GroupExpand
      items={[
        {
          text: 'Getting started',
          as: RouterLink,
          to: '/start',
          ref: React.createRef<HTMLAnchorElement>(),
          onClick: event => {
            type Event = Expect<Equal<typeof event, React.MouseEvent<HTMLAnchorElement>>>
          },
        },
      ]}
    />
  )
}

export function shouldAcceptDefaultAndCustomGroupExpandItemsTogether() {
  return (
    <NavList.GroupExpand<'a' | typeof RouterLink>
      items={[
        {text: 'Default link', href: '/start'},
        {text: 'Router link', as: RouterLink, to: '/router'},
      ]}
    />
  )
}

export function shouldRequireCustomGroupExpandItemProps() {
  const items = [{text: 'Getting started', as: RouterLink}]
  // @ts-expect-error RouterLink requires its `to` prop
  return <NavList.GroupExpand items={items} />
}

export function shouldRequireCustomGroupExpandItemPropsInAUnion() {
  const items = [{text: 'Getting started', as: RouterLink}]
  // @ts-expect-error RouterLink requires its `to` prop when used in a union
  return <NavList.GroupExpand<'a' | typeof RouterLink> items={items} />
}

export function shouldRejectIncorrectGroupExpandItemRef() {
  return (
    <NavList.GroupExpand
      items={[
        {
          text: 'Getting started',
          as: RouterLink,
          to: '/start',
          // @ts-expect-error RouterLink renders an anchor and requires an anchor ref
          ref: React.createRef<HTMLButtonElement>(),
        },
      ]}
    />
  )
}

export function shouldRejectButtonRefsForDefaultGroupExpandItems() {
  return (
    <NavList.GroupExpand
      items={[
        {
          text: 'Getting started',
          href: '/start',
          // @ts-expect-error Default items render anchors and require an anchor ref
          ref: React.createRef<HTMLButtonElement>(),
        },
      ]}
    />
  )
}

type Expect<T extends true> = T
type Equal<X, Y> = (<T>() => T extends X ? 1 : 2) extends <T>() => T extends Y ? 1 : 2 ? true : false
