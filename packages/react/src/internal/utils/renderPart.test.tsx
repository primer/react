import React from 'react'
import {render} from '@testing-library/react'
import {describe, expect, it} from 'vitest'
import {page, userEvent} from 'vitest/browser'
import {
  getElementRef,
  getRenderElementProps,
  useRenderPart,
  validateRenderProp,
  type PartRenderProp,
} from './renderPart'

type RenderProps = React.ButtonHTMLAttributes<HTMLButtonElement> & React.RefAttributes<HTMLButtonElement>
type State = {active: boolean}

interface PartProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  as?: React.ElementType
  render?: PartRenderProp<RenderProps, State>
  primerProps?: RenderProps
  forcedProps?: Partial<RenderProps>
}

const Part = React.forwardRef<HTMLButtonElement, PartProps>(function Part(
  {as, render, primerProps = {}, forcedProps, ...consumerProps},
  ref,
) {
  return useRenderPart({
    partName: 'TestPart',
    defaultElement: 'button',
    as,
    render,
    primerProps,
    consumerProps,
    forcedProps,
    state: {active: true},
    ref,
  })
})

const CustomButton = React.forwardRef<HTMLButtonElement, React.ButtonHTMLAttributes<HTMLButtonElement>>(
  function CustomButton(props, ref) {
    return <button data-component="CustomButton" {...props} ref={ref} type="button" />
  },
)

describe('useRenderPart', () => {
  it('extracts element props without a ref and ignores render functions', () => {
    const ref = React.createRef<HTMLButtonElement>()
    const element = <button className="target" ref={ref} type="button" />
    const renderFunction = () => <button type="button" />

    expect(getRenderElementProps(element)).toEqual({className: 'target', type: 'button'})
    expect(getRenderElementProps(renderFunction)).toBeUndefined()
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
