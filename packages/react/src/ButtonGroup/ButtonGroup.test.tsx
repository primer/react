import {render} from '@testing-library/react'
import {page, userEvent} from 'vitest/browser'
import ButtonGroup from './ButtonGroup'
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

  it.each(['ltr', 'rtl'] as const)('navigates horizontally in %s, including wraparound', async direction => {
    render(
      <div dir={direction}>
        <ButtonGroup role="toolbar" aria-label="Period">
          <button type="button">Day</button>
          <button type="button" disabled>
            Disabled
          </button>
          <button type="button">Week</button>
          <button type="button">Month</button>
        </ButtonGroup>
      </div>,
    )

    const first = page.getByRole('button', {name: 'Day'})
    const second = page.getByRole('button', {name: 'Week'})
    const last = page.getByRole('button', {name: 'Month'})
    const forward = direction === 'rtl' ? '{ArrowLeft}' : '{ArrowRight}'
    const backward = direction === 'rtl' ? '{ArrowRight}' : '{ArrowLeft}'

    await userEvent.tab()
    await expect.element(first).toHaveFocus()
    await userEvent.keyboard(forward)
    await expect.element(second).toHaveFocus()
    await userEvent.keyboard(backward)
    await expect.element(first).toHaveFocus()
    await userEvent.keyboard(backward)
    await expect.element(last).toHaveFocus()
    await userEvent.keyboard(forward)
    await expect.element(first).toHaveFocus()
  })

  it('uses the current inherited direction after it changes', async () => {
    const {rerender} = render(
      <div dir="ltr">
        <ButtonGroup role="toolbar" aria-label="Period">
          <button type="button">Day</button>
          <button type="button">Week</button>
          <button type="button">Month</button>
        </ButtonGroup>
      </div>,
    )

    await userEvent.tab()
    rerender(
      <div dir="rtl">
        <ButtonGroup role="toolbar" aria-label="Period">
          <button type="button">Day</button>
          <button type="button">Week</button>
          <button type="button">Month</button>
        </ButtonGroup>
      </div>,
    )
    await userEvent.keyboard('{ArrowLeft}')
    await expect.element(page.getByRole('button', {name: 'Week'})).toHaveFocus()
  })

  it('uses the computed CSS direction', async () => {
    render(
      <div style={{direction: 'rtl'}}>
        <ButtonGroup role="toolbar" aria-label="Period">
          <button type="button">Day</button>
          <button type="button">Week</button>
          <button type="button">Month</button>
        </ButtonGroup>
      </div>,
    )

    await userEvent.tab()
    await userEvent.keyboard('{ArrowLeft}')
    await expect.element(page.getByRole('button', {name: 'Week'})).toHaveFocus()
  })

  it('does not navigate without the toolbar role', async () => {
    render(
      <div dir="rtl">
        <ButtonGroup>
          <button type="button">Day</button>
          <button type="button">Week</button>
        </ButtonGroup>
      </div>,
    )

    await userEvent.tab()
    await userEvent.keyboard('{ArrowLeft}')
    await expect.element(page.getByRole('button', {name: 'Day'})).toHaveFocus()
    await userEvent.tab()
    await expect.element(page.getByRole('button', {name: 'Week'})).toHaveFocus()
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
