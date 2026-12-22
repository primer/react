import React from 'react'
import {Dialog} from './Dialog'

/* Dialog Version 2? */

export function shouldAcceptCallWithNoProps() {
  return <Dialog onClose={() => null} />
}

export function shouldNotAcceptSystemProps() {
  // @ts-expect-error system props should not be accepted
  return <Dialog onClose={() => null} backgroundColor="tomato" />
}

export function partsAcceptAsRenderAndRefs() {
  const divRef = React.createRef<HTMLDivElement>()
  const headingRef = React.createRef<HTMLHeadingElement>()
  const buttonRef = React.createRef<HTMLButtonElement>()
  const anchorRef = React.createRef<HTMLAnchorElement>()
  return (
    <>
      <Dialog onClose={() => {}} as="section" ref={divRef} />
      <Dialog onClose={() => {}} render={props => <form {...props} />} />
      <Dialog.Header ref={divRef} as="header" />
      <Dialog.Title ref={headingRef} />
      <Dialog.Title as="h2" render={undefined} />
      <Dialog.Subtitle render={props => <p {...props} />} />
      <Dialog.Body ref={divRef} onScroll={event => event.currentTarget.scrollTop} />
      <Dialog.Footer render={<footer />} />
      <Dialog.CloseButton onClose={() => {}} ref={buttonRef} />
      <Dialog.CloseButton onClose={() => {}} as="a" href="#close" ref={anchorRef} />
      <Dialog.CloseButton onClose={() => {}} render={<button type="button">Done</button>} />
      {/* @ts-expect-error onClose is required */}
      <Dialog.CloseButton />
      {/* @ts-expect-error the default h1 does not accept a button ref */}
      <Dialog.Title ref={buttonRef} />
      {/* @ts-expect-error as and render are mutually exclusive */}
      <Dialog.Body as="section" render={<div />} />
    </>
  )
}
