import {render} from '@testing-library/react'
import {page} from 'vitest/browser'
import ButtonGroup from './ButtonGroup'
import {createRef} from 'react'
import {describe, expect, it, vi} from 'vitest'
import {implementsClassName} from '../utils/testing'
import classes from './ButtonGroup.module.css'
import {Button, LinkButton} from '../Button'
import type {CSSProperties} from 'react'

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

  it.each(['ltr', 'rtl'] as const)('rounds only the outside corners in %s', direction => {
    render(
      <div dir={direction} style={{'--borderRadius-medium': '6px'} as CSSProperties}>
        <ButtonGroup>
          <Button>First</Button>
          <LinkButton href="#">Middle</LinkButton>
          <Button loading>Last</Button>
        </ButtonGroup>
      </div>,
    )

    const corners = (element: Element) => {
      const style = getComputedStyle(element)
      return [
        style.borderTopLeftRadius,
        style.borderTopRightRadius,
        style.borderBottomRightRadius,
        style.borderBottomLeftRadius,
      ]
    }

    expect(corners(page.getByRole('button', {name: 'First'}).element())).toEqual(
      direction === 'ltr' ? ['6px', '0px', '0px', '6px'] : ['0px', '6px', '6px', '0px'],
    )
    expect(corners(page.getByRole('link', {name: 'Middle'}).element())).toEqual(['0px', '0px', '0px', '0px'])
    expect(corners(page.getByRole('button', {name: 'Last'}).element())).toEqual(
      direction === 'ltr' ? ['0px', '6px', '6px', '0px'] : ['6px', '0px', '0px', '6px'],
    )
  })

  it.each(['ltr', 'rtl'] as const)('rounds every corner of a single button in %s', direction => {
    render(
      <div dir={direction} style={{'--borderRadius-medium': '6px'} as CSSProperties}>
        <ButtonGroup>
          <Button>Only</Button>
        </ButtonGroup>
      </div>,
    )

    const style = getComputedStyle(page.getByRole('button', {name: 'Only'}).element())
    expect([
      style.borderTopLeftRadius,
      style.borderTopRightRadius,
      style.borderBottomRightRadius,
      style.borderBottomLeftRadius,
    ]).toEqual(['6px', '6px', '6px', '6px'])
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
