import React from 'react'
import {Dialog as StableDialog} from '../../index'
import {Dialog} from '..'
import type {DialogOpenChange, DialogTitleProps} from '.'
import {expectTypeOf} from 'vitest'

const divRef = React.createRef<HTMLDivElement>()
const buttonRef = React.createRef<HTMLButtonElement>()
const anchorRef = React.createRef<HTMLAnchorElement>()
const headingRef = React.createRef<HTMLHeadingElement>()
const paragraphRef = React.createRef<HTMLParagraphElement>()
const formRef = React.createRef<HTMLFormElement>()
const navRef = React.createRef<HTMLElement>()

const stableCases = [
  () => <StableDialog title="Settings" onClose={() => {}} />,
  () => (
    <StableDialog.CloseButton onClose={() => {}} ref={buttonRef}>
      ignored
    </StableDialog.CloseButton>
  ),
  // @ts-expect-error Parts are only available from the experimental entry point
  () => <StableDialog.Root />,
]
void stableCases

const CustomLink = React.forwardRef<HTMLAnchorElement, {to: string} & React.ComponentPropsWithoutRef<'a'>>(
  ({to, children, ...props}, ref) => (
    <a {...props} href={to} ref={ref}>
      {children}
    </a>
  ),
)

function WrappedTitle(props: DialogTitleProps<'h2'>) {
  return <Dialog.Title {...props} />
}

const cases = [
  () => <Dialog title="Configured" onClose={() => {}} ref={divRef} />,
  () => <Dialog onClose={() => {}} as="form" ref={formRef} onSubmit={event => event.currentTarget.requestSubmit()} />,
  () => <Dialog onClose={() => {}} as={CustomLink} to="/settings" ref={anchorRef} />,
  () => <Dialog onClose={() => {}} as="form" title={<span>Settings</span>} ref={formRef} />,
  () => <Dialog onClose={() => {}} as={CustomLink} to="/settings" title={<span>Settings</span>} />,
  () => <Dialog onClose={() => {}} render={<form />} title={<span>Settings</span>} />,
  // @ts-expect-error The JSX title does not relax the target's ref type.
  () => <Dialog onClose={() => {}} as="form" title={<span>Settings</span>} ref={divRef} />,
  // @ts-expect-error A form target does not accept a div ref.
  () => <Dialog onClose={() => {}} as="form" ref={divRef} />,
  // @ts-expect-error Custom component required props must be supplied.
  () => <Dialog onClose={() => {}} as={CustomLink} />,
  // @ts-expect-error as and render are mutually exclusive.
  () => <Dialog onClose={() => {}} as="section" render={<section />} />,
  // @ts-expect-error as and render are mutually exclusive, including the default element.
  () => <Dialog onClose={() => {}} as="div" render={<section />} />,
  () => (
    <Dialog.Root
      onOpenChange={change => {
        expectTypeOf(change).toEqualTypeOf<DialogOpenChange>()
        expectTypeOf(change.reason).toEqualTypeOf<'trigger-press' | 'close-press' | 'escape' | 'light-dismiss'>()
      }}
    />
  ),
  () => (
    <Dialog.Trigger
      ref={buttonRef}
      onClick={event => expectTypeOf(event.currentTarget).toEqualTypeOf<EventTarget & HTMLButtonElement>()}
    />
  ),
  () => <Dialog.Trigger as="a" href="#settings" ref={anchorRef} />,
  () => <Dialog.Trigger as={CustomLink} to="/settings" ref={anchorRef} />,
  () => <Dialog.Trigger render={props => <button type="button" {...props} />} />,
  () => <Dialog.Popup ref={divRef} width="medium" />,
  () => (
    <Dialog.Popup
      as="form"
      ref={formRef}
      onSubmit={event => expectTypeOf(event.currentTarget).toEqualTypeOf<EventTarget & HTMLFormElement>()}
    />
  ),
  () => <Dialog.Popup render={<form />} />,
  () => <Dialog.Header as="header" />,
  () => <Dialog.Title ref={headingRef} />,
  () => <Dialog.Title as="h2" ref={headingRef} />,
  () => <Dialog.Title render={props => <h2 {...props}>Settings</h2>} />,
  () => <Dialog.Description ref={paragraphRef} />,
  () => <Dialog.Body ref={divRef} />,
  () => <Dialog.Footer as="footer" />,
  () => <Dialog.Actions ref={divRef} />,
  () => <Dialog.Close ref={buttonRef} />,
  () => <Dialog.Close closeOnFirstEscape={false} />,
  () => <Dialog.Close render={props => <button type="button" {...props} />} />,
  () => <WrappedTitle as="h2" ref={headingRef} />,
  () => (
    <Dialog.ContextArea
      ref={divRef}
      onClick={event => expectTypeOf(event.currentTarget).toEqualTypeOf<EventTarget & HTMLDivElement>()}
    />
  ),
  () => <Dialog.ContextArea as={CustomLink} to="/parent" ref={anchorRef} />,
  () => <Dialog.LeadingAction ref={divRef} />,
  () => <Dialog.LeadingAction render={props => <span {...props} />} />,
  () => <Dialog.Navigation as="nav" ref={navRef} aria-label="Sections" />,
  () => <Dialog.Navigation render={<nav aria-label="Sections" />} />,
  () => <Dialog.Body padding="none" as="section" ref={navRef} />,
  () => <Dialog.Header ref={divRef} />,
  () => <Dialog.Footer ref={divRef} />,
  () => <Dialog.Description as="section" ref={navRef} />,
  () => <Dialog.Actions as={CustomLink} to="/more" ref={anchorRef} />,
  // @ts-expect-error Custom component required props must be supplied.
  () => <Dialog.ContextArea as={CustomLink} />,
  // @ts-expect-error The default div does not accept a button ref.
  () => <Dialog.LeadingAction ref={buttonRef} />,
  // @ts-expect-error as and render are mutually exclusive.
  () => <Dialog.Navigation as="nav" render={<nav />} />,
  // @ts-expect-error Body padding only accepts the documented values.
  () => <Dialog.Body padding="spacious" />,
  // @ts-expect-error Custom component required props must be supplied.
  () => <Dialog.Trigger as={CustomLink} />,
  // @ts-expect-error The selected anchor requires an anchor ref.
  () => <Dialog.Trigger as="a" ref={buttonRef} />,
  // @ts-expect-error The default button does not accept an anchor ref.
  () => <Dialog.Close ref={anchorRef} />,
  // @ts-expect-error The default div does not accept a button ref.
  () => <Dialog.Popup ref={buttonRef} />,
  // @ts-expect-error as and render are mutually exclusive.
  () => <Dialog.Body as="section" render={<div />} />,
]
void cases

expectTypeOf<React.ComponentRef<typeof Dialog.Trigger>>().toEqualTypeOf<HTMLButtonElement>()
expectTypeOf<React.ComponentRef<typeof Dialog.Popup>>().toEqualTypeOf<HTMLDivElement>()
