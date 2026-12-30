import {page} from 'vitest/browser'
import {expect, it, describe} from 'vitest'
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
      <div style={{width: 180}}>
        <ActionList>
          <ActionList.Item>
            Item 1
            <ActionList.Description truncate>A description too long for the remaining space</ActionList.Description>
          </ActionList.Item>
        </ActionList>
      </div>,
    )

    const description = page
      .getByRole('button', {name: 'Item 1', exact: true})
      .getByText('A description too long for the remaining space', {exact: true})
    expect(description.element().tagName).toBe('DIV')
    // For button-semantic items, the native title is suppressed in favor of
    // a keyboard-accessible Tooltip rendered by the parent Item.
    await expect.element(description).toHaveAttribute('title', '')
    await expect.element(description).toHaveStyle('flex-basis: auto')
    await expect.element(description).toHaveStyle('text-overflow: ellipsis')
    await expect.element(description).toHaveStyle('overflow: hidden')
    await expect.element(description).toHaveStyle('white-space: nowrap')
    const label = page.getByText('Item 1', {exact: true}).element()
    expect(description.element().getBoundingClientRect().right).toBeGreaterThan(label.getBoundingClientRect().right)
    expect(description.element().getBoundingClientRect().top).toBeLessThan(label.getBoundingClientRect().bottom)
    expect(description.element().scrollWidth).toBeGreaterThan(description.element().clientWidth)
  })
  // This text fits on its own line, but not beside the label.
  const hiddenText = 'Some description text here'

  function expectTruncatedBesideLabel() {
    const item = page.getByRole('button', {name: 'Item label', exact: true})
    const label = item.getByText('Item label', {exact: true}).element()
    const description = item.getByText(hiddenText, {exact: true}).element()
    expect(description.getBoundingClientRect().top).toBeLessThan(label.getBoundingClientRect().bottom)
    expect(description.scrollWidth).toBeGreaterThan(description.clientWidth)
  }

  it('truncates beside the label, with a tooltip, when a slot wrapper sets truncate', async () => {
    function DescriptionWrapper({children}: React.PropsWithChildren) {
      // eslint-disable-next-line primer-react/direct-slot-children -- `asSlot` below makes this a direct slot child.
      return <ActionList.Description truncate>{children}</ActionList.Description>
    }
    const TruncatedDescription = asSlot(DescriptionWrapper, ActionList.Description)
    HTMLRender(
      <div style={{width: 200}}>
        <ActionList>
          <ActionList.Item>
            Item label<TruncatedDescription>{hiddenText}</TruncatedDescription>
          </ActionList.Item>
        </ActionList>
      </div>,
    )
    expectTruncatedBesideLabel()
    await expect.element(page.getByRole('tooltip', {includeHidden: true})).toHaveTextContent(hiddenText)
  })

  it('truncates beside the label, with a tooltip and focus kept, when truncate changes to true', async () => {
    function List({truncate}: {truncate: boolean}) {
      return (
        <div style={{width: 200}}>
          <ActionList>
            <ActionList.Item>
              Item label<ActionList.Description truncate={truncate}>{hiddenText}</ActionList.Description>
            </ActionList.Item>
          </ActionList>
        </div>
      )
    }
    const {rerender} = HTMLRender(<List truncate={false} />)
    rerender(<List truncate />)
    expectTruncatedBesideLabel()
    await expect.element(page.getByRole('tooltip', {includeHidden: true})).toHaveTextContent(hiddenText)

    // Removing and restoring the tooltip would remount the item and drop its focus.
    const item = page.getByRole('button', {name: 'Item label', exact: true}).element() as HTMLElement
    act(() => item.focus())
    rerender(<List truncate={false} />)
    rerender(<List truncate />)
    expectTruncatedBesideLabel()
    expect(item).toHaveFocus()
  })

  it.each([
    ['github-actions', 'Bot', false],
    ['release-automation', 'release-automation[bot]', true],
    ['averyveryverylongloginwithoutanybreakpoints', 'Automation account', true],
    ['monalisaoctocatexample', 'Mona Lisa Octocat', true],
  ])('keeps the label and inline description visible for %s', (text, description, wraps) => {
    HTMLRender(
      <div style={{width: 240}}>
        <ActionList>
          <ActionList.Item>
            {text}
            <ActionList.Description>{description}</ActionList.Description>
            <ActionList.TrailingVisual>Trailing</ActionList.TrailingVisual>
          </ActionList.Item>
        </ActionList>
      </div>,
    )

    const label = page.getByText(text, {exact: true}).element()
    const details = page.getByText(description, {exact: true}).element()
    const trailing = page.getByText('Trailing', {exact: true}).element()
    const labelBounds = label.getBoundingClientRect()
    const detailsBounds = details.getBoundingClientRect()

    if (wraps) {
      expect(detailsBounds.top).toBeGreaterThanOrEqual(labelBounds.bottom)
      expect(detailsBounds.left).toBeCloseTo(labelBounds.left)
    } else {
      expect(detailsBounds.top).toBeLessThan(labelBounds.bottom)
      expect(detailsBounds.left).toBeGreaterThan(labelBounds.right)
    }

    expect(Math.max(labelBounds.right, detailsBounds.right)).toBeLessThanOrEqual(trailing.getBoundingClientRect().left)
    expect(label.scrollWidth).toBeLessThanOrEqual(label.clientWidth)
    expect(details.scrollWidth).toBeLessThanOrEqual(details.clientWidth)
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
