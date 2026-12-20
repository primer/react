import {render} from '@testing-library/react'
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
