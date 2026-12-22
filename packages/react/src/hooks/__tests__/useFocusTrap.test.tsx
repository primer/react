import {act, render} from '@testing-library/react'
import {useRef, useState} from 'react'
import {flushSync} from 'react-dom'
import {expect, it, vi} from 'vitest'
import {page, userEvent} from 'vitest/browser'
import {useFocusTrap} from '../useFocusTrap'
import {useOnOutsideClick} from '../useOnOutsideClick'

it('shields the parent from clicks inside an enabled trap even after releasing focus', async () => {
  const onClickOutside = vi.fn()
  function Example({disabled, revision = 0}: {disabled: boolean; revision?: number}) {
    const parent = useRef<HTMLDivElement>(null)
    const child = useRef<HTMLDivElement>(null)
    useOnOutsideClick({containerRef: parent, onClickOutside})
    useFocusTrap({containerRef: child, disabled, allowOutsideClick: true}, [revision])
    return (
      <>
        <div ref={parent}>
          <button type="button">Parent</button>
        </div>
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

  const parent = page.getByRole('button', {name: 'Parent'})
  await userEvent.click(parent)
  expect(parent.element()).toHaveFocus()
  await userEvent.click(button)
  expect(onClickOutside).toHaveBeenCalledTimes(1)
  rerender(<Example disabled={false} revision={1} />)
  await userEvent.click(button)
  expect(onClickOutside).toHaveBeenCalledTimes(1)

  rerender(<Example disabled />)
  await userEvent.click(button)
  expect(onClickOutside).toHaveBeenCalledTimes(2)
})

it('leaves focus alone when it mounts disabled', () => {
  function Example() {
    const returnFocusRef = useRef<HTMLButtonElement>(null)
    const {containerRef} = useFocusTrap({disabled: true, returnFocusRef})
    return (
      <>
        <button type="button" ref={returnFocusRef}>
          Return target
        </button>
        <div ref={containerRef as React.RefObject<HTMLDivElement>} />
      </>
    )
  }

  render(<button type="button">Current focus</button>)
  const current = page.getByRole('button', {name: 'Current focus'}).element() as HTMLElement
  act(() => current.focus())

  render(<Example />)
  expect(document.activeElement).toBe(current)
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

it.each(['removed', 'replaced'])('traps focus again after a released container is %s', async change => {
  function Example({version}: {version: number}) {
    const containerRef = useRef<HTMLDivElement>(null)
    useFocusTrap({containerRef, allowOutsideClick: true, restoreFocusOnCleanUp: true}, [version])
    return (
      <>
        {version > 0 && (
          <div key={version} ref={containerRef}>
            <input aria-label="Inside" />
          </div>
        )}
        <input aria-label="Outside" />
      </>
    )
  }

  const {rerender} = render(<Example version={1} />)
  const inside = page.getByRole('textbox', {name: 'Inside'})
  const outside = page.getByRole('textbox', {name: 'Outside'})
  expect(inside.element()).toHaveFocus()
  await userEvent.click(outside)
  if (change === 'removed') rerender(<Example version={0} />)
  expect(outside.element()).toHaveFocus()
  rerender(<Example version={2} />)
  expect(inside.element()).toHaveFocus()
  await userEvent.keyboard('{Tab}')
  expect(inside.element()).toHaveFocus()
  rerender(<Example version={0} />)
  expect(outside.element()).toHaveFocus()
})

it('traps focus on reopen when another outside click handler closes synchronously', async () => {
  function Example() {
    const [open, setOpen] = useState(true)
    const containerRef = useRef<HTMLDivElement>(null)
    useFocusTrap({containerRef, disabled: !open, allowOutsideClick: true})
    useOnOutsideClick({containerRef, onClickOutside: () => flushSync(() => setOpen(false))})
    return (
      <>
        <button type="button" onClick={() => setOpen(true)}>
          Open
        </button>
        {open && (
          <div ref={containerRef}>
            <input aria-label="Inside" />
          </div>
        )}
        <button type="button">Outside</button>
      </>
    )
  }

  render(<Example />)
  const inside = page.getByRole('textbox', {name: 'Inside'})
  expect(inside.element()).toHaveFocus()
  await userEvent.click(page.getByRole('button', {name: 'Outside'}))
  expect(inside.query()).not.toBeInTheDocument()
  await userEvent.click(page.getByRole('button', {name: 'Open'}))
  expect(inside.element()).toHaveFocus()
  await userEvent.keyboard('{Tab}')
  expect(inside.element()).toHaveFocus()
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
