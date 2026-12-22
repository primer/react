import React from 'react'
import {expectTypeOf} from 'vitest'
import {
  Blankslate,
  type BlankslateProps,
  type BlankslatePolymorphicProps,
  type BlankslateTitleProps,
  type BlankslateVisualProps,
  type BlankslateHeadingProps,
  type BlankslateDescriptionProps,
  type BlankslateActionsProps,
  type BlankslatePrimaryActionProps,
  type BlankslateDefaultActionProps,
  type BlankslateLinkProps,
  type BlankslateSecondaryActionProps,
} from '../experimental'

const divRef = React.createRef<HTMLDivElement>()
const headingRef = React.createRef<HTMLHeadingElement>()
const buttonRef = React.createRef<HTMLButtonElement>()
const anchorRef = React.createRef<HTMLAnchorElement>()
declare const dynamicHref: string
declare const optionalHref: string | undefined
declare const legacyStringRef: string

interface EmptyStateProps extends BlankslateProps, React.ComponentProps<typeof Blankslate> {
  message: string
}

interface VisualProps extends BlankslateVisualProps, React.ComponentProps<typeof Blankslate.Visual> {
  label: string
}

interface HeadingProps extends BlankslateHeadingProps, React.ComponentProps<typeof Blankslate.Heading> {
  label: string
}

interface DescriptionProps extends BlankslateDescriptionProps, React.ComponentProps<typeof Blankslate.Description> {
  label: string
}

interface ActionsProps extends BlankslateActionsProps, React.ComponentProps<typeof Blankslate.Actions> {
  label: string
}

interface LinkProps extends BlankslateLinkProps, React.ComponentProps<typeof Blankslate.Link> {
  label: string
}

interface SecondaryActionProps
  extends BlankslateSecondaryActionProps,
    React.ComponentProps<typeof Blankslate.SecondaryAction> {
  label: string
}

function EmptyState({message, ...props}: EmptyStateProps) {
  return <Blankslate {...props}>{message}</Blankslate>
}

function LegacyParts(props: {
  visual: VisualProps
  heading: HeadingProps
  description: DescriptionProps
  actions: ActionsProps
  link: LinkProps
  secondaryAction: SecondaryActionProps
}) {
  return (
    <Blankslate>
      <Blankslate.Visual {...props.visual} />
      <Blankslate.Heading {...props.heading} />
      <Blankslate.Description {...props.description} />
      <Blankslate.Actions {...props.actions}>
        <Blankslate.Link {...props.link} />
        <Blankslate.SecondaryAction {...props.secondaryAction} />
      </Blankslate.Actions>
    </Blankslate>
  )
}

function PrimaryAction(props: React.ComponentProps<typeof Blankslate.PrimaryAction>) {
  return <Blankslate.PrimaryAction {...props} />
}

function DefaultAction(props: React.ComponentProps<typeof Blankslate.DefaultAction>) {
  return <Blankslate.DefaultAction {...props} />
}

const legacyPrimaryProps: BlankslatePrimaryActionProps = {href: optionalHref, children: 'Create'}
const legacyDefaultProps: BlankslateDefaultActionProps = {href: optionalHref, children: 'Browse'}
const wrappedHeadingProps: React.ComponentProps<typeof Blankslate.Heading> = {as: 'h3', children: 'No results'}
const customDescriptionProps: BlankslateDescriptionProps<'div'> = {as: 'div', ref: divRef}
const customActionProps: BlankslatePrimaryActionProps<'button'> = {
  ref: buttonRef,
  render: props => <button type="button" {...props} />,
}

const RouterLink = React.forwardRef<HTMLAnchorElement, {to: string} & React.ComponentPropsWithoutRef<'a'>>(
  ({to, children, ...props}, ref) => (
    <a {...props} href={to} ref={ref}>
      {children}
    </a>
  ),
)

function Title(props: BlankslateTitleProps<'h3'>) {
  return <Blankslate.Title {...props} />
}

const sectionProps: BlankslatePolymorphicProps<'section'> = {as: 'section', 'aria-label': 'Results'}

const cases = [
  () => <EmptyState message="No results" />,
  () => (
    <LegacyParts
      visual={{label: 'Visual'}}
      heading={{as: 'h3', label: 'Heading'}}
      description={{label: 'Description'}}
      actions={{label: 'Actions'}}
      link={{href: '/help', label: 'Link'}}
      secondaryAction={{href: '/help', label: 'Secondary action'}}
    />
  ),
  () => <PrimaryAction href="/new">Create</PrimaryAction>,
  () => <DefaultAction href="/templates">Browse</DefaultAction>,
  () => <PrimaryAction {...legacyPrimaryProps} />,
  () => <DefaultAction {...legacyDefaultProps} />,
  () => <Blankslate.PrimaryAction href={optionalHref}>Create</Blankslate.PrimaryAction>,
  () => <Blankslate.DefaultAction href={optionalHref}>Browse</Blankslate.DefaultAction>,
  () => <Blankslate.Heading {...wrappedHeadingProps} />,
  () => <Blankslate.Description {...customDescriptionProps} />,
  () => <Blankslate.PrimaryAction {...customActionProps} />,
  () => (
    <Blankslate.DefaultAction
      href={optionalHref}
      onClick={event =>
        expectTypeOf(event.currentTarget).toEqualTypeOf<EventTarget & (HTMLAnchorElement | HTMLButtonElement)>()
      }
    />
  ),
  () => (
    <Blankslate.PrimaryAction href={undefined} ref={buttonRef}>
      Create
    </Blankslate.PrimaryAction>
  ),
  () => <Blankslate {...sectionProps} />,
  () => (
    <Blankslate
      ref={divRef}
      onClick={event => expectTypeOf(event.currentTarget).toEqualTypeOf<EventTarget & HTMLDivElement>()}
    />
  ),
  () => <Blankslate as={RouterLink} to="/results" ref={anchorRef} />,
  () => (
    <Title as="h3" ref={headingRef}>
      No results
    </Title>
  ),
  () => (
    <Blankslate.Heading as="h1" ref={headingRef}>
      No results
    </Blankslate.Heading>
  ),
  () => <Blankslate.Visual as="img" alt="" src="/empty.svg" />,
  () => <Blankslate.Description as="div" ref={divRef} />,
  () => <Blankslate.Actions as="section" aria-label="Next steps" />,
  () => (
    <Blankslate.PrimaryAction
      ref={buttonRef}
      onClick={event => expectTypeOf(event.currentTarget).toEqualTypeOf<EventTarget & HTMLButtonElement>()}
    />
  ),
  () => (
    <Blankslate.PrimaryAction
      href="/new"
      ref={anchorRef}
      target="_blank"
      onClick={event => expectTypeOf(event.currentTarget).toEqualTypeOf<EventTarget & HTMLAnchorElement>()}
    />
  ),
  () => (
    <Blankslate.DefaultAction
      as="a"
      href="/new"
      ref={anchorRef}
      onClick={event => expectTypeOf(event.currentTarget).toEqualTypeOf<EventTarget & HTMLAnchorElement>()}
    />
  ),
  () => <Blankslate.DefaultAction as={RouterLink} to="/new" ref={anchorRef} />,
  () => (
    <Blankslate.PrimaryAction
      href=""
      ref={buttonRef}
      onClick={event => expectTypeOf(event.currentTarget).toEqualTypeOf<EventTarget & HTMLButtonElement>()}
    />
  ),
  () => (
    <Blankslate.PrimaryAction
      href={dynamicHref}
      onClick={event =>
        expectTypeOf(event.currentTarget).toEqualTypeOf<EventTarget & (HTMLAnchorElement | HTMLButtonElement)>()
      }
    />
  ),
  () => <Blankslate.Link as={RouterLink} to="/help" ref={anchorRef} />,
  () => <Blankslate.SecondaryAction href="/help" target="_blank" ref={anchorRef} />,
  () => (
    <Blankslate.Link
      as="button"
      ref={buttonRef}
      onClick={event => expectTypeOf(event.currentTarget).toEqualTypeOf<EventTarget & HTMLButtonElement>()}
    />
  ),
  () => (
    <Blankslate
      render={(props, state) => {
        expectTypeOf(state.size).toEqualTypeOf<'small' | 'medium' | 'large'>()
        expectTypeOf(state.border).toEqualTypeOf<boolean>()
        expectTypeOf(props.ref).toEqualTypeOf<React.Ref<HTMLDivElement> | undefined>()
        return <div {...props} />
      }}
    />
  ),
  () => <Blankslate.Title render={props => <h2 {...props}>{props.children}</h2>} />,
  () => <Blankslate.Description render={<p ref={React.createRef<HTMLParagraphElement>()} />} />,
  () => (
    <Blankslate.PrimaryAction
      render={props => {
        expectTypeOf(props.ref).toEqualTypeOf<React.Ref<HTMLButtonElement> | undefined>()
        return <button type="button" {...props} />
      }}
    />
  ),
  () => <Blankslate.DefaultAction href="/new" render={props => <a {...props}>{props.children}</a>} />,
  () => <Blankslate.Link render={props => <a {...props}>{props.children}</a>} />,
  // @ts-expect-error A custom target requires its own props.
  () => <Blankslate.PrimaryAction as={RouterLink} />,
  // @ts-expect-error The default root cannot receive an anchor ref.
  () => <Blankslate ref={anchorRef} />,
  // @ts-expect-error The default button cannot receive an anchor ref.
  () => <Blankslate.PrimaryAction ref={anchorRef} />,
  // @ts-expect-error An anchor target cannot receive a button ref.
  () => <Blankslate.DefaultAction as="a" ref={buttonRef} />,
  // @ts-expect-error The href shorthand renders an anchor.
  () => <Blankslate.PrimaryAction href="/new" ref={buttonRef} />,
  // @ts-expect-error The empty href shorthand preserves the legacy button.
  () => <Blankslate.PrimaryAction href="" ref={anchorRef} />,
  // @ts-expect-error A custom anchor target cannot receive a button ref.
  () => <Blankslate.Link as={RouterLink} to="/help" ref={buttonRef} />,
  // @ts-expect-error Title's as must preserve heading semantics.
  () => <Blankslate.Title as="span" />,
  // @ts-expect-error Choose as or render, not both.
  () => <Blankslate as="section" render={<div />} />,
  // @ts-expect-error The compatibility signature must not allow as and render together.
  () => <Blankslate as="div" render={<div />} />,
  // @ts-expect-error Existing heading levels do not allow as and render together.
  () => <Blankslate.Heading as="h3" render={<h3>No results</h3>} />,
  // @ts-expect-error Forwarded refs must not accept legacy string refs.
  () => <Blankslate.Heading ref={legacyStringRef} />,
  // @ts-expect-error An undefined href still renders a button.
  () => <Blankslate.PrimaryAction href={undefined} ref={anchorRef} />,
  // @ts-expect-error Choose as or render, not both.
  () => <Blankslate.DefaultAction as="a" href="/new" render={<a href="/new">New</a>} />,
  // @ts-expect-error A custom target requires a defined as.
  () => <Blankslate.Link<typeof RouterLink> to="/help" />,
]
void cases
