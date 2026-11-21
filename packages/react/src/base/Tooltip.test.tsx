import {act, fireEvent, render} from '@testing-library/react'
import {expect, it, vi} from 'vitest'
import {page, userEvent} from 'vitest/browser'
import {Popover, Root, Trigger} from './Popover'
import {Popover as TooltipPopover, Root as TooltipRoot, Trigger as TooltipTrigger} from './Tooltip'

it('describes the trigger, opens on focus, and dismisses on Escape without moving focus', async () => {
  render(
    <>
      <span id="existing-description" hidden>
        Share a direct link.
      </span>
      <button type="button">Before copy</button>
      <TooltipRoot>
        <TooltipTrigger
          render={
            <button type="button" aria-describedby="existing-description">
              Copy link
            </button>
          }
        />
        <TooltipPopover>Copies the link to your clipboard</TooltipPopover>
      </TooltipRoot>
    </>,
  )

  const trigger = page.getByRole('button', {name: 'Copy link'})
  await expect.element(trigger).toHaveAccessibleDescription('Share a direct link. Copies the link to your clipboard')
  const previous = page.getByRole('button', {name: 'Before copy'}).element() as HTMLButtonElement
  act(() => {
    previous.focus()
  })
  await userEvent.tab()
  await expect.element(page.getByRole('tooltip')).toBeVisible()
  await userEvent.keyboard('{Escape}')
  await expect.element(page.getByText('Copies the link to your clipboard')).not.toBeVisible()
  await expect.element(trigger).toHaveFocus()
})

it('keeps the tooltip open while hovered without dismissing its parent popover', async () => {
  render(
    <Root>
      <Trigger>Open options</Trigger>
      <Popover data-testid="options">
        <TooltipRoot>
          <TooltipTrigger>Copy link</TooltipTrigger>
          <TooltipPopover placement="end">Copies the link to your clipboard</TooltipPopover>
        </TooltipRoot>
      </Popover>
    </Root>,
  )

  const optionsTrigger = page.getByRole('button', {name: 'Open options'})
  await optionsTrigger.click()
  await page.getByRole('button', {name: 'Copy link'}).hover()
  const tooltip = page.getByRole('tooltip')
  await expect.element(tooltip).toBeVisible()
  await tooltip.hover()
  await expect.element(tooltip).toBeVisible()
  await expect.element(page.getByTestId('options')).toBeVisible()
  await optionsTrigger.hover()
  await expect.element(page.getByText('Copies the link to your clipboard')).not.toBeVisible()
  await expect.element(page.getByTestId('options')).toBeVisible()
})

it('updates the trigger description when Tooltip.Popover is added or removed', async () => {
  function Example({show}: {show: boolean}) {
    return (
      <TooltipRoot id="copy-help">
        <TooltipTrigger>Copy</TooltipTrigger>
        {show && <TooltipPopover>Copies the link</TooltipPopover>}
      </TooltipRoot>
    )
  }

  const {rerender} = render(<Example show={false} />)
  const trigger = page.getByRole('button', {name: 'Copy'})
  await expect.element(trigger).not.toHaveAttribute('aria-describedby')
  rerender(<Example show />)
  await expect.element(trigger).toHaveAttribute('aria-describedby', 'copy-help')
  rerender(<Example show={false} />)
  await expect.element(trigger).not.toHaveAttribute('aria-describedby')
})

it('keeps the tooltip open in the pointer corridor and closes it when the pointer veers away', async () => {
  render(
    <TooltipRoot delayMs={0}>
      <TooltipTrigger>Copy link</TooltipTrigger>
      <TooltipPopover placement="below" alignment="start" gap={40}>
        Copy the link
      </TooltipPopover>
    </TooltipRoot>,
  )

  const trigger = page.getByRole('button', {name: 'Copy link', exact: true})
  await trigger.hover()
  const tooltip = page.getByRole('tooltip').element()
  const anchor = trigger.element().getBoundingClientRect()
  const x = anchor.left + anchor.width / 2
  const y = anchor.bottom + 1
  const pointer = {pointerId: 1, pointerType: 'mouse'}

  vi.useFakeTimers({toFake: ['setTimeout', 'clearTimeout']})
  try {
    fireEvent.pointerOut(trigger.element(), {...pointer, clientX: x, clientY: y, relatedTarget: document.body})
    fireEvent.pointerMove(document.body, {...pointer, clientX: x, clientY: y + 10})
    act(() => {
      vi.advanceTimersByTime(500)
    })
    expect(tooltip).toBeVisible()

    fireEvent.pointerMove(document.body, {...pointer, clientX: x + 200, clientY: y + 10})
    expect(tooltip).not.toBeVisible()
  } finally {
    vi.useRealTimers()
  }
})

it('ignores programmatic focus and dismisses an open tooltip when its toggle button is activated', async () => {
  render(
    <>
      <button type="button">Before toggle</button>
      <TooltipRoot delayMs={1000}>
        <TooltipTrigger aria-pressed={false}>Pin</TooltipTrigger>
        <TooltipPopover>Pin this item</TooltipPopover>
      </TooltipRoot>
    </>,
  )

  const trigger = page.getByRole('button', {name: 'Pin', exact: true}).element() as HTMLButtonElement
  const tooltip = page.getByText('Pin this item').element()
  act(() => {
    trigger.focus()
  })
  expect(trigger).toHaveFocus()
  expect(tooltip).not.toBeVisible()

  await page.getByRole('button', {name: 'Pin', exact: true}).hover()
  expect(tooltip).not.toBeVisible()
  await userEvent.tab({shift: true})
  await userEvent.tab()
  expect(tooltip).toBeVisible()
  await userEvent.keyboard('{Enter}')
  expect(tooltip).not.toBeVisible()
  expect(trigger).toHaveFocus()
})

it('waits for the configured delay, then opens the next tooltip immediately', async () => {
  render(
    <>
      <TooltipRoot delayMs={1000}>
        <TooltipTrigger>Copy</TooltipTrigger>
        <TooltipPopover>Copy the link</TooltipPopover>
      </TooltipRoot>
      <TooltipRoot delayMs={1000}>
        <TooltipTrigger>Share</TooltipTrigger>
        <TooltipPopover>Share the link</TooltipPopover>
      </TooltipRoot>
    </>,
  )

  const first = page.getByText('Copy the link').element()
  const second = page.getByText('Share the link').element()
  vi.useFakeTimers({toFake: ['setTimeout', 'clearTimeout', 'Date']})
  try {
    await page.getByRole('button', {name: 'Copy', exact: true}).hover()
    act(() => {
      vi.advanceTimersByTime(999)
    })
    expect(first).not.toBeVisible()
    act(() => {
      vi.advanceTimersByTime(1)
    })
    expect(first).toBeVisible()
    await page.getByRole('button', {name: 'Share', exact: true}).hover()
    expect(first).not.toBeVisible()
    expect(second).toBeVisible()
  } finally {
    vi.useRealTimers()
  }
})
