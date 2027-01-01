import {render} from '@testing-library/react'
import {page} from 'vitest/browser'
import ButtonGroup from './ButtonGroup'
import type React from 'react'
import {createRef} from 'react'
import {describe, expect, it, vi} from 'vitest'
import {implementsClassName} from '../utils/testing'
import classes from './ButtonGroup.module.css'

describe('ButtonGroup', () => {
  implementsClassName(ButtonGroup, classes.ButtonGroup)

  it('renders a <div>', () => {
    render(<ButtonGroup data-testid="button-group" />)
    expect(page.getByTestId('button-group').element().tagName).toBe('DIV')
  })

  it('renders data-component attribute', async () => {
    const {container} = render(<ButtonGroup />)
    await expect.element(container.querySelector<HTMLElement>('[data-component="ButtonGroup"]')).toBeInTheDocument()
  })

  it('should respect role prop', async () => {
    render(<ButtonGroup role="toolbar" />)
    await expect.element(page.getByRole('toolbar')).toBeInTheDocument()
  })
})

describe('ButtonGroup with conditional children', () => {
  const getButton = (name: string) => page.getByRole('button', {name}).element()

  it.each([false, null, undefined, ''])('keeps the corners when the last child is %j', lastChild => {
    render(
      <ButtonGroup style={{'--borderRadius-medium': '6px'} as React.CSSProperties}>
        <button type="button">Edit</button>
        <button type="button">Move</button>
        {lastChild}
      </ButtonGroup>,
    )
    expect(getComputedStyle(getButton('Edit')).borderRadius).toBe('6px 0px 0px 6px')
    expect(getComputedStyle(getButton('Move')).borderRadius).toBe('0px 6px 6px 0px')
  })

  it('overlaps the borders of neighbors by 1px when a child between them is left out', () => {
    render(
      <ButtonGroup>
        <button type="button">Edit</button>
        {false}
        <button type="button">Move</button>
      </ButtonGroup>,
    )
    const overlap = getButton('Edit').getBoundingClientRect().right - getButton('Move').getBoundingClientRect().left
    expect(overlap).toBeCloseTo(1)
  })

  it('keeps the other buttons mounted when a child is added', () => {
    const renderGroup = (canCopy: boolean) => (
      <ButtonGroup>
        <button type="button">Edit</button>
        {canCopy && <button type="button">Copy</button>}
        <button type="button">Move</button>
      </ButtonGroup>
    )
    const {rerender} = render(renderGroup(false))
    const moveButton = getButton('Move')
    rerender(renderGroup(true))
    expect(getButton('Copy')).toBeInTheDocument()
    expect(getButton('Move')).toBe(moveButton)
  })
})

describe('ButtonGroup forwarded ref', () => {
  it('forwards a ref object to the element', () => {
    const ref = createRef<HTMLDivElement>()
    render(
      <ButtonGroup ref={ref}>
        <button type="button">A</button>
      </ButtonGroup>,
    )
    expect(ref.current).toBeInstanceOf(HTMLDivElement)
  })

  it('calls a callback ref with the element', () => {
    const refCallback = vi.fn()
    render(
      <ButtonGroup ref={refCallback}>
        <button type="button">A</button>
      </ButtonGroup>,
    )
    expect(refCallback.mock.calls.some(([el]) => el instanceof HTMLDivElement)).toBe(true)
  })
})
