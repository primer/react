import {fireEvent, render} from '@testing-library/react'
import {expect, it, vi} from 'vitest'
import {page, userEvent} from 'vitest/browser'
import type React from 'react'
import {UnderlineNav} from './index'

type ItemProps = React.ComponentProps<typeof UnderlineNav.Item>

function renderOverflowNavigation(itemProps: Pick<ItemProps, 'onClick' | 'onSelect'>) {
  render(
    <div style={{width: 160}}>
      <UnderlineNav aria-label="Repository">
        {Array.from({length: 8}, (_, index) => (
          <UnderlineNav.Item key={index} {...(index === 7 ? itemProps : {})}>
            Item number {index}
          </UnderlineNav.Item>
        ))}
      </UnderlineNav>
    </div>,
  )
}

async function clickOverflowedItem() {
  await userEvent.click(page.getByRole('button', {name: /more/i}))
  fireEvent.click(page.getByRole('menu').getByRole('menuitem', {name: 'Item number 7'}).element())
}

it('calls the consumer onClick before onSelect', () => {
  const calls: string[] = []
  render(
    <UnderlineNav aria-label="Repository">
      <UnderlineNav.Item onClick={() => calls.push('consumer')} onSelect={() => calls.push('primer')}>
        Code
      </UnderlineNav.Item>
    </UnderlineNav>,
  )

  fireEvent.click(page.getByRole('link', {name: /\bCode$/}).element())

  expect(calls).toEqual(['consumer', 'primer'])
})

it('calls the consumer onClick before onSelect for overflowed items', async () => {
  const calls: string[] = []
  renderOverflowNavigation({
    onClick: () => calls.push('consumer'),
    onSelect: () => calls.push('primer'),
  })

  await clickOverflowedItem()

  expect(calls).toEqual(['consumer', 'primer'])
})

it('calls the consumer onKeyDown before onSelect for Space activation', () => {
  const calls: string[] = []
  render(
    <UnderlineNav aria-label="Repository">
      <UnderlineNav.Item onKeyDown={() => calls.push('consumer')} onSelect={() => calls.push('primer')}>
        Code
      </UnderlineNav.Item>
    </UnderlineNav>,
  )

  fireEvent.keyDown(page.getByRole('link', {name: /\bCode$/}).element(), {key: ' '})

  expect(calls).toEqual(['consumer', 'primer'])
})

it.each(['preventDefault', 'stopPropagation'] as const)(
  'does not call onSelect for clicks when the consumer calls %s',
  method => {
    const onSelect = vi.fn()
    const onClick = vi.fn((event: React.MouseEvent<HTMLAnchorElement>) => event[method]())
    render(
      <UnderlineNav aria-label="Repository">
        <UnderlineNav.Item onClick={onClick} onSelect={onSelect}>
          Code
        </UnderlineNav.Item>
      </UnderlineNav>,
    )

    fireEvent.click(page.getByRole('link', {name: /\bCode$/}).element())

    expect(onClick).toHaveBeenCalledOnce()
    expect(onSelect).not.toHaveBeenCalled()
  },
)

it.each(['preventDefault', 'stopPropagation'] as const)(
  'does not call onSelect for overflowed items when the consumer calls %s',
  async method => {
    const onSelect = vi.fn()
    const onClick = vi.fn((event: React.MouseEvent<HTMLAnchorElement>) => event[method]())
    renderOverflowNavigation({onClick, onSelect})

    await clickOverflowedItem()

    expect(onClick).toHaveBeenCalledOnce()
    expect(onSelect).not.toHaveBeenCalled()
  },
)

it.each(['preventDefault', 'stopPropagation'] as const)(
  'does not call onSelect for Space activation when the consumer calls %s',
  method => {
    const onSelect = vi.fn()
    const onKeyDown = vi.fn((event: React.KeyboardEvent<HTMLAnchorElement>) => event[method]())
    render(
      <UnderlineNav aria-label="Repository">
        <UnderlineNav.Item onKeyDown={onKeyDown} onSelect={onSelect}>
          Code
        </UnderlineNav.Item>
      </UnderlineNav>,
    )

    fireEvent.keyDown(page.getByRole('link', {name: /\bCode$/}).element(), {key: ' '})

    expect(onKeyDown).toHaveBeenCalledOnce()
    expect(onSelect).not.toHaveBeenCalled()
  },
)
