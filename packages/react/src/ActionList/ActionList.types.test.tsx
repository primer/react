import React from 'react'
import {ActionList} from './index'
import type {ActionListLinkItemProps} from './index'

export function shouldAcceptLinkItemAs() {
  return (
    <ActionList.LinkItem
      as="button"
      active
      variant="danger"
      size="small"
      disabled
      ref={React.createRef<HTMLButtonElement>()}
      onClick={event => {
        type Event = Expect<Equal<typeof event, React.MouseEvent<HTMLButtonElement>>>
      }}
    >
      Action
    </ActionList.LinkItem>
  )
}

const CustomLink = React.forwardRef<HTMLAnchorElement, {to: string; children?: React.ReactNode}>(
  ({to, children}, ref) => {
    return (
      <a href={to} ref={ref}>
        {children}
      </a>
    )
  },
)

export function shouldAcceptCustomLinkItemAs() {
  return <ActionList.LinkItem as={CustomLink} to="/example" ref={React.createRef<HTMLAnchorElement>()} />
}

export function shouldRequireCustomLinkItemProps() {
  // @ts-expect-error the custom component requires to
  return <ActionList.LinkItem as={CustomLink} />
}

export function shouldAcceptAllAnchorAttributesInLinkItemProps() {
  const props: ActionListLinkItemProps = {
    href: '/code',
    target: '_blank',
    rel: 'noopener',
    download: 'file.txt',
    title: 'Code',
    className: 'item',
    active: true,
    onClick: event => {
      type Event = Expect<Equal<typeof event, React.MouseEvent<HTMLAnchorElement>>>
    },
  }
  return <ActionList.LinkItem {...props}>Code</ActionList.LinkItem>
}

export function shouldKeepLinkItemAnchorEventTypesByDefault() {
  return (
    <ActionList.LinkItem
      href="/code"
      target="_blank"
      rel="noopener"
      download="file.txt"
      onClick={event => {
        type Event = Expect<Equal<typeof event, React.MouseEvent<HTMLAnchorElement>>>
      }}
    >
      Code
    </ActionList.LinkItem>
  )
}

const CustomLinkWithOverlappingProps = React.forwardRef<
  HTMLAnchorElement,
  {to: string; onClick?: (to: string) => void; title?: {text: string}; children?: React.ReactNode}
>(({to, children}, ref) => (
  <a href={to} ref={ref}>
    {children}
  </a>
))

export function shouldKeepOverlappingPropTypesFromCustomLinkItemAs() {
  return (
    <ActionList.LinkItem
      as={CustomLinkWithOverlappingProps}
      to="/code"
      title={{text: 'Code'}}
      onClick={to => {
        type To = Expect<Equal<typeof to, string>>
      }}
    >
      Code
    </ActionList.LinkItem>
  )
}

export function shouldAcceptListAs() {
  return <ActionList as="ol" start={2} ref={React.createRef<HTMLOListElement>()} />
}

export function shouldRejectButtonRefOnDefaultLinkItem() {
  // @ts-expect-error the default element is an anchor
  return <ActionList.LinkItem ref={React.createRef<HTMLButtonElement>()} />
}

export function shouldAcceptConditionalLinkItemAs(shouldNavigate: boolean) {
  return (
    <ActionList.LinkItem
      as={shouldNavigate ? 'a' : 'button'}
      href={shouldNavigate ? '/code' : undefined}
      onAuxClick={() => {}}
      tabIndex={0}
    >
      Code
    </ActionList.LinkItem>
  )
}

type NavLinkProps = {
  to: string
  className?: string | ((state: {isActive: boolean}) => string)
  style?: React.CSSProperties | ((state: {isActive: boolean}) => React.CSSProperties)
} & Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, 'href' | 'className' | 'style'>

export function shouldComposeLinkItemPropsWithRouterLinkProps(props: ActionListLinkItemProps & NavLinkProps) {
  type HrefLang = Expect<Equal<typeof props.hrefLang, string | undefined>>
  return props.to
}

type Expect<T extends true> = T
type Equal<X, Y> = (<T>() => T extends X ? 1 : 2) extends <T>() => T extends Y ? 1 : 2 ? true : false

export function shouldAcceptDividerProps() {
  return (
    <ActionList.Divider
      ref={React.createRef<HTMLLIElement>()}
      id="separator"
      onClick={event => {
        type Event = Expect<Equal<typeof event, React.MouseEvent<HTMLLIElement>>>
      }}
    />
  )
}
