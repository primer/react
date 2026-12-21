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

it('ends restoration when the trap disappears, before the user starts editing elsewhere', async () => {
  function Example({disabled = false, visible = false}) {
    const containerRef = useRef<HTMLDivElement>(null)
    useFocusTrap({containerRef, disabled, restoreFocusOnCleanUp: true}, [visible])
    return (
      <>
        <input aria-label="Opener" />
        {visible && (
          <div ref={containerRef}>
            <input aria-label="Inside" />
          </div>
        )}
        <input aria-label="Editor" />
      </>
    )
  }

  const {rerender} = render(<Example disabled />)
  const opener = page.getByRole('textbox', {name: 'Opener'})
  const editor = page.getByRole('textbox', {name: 'Editor'})
  await userEvent.click(opener)
  rerender(<Example visible />)
  expect(page.getByRole('textbox', {name: 'Inside'}).element()).toHaveFocus()
  rerender(<Example />)
  expect(opener.element()).toHaveFocus()

  await userEvent.click(editor)
  await userEvent.keyboard('a')
  rerender(<Example disabled />)
  await userEvent.keyboard('b')
  expect(editor.element()).toHaveValue('ab')
  expect(opener.element()).toHaveValue('')
})

it.each(['stable', 'dependency', 'initial ref'])('keeps a trap released until re-enabled (%s)', async change => {
  const onInsideFocus = vi.fn()
  function Example({disabled, updated = false}: {disabled: boolean; updated?: boolean}) {
    const containerRef = useRef<HTMLDivElement>(null)
    const initial = useRef<HTMLButtonElement>(null)
    const returnFocusRef = useRef<HTMLButtonElement>(null)
    const initialFocusRef = updated && change === 'initial ref' ? initial : undefined
    useFocusTrap({containerRef, initialFocusRef, returnFocusRef, disabled, allowOutsideClick: true}, [
      updated && change === 'dependency',
    ])
    return (
      <>
        <button type="button" ref={returnFocusRef}>
          Return
        </button>
        <div ref={containerRef}>
          <button type="button" ref={initial} onFocus={onInsideFocus}>
            Inside
          </button>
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
  expect(outside.element()).toHaveFocus()
  onInsideFocus.mockClear()
  rerender(<Example disabled={false} updated />)
  expect(onInsideFocus).not.toHaveBeenCalled()
  rerender(<Example disabled updated />)
  expect(outside.element()).toHaveFocus()

  rerender(<Example disabled={false} />)
  expect(inside.element()).toHaveFocus()
  rerender(<Example disabled />)
  expect(page.getByRole('button', {name: 'Return'}).element()).toHaveFocus()
})
