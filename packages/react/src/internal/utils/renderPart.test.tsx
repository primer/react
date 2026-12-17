import React from 'react'
import {render} from '@testing-library/react'
import {describe, expect, it} from 'vitest'
import {page, userEvent} from 'vitest/browser'
import {clsx} from 'clsx'
import {RenderPart} from '../components/RenderPart'
import {mergeProps} from '../../utils/mergeProps'
import {getElementRef, getRenderedChildren, validateRenderProp, type PartRenderProp} from './renderPart'

type RenderProps = React.ButtonHTMLAttributes<HTMLButtonElement> & React.RefAttributes<HTMLButtonElement>
type State = {active: boolean}

interface PartProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  as?: React.ElementType
  render?: PartRenderProp<RenderProps, State>
  forcedValue?: string
  onPartClick?: React.MouseEventHandler<HTMLButtonElement>
}

const Part = React.forwardRef<HTMLButtonElement, PartProps>(function Part(
  {as = 'button', render, className, onClick, onPartClick, forcedValue, ...props},
  ref,
) {
  return (
    <RenderPart
      aria-labelledby="default-name"
      style={{color: 'red', margin: 3}}
      {...props}
      partOptions={{
        name: 'TestPart',
        as,
        render,
        state: {active: true},
      }}
      ref={ref}
      className={clsx('primer', className)}
      {...mergeProps({onClick: onPartClick}, {onClick})}
      {...(forcedValue !== undefined && {'data-value': forcedValue})}
    />
  )
})

const CustomButton = React.forwardRef<HTMLButtonElement, React.ButtonHTMLAttributes<HTMLButtonElement>>(
  function CustomButton(props, ref) {
    return <button data-component="CustomButton" {...props} ref={ref} type="button" />
  },
)

describe('RenderPart', () => {
  it('renders render over as', async () => {
    render(<Part as="a" render={<button type="button">Target</button>} />)
    await expect.element(page.getByRole('button', {name: 'Target'})).toBeVisible()
    expect(document.querySelector('a')).toBeNull()
  })

  it('renders a div when no element is given', () => {
    const {container} = render(<RenderPart partOptions={{name: 'TestPart'}} />)
    expect(container.firstElementChild?.tagName).toBe('DIV')
  })

  it('drops the default name the render element replaces', async () => {
    render(
      <Part
        render={
          <button aria-label="Target" type="button">
            Continue
          </button>
        }
      />,
    )
    const button = page.getByRole('button', {name: 'Target'})
    await expect.element(button).not.toHaveAttribute('aria-labelledby')
  })

  it('keeps the part label as a fallback for a render element’s unresolved label reference', async () => {
    render(<Part aria-label="Fallback" render={<button type="button" aria-labelledby="missing-label" />} />)
    await expect.element(page.getByRole('button', {name: 'Fallback'})).toBeInTheDocument()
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

  it('merges consumer props with render element props, handlers and refs', async () => {
    const calls: string[] = []
    const partRef = React.createRef<HTMLButtonElement>()
    const targetRef = React.createRef<HTMLButtonElement>()
    render(
      <Part
        ref={partRef}
        className="consumer"
        style={{color: 'green', margin: 3}}
        onPartClick={() => calls.push('primer')}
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
      <Part ref={ref} data-value="consumer" forcedValue="forced">
        Continue
      </Part>,
    )
    const button = page.getByRole('button', {name: 'Continue'})
    await expect.element(button).toHaveAttribute('data-value', 'forced')
    await expect.element(button).toHaveAttribute('data-component', 'TestPart')
    expect(ref.current).toBe(button.element())
  })

  it('forwards native props and applies render element props last', async () => {
    render(
      <Part
        name="action"
        forcedValue="part"
        render={
          <button type="button" data-value="target">
            Continue
          </button>
        }
      />,
    )
    const button = page.getByRole('button', {name: 'Continue'})
    await expect.element(button).toHaveAttribute('name', 'action')
    await expect.element(button).toHaveAttribute('data-value', 'target')
    await expect.element(button).toHaveAttribute('data-component', 'TestPart')
  })

  it('rejects fragments', () => {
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

describe('RenderPart part options', () => {
  it('wraps the children the render element selects, including an explicit undefined', () => {
    const wrap = (children: React.ReactNode) => <b>{children ?? 'empty'}</b>
    const {container, rerender} = render(
      <RenderPart partOptions={{name: 'TestPart', render: <span>target</span>, renderChildren: wrap}}>part</RenderPart>,
    )
    expect(container.querySelector('span[data-component="TestPart"] > b')).toHaveTextContent('target')
    rerender(
      <RenderPart partOptions={{name: 'TestPart', render: <span>{undefined}</span>, renderChildren: wrap}}>
        part
      </RenderPart>,
    )
    expect(container.querySelector('span[data-component="TestPart"] > b')).toHaveTextContent('empty')
    rerender(
      <RenderPart partOptions={{name: 'TestPart', render: props => <i {...props} />, renderChildren: wrap}}>
        part
      </RenderPart>,
    )
    expect(container.querySelector('i[data-component="TestPart"] > b')).toHaveTextContent('part')
  })

  it('keeps the fixed ID over consumer and render element IDs', () => {
    const {container} = render(
      <RenderPart
        id="consumer"
        partOptions={{name: 'TestPart', render: <span id="target" />, fixedProps: {id: 'label-target'}}}
      />,
    )
    expect(container.firstElementChild?.id).toBe('label-target')
  })

  it('joins descriptions only when enabled', () => {
    const {container, rerender} = render(
      <RenderPart
        aria-describedby="part"
        partOptions={{name: 'TestPart', render: <span aria-describedby="target" />}}
      />,
    )
    expect(container.firstElementChild?.getAttribute('aria-describedby')).toBe('target')
    rerender(
      <RenderPart
        aria-describedby="part"
        partOptions={{name: 'TestPart', render: <span aria-describedby="target" />, joinDescriptions: true}}
      />,
    )
    expect(container.firstElementChild?.getAttribute('aria-describedby')).toBe('part target')
  })
})

describe('getRenderedChildren', () => {
  it('uses the render element children when it supplies them, including an explicit undefined', () => {
    expect(getRenderedChildren('part', <div>target</div>)).toBe('target')
    expect(getRenderedChildren('part', <div>{undefined}</div>)).toBeUndefined()
  })

  it('keeps the part children for childless render elements and render functions', () => {
    expect(getRenderedChildren('part', <div />)).toBe('part')
    expect(getRenderedChildren('part', (props: object) => <div {...props} />)).toBe('part')
    expect(getRenderedChildren('part', undefined)).toBe('part')
  })
})
