import React from 'react'
import {Announce} from '../Announce'

export function shouldAcceptDivRefByDefault() {
  return <Announce ref={React.createRef<HTMLDivElement>()}>Message</Announce>
}

export function shouldAcceptAlternateElementRef() {
  return (
    <Announce as="span" ref={React.createRef<HTMLSpanElement>()}>
      Message
    </Announce>
  )
}

export function shouldRejectIncorrectRef() {
  // @ts-expect-error a div requires a div ref
  return <Announce ref={React.createRef<SVGSVGElement>()}>Message</Announce>
}
