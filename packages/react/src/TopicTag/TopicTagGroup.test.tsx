import {page} from 'vitest/browser'
import {render} from '@testing-library/react'
import {describe, test, expect} from 'vitest'
import {createRef} from 'react'
import {TopicTagGroup} from './TopicTagGroup'
import {implementsClassName} from '../utils/testing'
import classes from './TopicTagGroup.module.css'

describe('TopicTagGroup', () => {
  implementsClassName(TopicTagGroup, classes.TopicTagGroup)

  test('additional props are applied to outermost element', async () => {
    const {container} = render(
      <TopicTagGroup data-testid="test" id="test-id">
        test
      </TopicTagGroup>,
    )
    const topicTagGroup = page.getByTestId('test')
    expect(topicTagGroup.element()).toBe(container.firstElementChild)
    await expect.element(topicTagGroup).toHaveAttribute('data-testid', 'test')
    await expect.element(topicTagGroup).toHaveAttribute('id', 'test-id')
    await expect.element(topicTagGroup).toHaveAttribute('data-component', 'TopicTag.Group')
  })

  test('forwards the ref to the root element', () => {
    const ref = createRef<HTMLDivElement>()
    const {container} = render(<TopicTagGroup ref={ref}>test</TopicTagGroup>)
    expect(ref.current).toBe(container.querySelector('[data-component="TopicTag.Group"]'))
  })

  test('preserves a consumer-provided data-component value', async () => {
    render(<TopicTagGroup data-component="custom">test</TopicTagGroup>)
    await expect.element(page.getByText('test', {exact: true})).toHaveAttribute('data-component', 'custom')
  })
})
