import React from 'react'
import {render} from '@testing-library/react'
import {describe, expect, it} from 'vitest'
import {page, userEvent} from 'vitest/browser'
import {getElementRef, usePart, validateRenderProp, type PartDefaults, type PartRenderProp} from './renderPart'

type RenderProps = React.ButtonHTMLAttributes<HTMLButtonElement> & React.RefAttributes<HTMLButtonElement>
type State = {active: boolean}

interface PartProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  as?: React.ElementType
  render?: PartRenderProp<RenderProps, State>
  primerProps?: PartDefaults<RenderProps>
  forcedProps?: Partial<RenderProps>
}

const Part = React.forwardRef<HTMLButtonElement, PartProps>(function Part(
  {as, render, primerProps, forcedProps, ...props},
  ref,
) {
  const part = usePart<RenderProps, State, HTMLButtonElement>('TestPart', {
    defaultElement: 'button',
    as,
    render,
    props,
    state: {active: true},
    ref,
  })
  return <part.Component {...part.getProps(primerProps)} {...forcedProps} />
})

const CustomButton = React.forwardRef<HTMLButtonElement, React.ButtonHTMLAttributes<HTMLButtonElement>>(
  function CustomButton(props, ref) {
    return <button data-component="CustomButton" {...props} ref={ref} type="button" />
  },
)

describe('usePart', () => {
  it('passes incoming consumer and render element props to function defaults', async () => {
    render(
      <Part
        aria-label="Consumer"
        primerProps={incoming => ({title: `${incoming['aria-label']} ${incoming.className}`})}
        render={
          <button className="target" type="button">
            Continue
          </button>
        }
      />,
    )
    await expect.element(page.getByRole('button', {name: 'Consumer'})).toHaveAttribute('title', 'Consumer target')
  })

  it('keeps the rendered element mounted when an inline render function changes', async () => {
    const renderPart = (label: string) => (
      <Part
        render={props => <input {...(props as React.InputHTMLAttributes<HTMLInputElement>)} aria-label={label} />}
      />
    )
    const {rerender} = render(renderPart('First'))
    const input = page.getByRole('textbox').element()
    rerender(renderPart('Second'))
    await expect.element(page.getByRole('textbox', {name: 'Second'})).toBeInTheDocument()
    expect(page.getByRole('textbox').element()).toBe(input)
  })

  it('merges element props, handlers and refs in component, consumer and target order', async () => {
    const calls: string[] = []
    const partRef = React.createRef<HTMLButtonElement>()
    const targetRef = React.createRef<HTMLButtonElement>()
    render(
      <Part
        ref={partRef}
        primerProps={{
          className: 'primer',
          style: {color: 'red', margin: 3},
          onClick: () => calls.push('primer'),
        }}
        className="consumer"
        style={{color: 'green'}}
        onClick={() => calls.push('consumer')}
        render={
          <button
            ref={targetRef}
            className="target"
            style={{color: 'blue'}}
            type="button"
            onClick={() => calls.push('target')}
          >
            Continue
          </button>
        }
      />,
    )
    const button = page.getByRole('button', {name: 'Continue'})
    await expect.element(button).toHaveClass('primer', 'consumer', 'target')
    await expect.element(button).toHaveStyle({color: 'rgb(0, 0, 255)', margin: '3px'})
    expect(partRef.current).toBe(button.element())
    expect(targetRef.current).toBe(button.element())
    await userEvent.click(button)
    expect(calls).toEqual(['primer', 'consumer', 'target'])
  })

  it('passes merged props, state, ref and the part identifier to consumer-owned render callbacks', async () => {
    const ref = React.createRef<HTMLButtonElement>()
    render(
      <Part
        ref={ref}
        className="consumer"
        render={(props, state) => (
          <button {...props} type="button" data-active={state.active}>
            Continue
          </button>
        )}
      />,
    )
    const button = page.getByRole('button', {name: 'Continue'})
    await expect.element(button).toHaveClass('consumer')
    await expect.element(button).toHaveAttribute('data-active', 'true')
    await expect.element(button).toHaveAttribute('data-component', 'TestPart')
    expect(ref.current).toBe(button.element())
  })

  it('preserves the selector of custom targets used with as or render', async () => {
    const {rerender} = render(
      <Part as={CustomButton} className="consumer">
        Continue
      </Part>,
    )
    const button = page.getByRole('button', {name: 'Continue'})
    await expect.element(button).toHaveAttribute('data-component', 'CustomButton')
    await expect.element(button).toHaveClass('consumer')

    rerender(<Part className="consumer" render={<CustomButton>Continue</CustomButton>} />)
    await expect.element(button).toHaveAttribute('data-component', 'CustomButton')
    await expect.element(button).toHaveClass('consumer')
  })

  it('rejects legacy string refs on render elements with a useful error', () => {
    // React 18 accepts string refs even though React 19's types do not.
    const legacyProps: React.ButtonHTMLAttributes<HTMLButtonElement> = Object.assign(
      {type: 'button' as const},
      {ref: 'legacy'},
    )
    expect(() => getElementRef(<button {...legacyProps} type="button" />)).toThrow(
      'String refs are not supported on `render` elements. Use an object or callback ref instead.',
    )
  })

  it('applies forced props after consumer props while retaining the merged ref', async () => {
    const ref = React.createRef<HTMLButtonElement>()
    render(
      <Part ref={ref} primerProps={{title: 'primer'}} title="consumer" forcedProps={{title: 'forced'}}>
        Continue
      </Part>,
    )
    const button = page.getByRole('button', {name: 'Continue'})
    await expect.element(button).toHaveAttribute('title', 'forced')
    await expect.element(button).toHaveAttribute('data-component', 'TestPart')
    expect(ref.current).toBe(button.element())
  })

  it('rejects conflicting targets and fragments', () => {
    expect(() => validateRenderProp('TestPart', 'a', <button type="button" />)).toThrow(
      'TestPart cannot use both `as` and `render`.',
    )
    expect(() => validateRenderProp('TestPart', React.Fragment, undefined)).toThrow(
      'TestPart needs an element that accepts props and a ref.',
    )
    expect(() => validateRenderProp('TestPart', undefined, <></>)).toThrow(
      'TestPart needs an element that accepts props and a ref.',
    )
  })

  it('rejects invalid render values at runtime', () => {
    expect(() => validateRenderProp('TestPart', undefined, 'button')).toThrow(
      'TestPart `render` must be a React element or a render function.',
    )
    expect(() => validateRenderProp('TestPart', undefined, null)).toThrow(
      'TestPart `render` must be a React element or a render function.',
    )
  })
})
