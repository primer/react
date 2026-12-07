import React from 'react'
import {render} from '@testing-library/react'
import {describe, expect, it, vi} from 'vitest'
import {page, userEvent} from 'vitest/browser'
import {useRenderPart, validateRenderProp, type PartRenderProp} from './renderPart'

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

describe('useRenderPart', () => {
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

  it('skips later handlers when the consumer prevents the event', async () => {
    const targetClick = vi.fn()
    render(
      <Part
        onClick={event => event.preventDefault()}
        render={
          <button type="button" onClick={targetClick}>
            Continue
          </button>
        }
      />,
    )
    await userEvent.click(page.getByRole('button', {name: 'Continue'}))
    expect(targetClick).not.toHaveBeenCalled()
  })

  it('passes merged props, state and ref to consumer-owned render callbacks without adding an identifier', async () => {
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
    await expect.element(button).not.toHaveAttribute('data-component')
    expect(ref.current).toBe(button.element())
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

  it('rejects conflicting targets and fragments during development', () => {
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
})
