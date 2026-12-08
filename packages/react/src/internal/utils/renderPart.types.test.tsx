import React from 'react'
import {expectTypeOf} from 'vitest'
import type {PolymorphicRenderComponent, PolymorphicRenderProps} from './renderPart'

type RenderProps = React.ButtonHTMLAttributes<HTMLButtonElement> & React.RefAttributes<HTMLButtonElement>
type State = {active: boolean}

declare const Part: PolymorphicRenderComponent<'button', object, RenderProps, State>

const buttonRef = React.createRef<HTMLButtonElement>()
const anchorRef = React.createRef<HTMLAnchorElement>()

;<Part
  ref={buttonRef}
  onClick={event => expectTypeOf(event.currentTarget).toEqualTypeOf<EventTarget & HTMLButtonElement>()}
/>
;<Part
  as="a"
  href="/details"
  ref={anchorRef}
  onClick={event => expectTypeOf(event.currentTarget).toEqualTypeOf<EventTarget & HTMLAnchorElement>()}
/>
;<Part
  render={(props, state) => {
    expectTypeOf(props).toEqualTypeOf<RenderProps>()
    expectTypeOf(state).toEqualTypeOf<State>()
    return <button {...props} type="button" />
  }}
  ref={buttonRef}
/>
;<Part render={<button type="button">Continue</button>} ref={buttonRef} />
;<Part
  render={
    <a ref={anchorRef} href="/details">
      Details
    </a>
  }
/>

const Link = React.forwardRef<HTMLAnchorElement, {to: string} & React.ComponentPropsWithoutRef<'a'>>(
  ({to, children, ...props}, ref) => (
    <a {...props} href={to} ref={ref}>
      {children}
    </a>
  ),
)

;<Part as={Link} to="/details" ref={anchorRef} />

function WrappedPart(props: PolymorphicRenderProps<'button', object, RenderProps, State, 'a'>) {
  return <Part {...props} />
}

;<WrappedPart as="a" href="/details" ref={anchorRef} />

function WrappedGenericPart<As extends React.ElementType = 'button'>(
  props: PolymorphicRenderProps<'button', object, RenderProps, State, As>,
) {
  return <Part {...props} />
}

;<WrappedGenericPart as="a" href="/details" ref={anchorRef} />

// @ts-expect-error The default button requires a button ref.
;<Part ref={anchorRef} />
// @ts-expect-error The default button does not accept anchor attributes.
;<Part href="/details" />
// @ts-expect-error The selected anchor requires an anchor ref.
;<Part as="a" ref={buttonRef} />
// @ts-expect-error The selected component requires its own props.
;<Part as={Link} />
// @ts-expect-error as and render are mutually exclusive.
;<Part as="a" render={<button type="button" />} />
