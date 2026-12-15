import {createRef} from 'react'
import UnderlinePanels from './UnderlinePanels'

export function shouldAcceptDivRefByDefault() {
  return (
    <UnderlinePanels aria-label="Tabs" ref={createRef<HTMLDivElement>()}>
      {null}
    </UnderlinePanels>
  )
}

export function shouldRejectNonDivRefByDefault() {
  return (
    <UnderlinePanels
      aria-label="Tabs"
      // @ts-expect-error the default wrapper requires a div ref
      ref={createRef<HTMLButtonElement>()}
    >
      {null}
    </UnderlinePanels>
  )
}

export function shouldAcceptAlternateElementRef() {
  return (
    <UnderlinePanels as="section" aria-label="Tabs" ref={createRef<HTMLElement>()}>
      {null}
    </UnderlinePanels>
  )
}

export function shouldRejectIncorrectAlternateElementRef() {
  return (
    <UnderlinePanels
      as="button"
      aria-label="Tabs"
      // @ts-expect-error a button wrapper requires a button ref
      ref={createRef<HTMLDivElement>()}
    >
      {null}
    </UnderlinePanels>
  )
}
