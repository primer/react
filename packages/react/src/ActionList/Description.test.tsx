import {page} from 'vitest/browser'
import {expect, it, describe} from 'vitest'
import {render as HTMLRender} from '@testing-library/react'
import {ActionList} from '.'
import {implementsClassName} from '../utils/testing'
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
    await expect.element(description).not.toHaveStyle('overflow: hidden')
    await expect.element(description).not.toHaveStyle('text-overflow: ellipsis')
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
    const label = description.element().parentElement?.querySelector(`.${classes.ItemLabel}`)
    expect(label).toHaveStyle('flex-shrink: 0')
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
  it('should keep a long inline label within the available width', () => {
    const {container} = HTMLRender(
      <ActionList style={{width: 200}}>
        <ActionList.Item>
          Description with truncation and complex children
          <ActionList.Description truncate>Additional description</ActionList.Description>
        </ActionList.Item>
      </ActionList>,
    )

    const wrapper = container.querySelector(`.${classes.ItemDescriptionWrap}`)!
    const label = container.querySelector(`.${classes.ItemLabel}`)!
    expect(label.getBoundingClientRect().width).toBeLessThanOrEqual(wrapper.getBoundingClientRect().width)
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
