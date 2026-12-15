import React from 'react'
import {TopicTag} from './TopicTag'

export function shouldAcceptAnchorRefByDefault() {
  return <TopicTag href="/topics/react" ref={React.createRef<HTMLAnchorElement>()} />
}

export function shouldAcceptButtonRef() {
  return <TopicTag as="button" type="button" ref={React.createRef<HTMLButtonElement>()} />
}

const CustomLink = React.forwardRef<HTMLAnchorElement, {to: string; children?: React.ReactNode}>(
  ({to, children}, ref) => (
    <a href={to} ref={ref}>
      {children}
    </a>
  ),
)

export function shouldAcceptCustomComponentRef() {
  return <TopicTag as={CustomLink} to="/topics/react" ref={React.createRef<HTMLAnchorElement>()} />
}

export function shouldRejectIncorrectRef() {
  // @ts-expect-error a button requires a button ref
  return <TopicTag as="button" ref={React.createRef<HTMLAnchorElement>()} />
}
