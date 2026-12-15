import {createRef} from 'react'
import {Blankslate} from '../Blankslate'
import type {BlankslatePrimaryActionProps} from '../Blankslate'

export function primaryActionButtonRef() {
  return <Blankslate.PrimaryAction ref={createRef<HTMLButtonElement>()}>Action</Blankslate.PrimaryAction>
}

export function primaryActionLinkRef() {
  return (
    <Blankslate.PrimaryAction href="/" ref={createRef<HTMLAnchorElement>()}>
      Action
    </Blankslate.PrimaryAction>
  )
}

export function primaryActionButtonWithAnchorRef() {
  // @ts-expect-error a button primary action needs an HTMLButtonElement ref
  return <Blankslate.PrimaryAction ref={createRef<HTMLAnchorElement>()}>Action</Blankslate.PrimaryAction>
}

export function primaryActionLinkWithButtonRef() {
  return (
    // @ts-expect-error a primary action with href needs an HTMLAnchorElement ref
    <Blankslate.PrimaryAction href="/" ref={createRef<HTMLButtonElement>()}>
      Action
    </Blankslate.PrimaryAction>
  )
}

export function primaryActionWithUnionProps(props: BlankslatePrimaryActionProps) {
  return <Blankslate.PrimaryAction {...props} />
}
