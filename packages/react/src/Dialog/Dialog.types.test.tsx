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

function AlertDialog(props: Omit<React.ComponentProps<typeof Dialog>, 'role'>) {
  return <Dialog {...props} width={props.width ?? 'large'} role="alertdialog" />
}

export function wrappersCanOmitFromComponentProps() {
  return <AlertDialog title="Delete" onClose={() => {}} />
}

function Custom(props: React.HTMLAttributes<HTMLDivElement> & {required: string}) {
  return <div {...props} />
}

export function partsAcceptAsRenderAndRefs() {
  const divRef = React.createRef<HTMLDivElement>()
  const headingRef = React.createRef<HTMLHeadingElement>()
  const buttonRef = React.createRef<HTMLButtonElement>()
  const anchorRef = React.createRef<HTMLAnchorElement>()
  const formRef = React.createRef<HTMLFormElement>()
  return (
    <>
      <Dialog onClose={() => {}} as="section" ref={divRef} />
      <Dialog onClose={() => {}} render={props => <section {...props} />} />
      <Dialog onClose={() => {}} as="form" ref={formRef} onSubmit={event => event.currentTarget.requestSubmit()} />
      <Dialog onClose={() => {}} as={Custom} required="yes" />
      {/* @ts-expect-error a form target does not accept a div ref */}
      <Dialog onClose={() => {}} as="form" ref={divRef} />
      {/* @ts-expect-error a custom target keeps its required props */}
      <Dialog onClose={() => {}} as={Custom} />
      {/* @ts-expect-error as and render are mutually exclusive */}
      <Dialog onClose={() => {}} as="section" render={<section />} />
      {/* @ts-expect-error as and render are mutually exclusive, including the default element */}
      <Dialog onClose={() => {}} as="div" render={<section />} />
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
