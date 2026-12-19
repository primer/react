import React from 'react'
import {expectTypeOf} from 'vitest'
import {PlusIcon} from '@primer/octicons-react'
import {IconButton} from '../../Button'
import type {IconButtonProps} from '../../Button'
import {RenderPart} from '../components/RenderPart'
import {forwardRenderPart, type PolymorphicRenderComponent, type PolymorphicRenderProps} from './renderPart'

type RenderProps = React.ButtonHTMLAttributes<HTMLButtonElement> & React.RefAttributes<HTMLButtonElement>
type State = {active: boolean}

const renderWithRequiredInputs = ({id}: {id: string}, {active}: State) => <div id={id} hidden={!active} />
const renderWithOptionalValue = ({value}: {value?: string}) => <div>{value}</div>
const renderIconButton = (props: IconButtonProps) => <IconButton {...props} />

export const renderPartOptionCases = [
  () => (
    <RenderPart id="test" partOptions={{name: 'TestPart', render: renderWithRequiredInputs, state: {active: true}}} />
  ),
  () => (
    // @ts-expect-error The callback requires an id.
    <RenderPart partOptions={{name: 'TestPart', render: renderWithRequiredInputs, state: {active: true}}} />
  ),
  () => (
    // @ts-expect-error The callback requires state.
    <RenderPart id="test" partOptions={{name: 'TestPart', render: renderWithRequiredInputs}} />
  ),
  () => (
    // @ts-expect-error A supplied value must match the callback's prop type.
    <RenderPart value={42} partOptions={{name: 'TestPart', render: renderWithOptionalValue}} />
  ),
  () => (
    <RenderPart
      icon={PlusIcon}
      aria-label="Close"
      size="small"
      partOptions={{name: 'TestPart', as: IconButton, render: renderIconButton}}
    />
  ),
]

declare const Part: PolymorphicRenderComponent<'button', object, RenderProps, State>
declare const DefaultPart: PolymorphicRenderComponent<'button'>
declare const PartWithoutRef: PolymorphicRenderComponent<
  'button',
  object,
  React.ButtonHTMLAttributes<HTMLButtonElement>,
  State
>
declare const PartWithoutRefKey: PolymorphicRenderComponent<
  'button',
  object,
  React.ComponentPropsWithoutRef<'button'>,
  State
>
declare const PartWithBroadRenderRef: PolymorphicRenderComponent<
  'button',
  object,
  React.ButtonHTMLAttributes<HTMLButtonElement> & {ref?: React.RefCallback<HTMLElement>},
  State
>
declare const PartWithUnionRenderProps: PolymorphicRenderComponent<
  'div',
  object,
  {kind: 'text'; text: string} | {kind: 'count'; count: number}
>
declare const PartWithUnionOwnPropsAndBroadRef: PolymorphicRenderComponent<
  'div',
  {kind: 'text'; text: string} | {kind: 'count'; count: number}
>
declare const PartWithChildren: PolymorphicRenderComponent<'button', {children?: React.ReactNode}>
declare const PartWithLabel: PolymorphicRenderComponent<'button', {label: React.ReactNode}>
declare const HeadingPart: PolymorphicRenderComponent<'h2'>
declare const optionalHeading: 'h2' | 'h3' | 'h4' | undefined
declare const optionalAnchorOrButton: 'a' | 'button' | undefined
declare const SpanPart: PolymorphicRenderComponent<'span'>
declare const optionalAnchor: 'a' | undefined
declare const optionalDiv: 'div' | undefined
const divRef = React.createRef<HTMLDivElement>()
declare const optionalUnionTarget:
  | React.FC<({title: string; extra: number} | {title?: string}) & React.RefAttributes<HTMLButtonElement>>
  | undefined
declare const PartWithDefaultedComponent: PolymorphicRenderComponent<typeof DefaultedLabel>
declare const dynamicElement: 'a' | 'button'
declare const dynamicComponent: 'button' | typeof Link
declare const dynamicReservedComponent: 'button' | typeof RequiresRender
declare const dynamicLabelComponent: typeof RequiredLabel | typeof OptionalLabel
declare const dynamicChildrenComponent: typeof RequiredChildren | typeof OptionalChildren
declare const optionalChildrenTarget: typeof OptionalChildren | 'button'
declare const optionalLabelTarget: typeof OptionalLabel | 'button'
declare const broadElement: React.ElementType

const buttonRef = React.createRef<HTMLButtonElement>()
const anchorRef = React.createRef<HTMLAnchorElement>()
const elementRef = React.createRef<HTMLElement>()
const divElementRef = React.createRef<HTMLElement>()
const buttonOnlyClick: React.MouseEventHandler<HTMLButtonElement> = event => event.currentTarget.checkValidity()
const dynamicClick: React.MouseEventHandler<HTMLAnchorElement | HTMLButtonElement> = event =>
  event.currentTarget.focus()

const Link = React.forwardRef<HTMLAnchorElement, {to: string} & React.ComponentPropsWithoutRef<'a'>>(
  ({to, children, ...props}, ref) => (
    <a {...props} href={to} ref={ref}>
      {children}
    </a>
  ),
)

function WrappedPart(props: PolymorphicRenderProps<'button', object, RenderProps, State, 'a'>) {
  return <Part {...props} />
}

function WrappedGenericPart<As extends React.ElementType = 'button'>(
  props: PolymorphicRenderProps<'button', object, RenderProps, State, As>,
) {
  return <Part {...props} />
}

function RequiresRender({label, render}: {label: string; render: () => React.ReactNode}) {
  return (
    <>
      {label}
      {render()}
    </>
  )
}

function RequiresAs({as, href}: {as: 'a'; href: string}) {
  return <a href={href}>{as}</a>
}

function OptionalRender({label, render}: {label: string; render?: () => React.ReactNode}) {
  return (
    <>
      {label}
      {render?.()}
    </>
  )
}

const DefaultedRender = Object.assign(
  React.forwardRef<HTMLButtonElement, {render: () => React.ReactNode}>(({render}, ref) => (
    <button ref={ref} type="button">
      {render()}
    </button>
  )),
  {defaultProps: {render: () => 'Details'}},
)

const DefaultedLabel = Object.assign(
  React.forwardRef<HTMLButtonElement, {label: string}>(({label}, ref) => (
    <button ref={ref} type="button">
      {label}
    </button>
  )),
  {defaultProps: {label: 'Details'}},
)

function DiscriminatedChildren(props: {kind: 'text'; children: string} | {kind: 'count'; children: number}) {
  return <span>{props.children}</span>
}

function RequiredChildren({children}: {children: string}) {
  return <span>{children.toUpperCase()}</span>
}

function OptionalChildren({children}: {children?: string}) {
  return <span>{children}</span>
}

function RequiredLabel({label}: {label: string}) {
  return <span>{label}</span>
}

function OptionalLabel({label}: {label?: string}) {
  return <span>{label}</span>
}

const cases = [
  () => (
    <Part
      ref={buttonRef}
      onClick={event => expectTypeOf(event.currentTarget).toEqualTypeOf<EventTarget & HTMLButtonElement>()}
    />
  ),
  () => (
    <Part
      as="a"
      href="/details"
      ref={anchorRef}
      onClick={event => expectTypeOf(event.currentTarget).toEqualTypeOf<EventTarget & HTMLAnchorElement>()}
    />
  ),
  () => (
    <Part
      render={(props, state) => {
        expectTypeOf(props.ref).toEqualTypeOf<React.Ref<HTMLButtonElement> | undefined>()
        expectTypeOf(state).toEqualTypeOf<State>()
        return <button {...props} type="button" />
      }}
      ref={buttonRef}
    />
  ),
  () => <Part render={<button type="button">Continue</button>} ref={buttonRef} />,
  () => (
    <Part
      render={
        <a ref={anchorRef} href="/details">
          Details
        </a>
      }
    />
  ),
  () => <Part as={Link} to="/details" ref={anchorRef} />,
  () => <WrappedPart as="a" href="/details" ref={anchorRef} />,
  () => <WrappedGenericPart as="a" href="/details" ref={anchorRef} />,
  () => <WrappedGenericPart ref={buttonRef} />,
  // @ts-expect-error The default button requires a button ref.
  () => <Part ref={anchorRef} />,
  // @ts-expect-error The default button does not accept anchor attributes.
  () => <Part href="/details" />,
  // @ts-expect-error The selected button does not accept anchor attributes.
  () => <Part as="button" href="/details" />,
  // @ts-expect-error The selected anchor requires an anchor ref.
  () => <Part as="a" ref={buttonRef} />,
  // @ts-expect-error The selected component requires its own props.
  () => <Part as={Link} />,
  // @ts-expect-error as and render are mutually exclusive.
  () => <Part as="a" render={<button type="button" />} />,
  // @ts-expect-error A non-default target needs `as`; otherwise the default button renders.
  () => <WrappedPart href="/details" ref={anchorRef} />,
  // @ts-expect-error A non-default target needs a defined `as`.
  () => <WrappedPart as={undefined} href="/details" ref={anchorRef} />,
  () => <HeadingPart as={optionalHeading}>Title</HeadingPart>,
  // @ts-expect-error An optional target with different props still needs a defined `as`.
  () => <Part as={optionalAnchorOrButton} href="/details" />,
  // @ts-expect-error The default span does not accept anchor attributes.
  () => <SpanPart as={optionalAnchor} href="/details" />,
  // @ts-expect-error The default span does not fit a div ref.
  () => <SpanPart as={optionalDiv} ref={divRef} />,
  // @ts-expect-error The default button does not accept a prop from one branch of the target's props.
  () => <DefaultPart as={optionalUnionTarget} title="Details" extra={1} />,
  // @ts-expect-error An explicit non-default target needs `as`.
  () => <WrappedGenericPart<'a'> href="/details" ref={anchorRef} />,
  () => (
    <PartWithoutRefKey
      render={props => {
        expectTypeOf(props.ref).toEqualTypeOf<React.Ref<HTMLButtonElement> | undefined>()
        return <button {...props} type="button" />
      }}
    />
  ),
  () => (
    <DefaultPart
      render={props => {
        expectTypeOf(props.ref).toEqualTypeOf<React.Ref<HTMLButtonElement> | undefined>()
        return <button {...props} type="button" />
      }}
    />
  ),
  // @ts-expect-error The default button's ref does not accept an anchor ref.
  () => <DefaultPart render={<button type="button" />} ref={anchorRef} />,
  () => (
    <PartWithoutRef
      render={props => {
        expectTypeOf(props.ref).toEqualTypeOf<React.Ref<HTMLButtonElement> | undefined>()
        return <button {...props} type="button" />
      }}
    />
  ),
  // @ts-expect-error The default button's ref does not accept an anchor ref.
  () => <PartWithoutRef render={<button type="button" />} ref={anchorRef} />,
  // @ts-expect-error A broad callback ref does not change the default button's ref type.
  () => <PartWithBroadRenderRef render={props => <button {...props} type="button" />} ref={anchorRef} />,
  () => (
    <PartWithBroadRenderRef
      ref={elementRef}
      render={props => {
        expectTypeOf(props.ref).toEqualTypeOf<React.RefCallback<HTMLElement> | undefined>()
        return <button {...props} type="button" />
      }}
    />
  ),
  () => <PartWithDefaultedComponent />,
  () => <PartWithDefaultedComponent render={<DefaultedLabel />} />,
  () => (
    <PartWithDefaultedComponent
      render={props => {
        expectTypeOf(props.label).toEqualTypeOf<string | undefined>()
        return <button type="button">{props.label ?? 'Fallback'}</button>
      }}
    />
  ),
  () => <PartWithChildren as={RequiredChildren}>Details</PartWithChildren>,
  // @ts-expect-error The selected component requires children.
  () => <PartWithChildren as={RequiredChildren} />,
  // @ts-expect-error The selected component requires string children.
  () => <PartWithChildren as={RequiredChildren}>{42}</PartWithChildren>,
  () => <PartWithChildren>{42}</PartWithChildren>,
  () => <PartWithChildren as={OptionalChildren} />,
  () => <PartWithChildren as={OptionalChildren}>Details</PartWithChildren>,
  // @ts-expect-error Optional children must still match the selected component's type.
  () => <PartWithChildren as={OptionalChildren}>{42}</PartWithChildren>,
  () => <PartWithChildren as={optionalChildrenTarget}>Details</PartWithChildren>,
  // @ts-expect-error One possible component only accepts string children when supplied.
  () => <PartWithChildren as={optionalChildrenTarget}>{42}</PartWithChildren>,
  () => <PartWithLabel as={OptionalLabel} label="Details" />,
  // @ts-expect-error An optional target prop does not remove the part's requirement.
  () => <PartWithLabel as={OptionalLabel} />,
  // @ts-expect-error The shared label must satisfy the target's type.
  () => <PartWithLabel as={OptionalLabel} label={42} />,
  () => <PartWithLabel as={optionalLabelTarget} label="Details" />,
  // @ts-expect-error The part-owned label must satisfy a target that declares it.
  () => <PartWithLabel as={optionalLabelTarget} label={42} />,
  () => <PartWithChildren as={dynamicChildrenComponent}>Details</PartWithChildren>,
  () => (
    <PartWithChildren as={DiscriminatedChildren} kind="text">
      Details
    </PartWithChildren>
  ),
  () => (
    <PartWithChildren as={DiscriminatedChildren} kind="count">
      {42}
    </PartWithChildren>
  ),
  () => (
    // @ts-expect-error Count children must be numbers.
    <PartWithChildren as={DiscriminatedChildren} kind="count">
      Details
    </PartWithChildren>
  ),
  () => (
    <PartWithUnionRenderProps
      render={props => (props.kind === 'text' ? <span>{props.text}</span> : <span>{props.count.toFixed()}</span>)}
    />
  ),
  () => <PartWithUnionOwnPropsAndBroadRef kind="text" text="Details" render={<div />} ref={divElementRef} />,
  () => <PartWithUnionOwnPropsAndBroadRef kind="count" count={1} render={<div />} ref={divElementRef} />,
  // @ts-expect-error The selected text branch requires text when using a broad object ref.
  () => <PartWithUnionOwnPropsAndBroadRef kind="text" render={<div />} ref={divElementRef} />,
  // @ts-expect-error The selected count branch requires count when using a broad object ref.
  () => <PartWithUnionOwnPropsAndBroadRef kind="count" render={<div />} ref={divElementRef} />,
  // @ts-expect-error One possible component requires string children.
  () => <PartWithChildren as={dynamicChildrenComponent} />,
  // @ts-expect-error A fully widened target must be narrowed before relying on button-specific props.
  () => <Part as={broadElement} onClick={event => event.currentTarget.checkValidity()} />,
  // @ts-expect-error A fully widened target must be narrowed.
  () => <Part as={broadElement} className="shared" />,
  // @ts-expect-error A target requiring render cannot receive it through as.
  () => <Part as={RequiresRender} label="Details" />,
  // @ts-expect-error A target requiring as cannot receive it through as.
  () => <Part as={RequiresAs} href="/details" />,
  () => <Part as={OptionalRender} label="Details" />,
  () => <DefaultedRender />,
  () => <Part as={DefaultedRender} />,
  () => <Part as={IconButton} icon={PlusIcon} aria-label="Continue" />,
  // @ts-expect-error IconButton requires an accessible label.
  () => <Part as={IconButton} icon={PlusIcon} />,
  // @ts-expect-error IconButton defaults to a button, not an anchor.
  () => <Part as={IconButton} icon={PlusIcon} aria-label="Continue" href="/details" />,
  () => <Part as={dynamicElement} className="shared" />,
  () => <Part as={dynamicElement} onClick={dynamicClick} />,
  () => <Part as={dynamicElement} onClick={event => event.currentTarget.focus()} />,
  // @ts-expect-error href is not valid for every possible selected element.
  () => <Part as={dynamicElement} href="/details" />,
  // @ts-expect-error The selected element may be an anchor.
  () => <Part as={dynamicElement} ref={buttonRef} />,
  // @ts-expect-error The selected element may be an anchor.
  () => <Part as={dynamicElement} onClick={buttonOnlyClick} />,
  // @ts-expect-error The selected element may be an anchor.
  () => <Part as={dynamicElement} onClick={event => event.currentTarget.checkValidity()} />,
  // @ts-expect-error The selected element may be a button.
  () => <Part as={dynamicElement} onClick={event => event.currentTarget.href.toUpperCase()} />,
  // @ts-expect-error The selected component may require a destination.
  () => <Part as={dynamicComponent} />,
  // @ts-expect-error A selected component requires a reserved prop.
  () => <Part as={dynamicReservedComponent} />,
  () => <Part as={dynamicLabelComponent} label="Details" />,
  // @ts-expect-error One possible component requires a label.
  () => <Part as={dynamicLabelComponent} />,
]

const ForwardedPart = forwardRenderPart<'button', {tone?: 'neutral'}, RenderProps, State>(function ForwardedPart(
  {as: Component = 'button', render, tone: _tone, ...props},
  ref,
) {
  expectTypeOf(ref).toEqualTypeOf<React.ForwardedRef<HTMLButtonElement>>()
  return (
    <RenderPart
      {...props}
      ref={ref}
      partOptions={{name: 'ForwardedPart', as: Component, render, state: {active: true}}}
    />
  )
})

export const forwardRenderPartCases = [
  () => (
    <ForwardedPart
      ref={buttonRef}
      tone="neutral"
      onClick={event => expectTypeOf(event.currentTarget).toEqualTypeOf<EventTarget & HTMLButtonElement>()}
    />
  ),
  () => (
    <ForwardedPart
      as="a"
      href="/details"
      ref={anchorRef}
      onClick={event => expectTypeOf(event.currentTarget).toEqualTypeOf<EventTarget & HTMLAnchorElement>()}
    />
  ),
  () => <ForwardedPart as={Link} to="/details" ref={anchorRef} />,
  () => (
    <ForwardedPart
      render={(props, state) => {
        expectTypeOf(state).toEqualTypeOf<State>()
        return <button {...props} type="button" />
      }}
    />
  ),
  // @ts-expect-error A custom target keeps its required props.
  () => <ForwardedPart as={Link} />,
  // @ts-expect-error The default element needs a button ref.
  () => <ForwardedPart ref={divRef} />,
  // @ts-expect-error Own props keep their types.
  () => <ForwardedPart tone="loud" />,
]
