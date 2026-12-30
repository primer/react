import React from 'react'
import Label from './Label'

export function shouldAcceptCallWithNoProps() {
  return <Label />
}

export function shouldUseSpanRefByDefault() {
  return <Label ref={React.createRef<HTMLSpanElement>()} />
}

const CustomComponent = React.forwardRef<HTMLDivElement, {children?: React.ReactNode}>((props, ref) => (
  <div ref={ref} {...props} />
))

export function shouldAcceptCustomComponent() {
  return <Label as={CustomComponent} ref={React.createRef<HTMLDivElement>()} />
}

export function shouldAcceptButtonProps() {
  return (
    <Label
      as="button"
      disabled
      ref={React.createRef<HTMLButtonElement>()}
      onClick={event => {
        type Event = Expect<Equal<typeof event, React.MouseEvent<HTMLButtonElement>>>
      }}
    />
  )
}

export function shouldRejectIncorrectRef() {
  // @ts-expect-error a button requires a button ref
  return <Label as="button" ref={React.createRef<HTMLAnchorElement>()} />
}

export function shouldAcceptTrailingActionAsElementTypeOrNode() {
  const TrailingIcon = () => <svg aria-hidden="true" />
  return (
    <>
      <Label trailingAction={TrailingIcon} />
      <Label trailingAction={<svg aria-hidden="true" />} />
      <Label trailingAction="icon" />
    </>
  )
}

type Expect<T extends true> = T
type Equal<X, Y> = (<T>() => T extends X ? 1 : 2) extends <T>() => T extends Y ? 1 : 2 ? true : false
