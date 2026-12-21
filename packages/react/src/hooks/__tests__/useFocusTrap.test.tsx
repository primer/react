import {act, render} from '@testing-library/react'
import {useRef} from 'react'
import {expect, it, vi} from 'vitest'
import {page, userEvent} from 'vitest/browser'
import {useFocusTrap} from '../useFocusTrap'
import {useOnOutsideClick} from '../useOnOutsideClick'

it('only shields the parent from clicks inside an active trap', async () => {
  const onClickOutside = vi.fn()
  function Example({disabled}: {disabled: boolean}) {
    const parent = useRef<HTMLDivElement>(null)
    const child = useRef<HTMLDivElement>(null)
    useOnOutsideClick({containerRef: parent, onClickOutside})
    useFocusTrap({containerRef: child, disabled})
    return (
      <>
        <div ref={parent} />
        <div ref={child}>
          <button type="button">Child</button>
        </div>
      </>
    )
  }

  const {rerender} = render(<Example disabled />)
  const button = page.getByRole('button', {name: 'Child'})
  await userEvent.click(button)
  expect(onClickOutside).toHaveBeenCalledTimes(1)

  rerender(<Example disabled={false} />)
  await userEvent.click(button)
  expect(onClickOutside).toHaveBeenCalledTimes(1)

  rerender(<Example disabled />)
  await userEvent.click(button)
  expect(onClickOutside).toHaveBeenCalledTimes(2)
})

it('uses the latest return target without moving focus when the target changes', () => {
  function Example({disabled = false, alternate = false}) {
    const containerRef = useRef<HTMLDivElement>(null)
    const original = useRef<HTMLButtonElement>(null)
    const updated = useRef<HTMLButtonElement>(null)
    useFocusTrap({containerRef, disabled, returnFocusRef: alternate ? updated : original})
    return (
      <>
        <button type="button" ref={original}>
          Original
        </button>
        <button type="button" ref={updated}>
          Updated
        </button>
        <div ref={containerRef}>
          <button type="button">Inside</button>
        </div>
      </>
    )
  }

  const {rerender} = render(<Example />)
  const inside = page.getByRole('button', {name: 'Inside'})
  expect(inside.element()).toHaveFocus()
  rerender(<Example alternate />)
  expect(inside.element()).toHaveFocus()
  rerender(<Example alternate disabled />)
  expect(page.getByRole('button', {name: 'Updated'}).element()).toHaveFocus()
})

it('restores the original opener when restoration is enabled during an activation', () => {
  function Example({disabled = false, restore = false}) {
    const containerRef = useRef<HTMLDivElement>(null)
    useFocusTrap({containerRef, disabled, restoreFocusOnCleanUp: restore}, [restore])
    return (
      <>
        <button type="button">Opener</button>
        <div ref={containerRef}>
          <button type="button">Inside</button>
        </div>
      </>
    )
  }

  const {rerender} = render(<Example disabled />)
  const opener = page.getByRole('button', {name: 'Opener'}).element()
  act(() => opener.focus())
  rerender(<Example />)
  const inside = page.getByRole('button', {name: 'Inside'})
  expect(inside.element()).toHaveFocus()
  rerender(<Example restore />)
  expect(inside.element()).toHaveFocus()
  rerender(<Example restore disabled />)
  expect(opener).toHaveFocus()
})

it('only skips restoration for the activation that ended with an allowed outside click', async () => {
  function Example({disabled}: {disabled: boolean}) {
    const containerRef = useRef<HTMLDivElement>(null)
    const returnFocusRef = useRef<HTMLButtonElement>(null)
    useFocusTrap({containerRef, returnFocusRef, disabled, allowOutsideClick: true})
    return (
      <>
        <button type="button" ref={returnFocusRef}>
          Return
        </button>
        <div ref={containerRef}>
          <button type="button">Inside</button>
        </div>
        <button type="button">Outside</button>
      </>
    )
  }

  const {rerender} = render(<Example disabled={false} />)
  const inside = page.getByRole('button', {name: 'Inside'})
  const outside = page.getByRole('button', {name: 'Outside'})
  await expect.element(inside).toHaveFocus()
  await userEvent.click(outside)
  rerender(<Example disabled />)
  expect(outside.element()).toHaveFocus()

  rerender(<Example disabled={false} />)
  expect(inside.element()).toHaveFocus()
  rerender(<Example disabled />)
  expect(page.getByRole('button', {name: 'Return'}).element()).toHaveFocus()
})
