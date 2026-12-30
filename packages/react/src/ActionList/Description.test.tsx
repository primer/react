import {page, userEvent} from 'vitest/browser'
import {expect, it, describe, vi} from 'vitest'
import {act, render as HTMLRender} from '@testing-library/react'
import {ActionList} from '.'
import {implementsClassName} from '../utils/testing'
import {asSlot} from '../utils/as-slot'
import classes from './ActionList.module.css'

describe('ActionList.Description', () => {
  implementsClassName(ActionList.Description, classes.Description)
  it('should render the description as inline without truncation by default', async () => {
    HTMLRender(
      <ActionList>
        <ActionList.Item>
          Item 1<ActionList.Description>Item 1 description</ActionList.Description>
        </ActionList.Item>
      </ActionList>,
    )

    const description = page.getByText('Item 1 description', {exact: true})
    expect(description.element().tagName).toBe('SPAN')
    await expect.element(description).toHaveStyle('flex-basis: auto')
    await expect.element(description).not.toHaveStyle('overflow: ellipsis')
    await expect.element(description).not.toHaveStyle('white-space: nowrap')
  })
  it('should render the description as `Truncate` when truncate is true', async () => {
    HTMLRender(
      <ActionList>
        <ActionList.Item>
          Item 1<ActionList.Description truncate>Item 1 description</ActionList.Description>
        </ActionList.Item>
      </ActionList>,
    )

    const description = page.getByText('Item 1 description', {exact: true})
    expect(description.element().tagName).toBe('DIV')
    // For button-semantic items, the native title is suppressed in favor of
    // a keyboard-accessible Tooltip rendered by the parent Item.
    await expect.element(description).toHaveAttribute('title', '')
    await expect.element(description).toHaveStyle('flex-basis: auto')
    await expect.element(description).toHaveStyle('text-overflow: ellipsis')
    await expect.element(description).toHaveStyle('overflow: hidden')
    await expect.element(description).toHaveStyle('white-space: nowrap')
  })
  it('updates the tooltip as the available width changes', async () => {
    const text = 'The design system of GitHub, in React'
    const {container} = HTMLRender(
      <div style={{width: 600}}>
        <ActionList>
          <ActionList.Item>
            Primer<ActionList.Description truncate>{text}</ActionList.Description>
          </ActionList.Item>
        </ActionList>
      </div>,
    )

    const wrapper = container.firstElementChild as HTMLElement
    const button = page.getByRole('button', {name: 'Primer', exact: true})
    const originalButton = button.element()
    const description = page.getByText(text, {exact: true}).element()
    expect(description.scrollWidth).toBeLessThanOrEqual(description.clientWidth)

    act(() => {
      wrapper.style.width = '220px'
    })
    await expect
      .poll(() => {
        const current = page.getByText(text, {exact: true}).element()
        return current.scrollWidth > current.clientWidth
      })
      .toBe(true)
    await expect.poll(() => button.element().getAttribute('aria-describedby')?.split(' ').length).toBe(2)
    expect(button.element()).toBe(originalButton)

    await userEvent.hover(button)
    const tooltip = container.querySelector('[role="tooltip"]') as HTMLElement
    expect(tooltip).toHaveTextContent(text)
    await expect.poll(() => tooltip.matches(':popover-open')).toBe(true)
    await userEvent.unhover(button)
    await expect.poll(() => tooltip.matches(':popover-open')).toBe(false)
    await userEvent.tab()
    await expect.element(button).toHaveFocus()
    await expect.poll(() => tooltip.matches(':popover-open')).toBe(true)

    act(() => {
      wrapper.style.width = '600px'
    })
    await expect.poll(() => button.element().getAttribute('aria-describedby')?.split(' ').length).toBe(1)
    expect(button.element()).toBe(originalButton)
    expect(originalButton).toHaveFocus()
    await expect.poll(() => tooltip.matches(':popover-open')).toBe(false)
  })
  it('updates a truncated tooltip when rich description content changes', async () => {
    const renderList = (text: string) => (
      <div style={{width: 220}}>
        <ActionList>
          <ActionList.Item>
            Primer
            <ActionList.Description truncate>
              <span>{text}</span>
            </ActionList.Description>
          </ActionList.Item>
        </ActionList>
      </div>
    )
    const text = 'The design system of GitHub, in React'
    const {container, rerender} = HTMLRender(renderList(text))
    const button = page.getByRole('button', {name: 'Primer', exact: true})
    await expect.poll(() => button.element().getAttribute('aria-describedby')?.split(' ').length).toBe(2)
    await userEvent.hover(button)
    const tooltip = container.querySelector('[role="tooltip"]') as HTMLElement
    await expect.poll(() => tooltip.matches(':popover-open')).toBe(true)
    expect(tooltip).toHaveTextContent(text)

    rerender(renderList('Short'))
    await expect.poll(() => button.element().getAttribute('aria-describedby')?.split(' ').length).toBe(1)
    await expect.poll(() => tooltip.matches(':popover-open')).toBe(false)
  })
  it('updates the tooltip for a wrapped description slot', async () => {
    const WrappedDescription = asSlot(() => {
      // eslint-disable-next-line primer-react/direct-slot-children
      return <ActionList.Description truncate>The design system of GitHub, in React</ActionList.Description>
    }, ActionList.Description)
    HTMLRender(
      <div style={{width: 220}}>
        <ActionList>
          <ActionList.Item>
            Primer
            <WrappedDescription />
          </ActionList.Item>
        </ActionList>
      </div>,
    )

    const button = page.getByRole('button', {name: 'Primer', exact: true})
    await expect.poll(() => button.element().getAttribute('aria-describedby')?.split(' ').length).toBe(2)
    await userEvent.hover(button)
    const tooltip = document.querySelector('[role="tooltip"]') as HTMLElement
    await expect.poll(() => tooltip.matches(':popover-open')).toBe(true)
    expect(tooltip).toHaveTextContent('The design system of GitHub, in React')
  })
  it('clears the tooltip when truncation is disabled', async () => {
    const renderList = (truncate: boolean, variant: 'inline' | 'block') => (
      <div style={{width: 220}}>
        <ActionList>
          <ActionList.Item>
            Primer
            <ActionList.Description truncate={truncate} variant={variant}>
              The design system of GitHub, in React
            </ActionList.Description>
          </ActionList.Item>
        </ActionList>
      </div>
    )
    const {rerender} = HTMLRender(renderList(true, 'inline'))
    const button = page.getByRole('button', {name: 'Primer', exact: true})
    await expect.poll(() => button.element().getAttribute('aria-describedby')?.split(' ').length).toBe(2)

    rerender(renderList(false, 'inline'))
    await expect.poll(() => button.element().getAttribute('aria-describedby')?.split(' ').length).toBe(1)
    rerender(renderList(true, 'inline'))
    await expect.poll(() => button.element().getAttribute('aria-describedby')?.split(' ').length).toBe(2)
    rerender(renderList(true, 'block'))
    await expect.poll(() => button.element().getAttribute('aria-describedby')?.split(' ').length).toBe(1)
  })
  it('attaches the item ref only once when its description is not truncated', () => {
    const ref = vi.fn()
    const {unmount} = HTMLRender(
      <ActionList>
        <ActionList.Item ref={ref}>
          Primer<ActionList.Description>Description</ActionList.Description>
        </ActionList.Item>
      </ActionList>,
    )
    expect(ref.mock.calls.map(([node]) => node)).toEqual([page.getByRole('button', {name: 'Primer'}).element()])
    unmount()
    expect(ref.mock.calls.map(([node]) => node)).toEqual([expect.any(HTMLButtonElement), null])
  })
  it('preserves the focused item when a description is added or removed', async () => {
    const renderList = (showDescription: boolean) => (
      <ActionList>
        <ActionList.Item>
          Primer{showDescription && <ActionList.Description>Description</ActionList.Description>}
        </ActionList.Item>
      </ActionList>
    )
    const {rerender} = HTMLRender(renderList(false))
    const button = page.getByRole('button', {name: 'Primer', exact: true})
    await userEvent.tab()
    const originalButton = button.element()
    expect(originalButton).toHaveFocus()

    rerender(renderList(true))
    expect(button.element()).toBe(originalButton)
    expect(originalButton).toHaveFocus()
    rerender(renderList(false))
    expect(button.element()).toBe(originalButton)
    expect(originalButton).toHaveFocus()
  })
  it('should render the description in a new line when variant is block', () => {
    HTMLRender(
      <ActionList>
        <ActionList.Item>
          Item 1<ActionList.Description variant="block">Item 1 description</ActionList.Description>
        </ActionList.Item>
      </ActionList>,
    )

    const description = page.getByText('Item 1 description', {exact: true})
    expect(description.element().tagName).toBe('SPAN')
    expect(description.element().parentElement?.parentElement).toHaveAttribute(
      'data-component',
      'ActionList.Item--DividerContainer',
    )
  })
  it('should support a custom `className`', () => {
    const Element = () => {
      return (
        <ActionList>
          <ActionList.Item>
            Item 1<ActionList.Description className="test-class-name">Item 1 description</ActionList.Description>
          </ActionList.Item>
        </ActionList>
      )
    }
    expect(
      HTMLRender(<Element />).container.querySelector('span[data-component="ActionList.Description"]'),
    ).toHaveClass('test-class-name')
  })
})
