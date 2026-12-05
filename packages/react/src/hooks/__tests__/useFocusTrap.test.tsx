import {act, render} from '@testing-library/react'
import {expect, it} from 'vitest'
import {page, userEvent} from 'vitest/browser'
import {useEffect, useRef} from 'react'
import {useFocusTrap} from '../useFocusTrap'

it('preserves focus when the initial focus target unmounts', async () => {
  function Example({showInitial}: {showInitial: boolean}) {
    const containerRef = useRef<HTMLDivElement>(null)
    const initialFocusRef = useRef<HTMLButtonElement>(null)
    const returnFocusRef = useRef<HTMLButtonElement>(null)
    useFocusTrap({
      containerRef,
      initialFocusRef,
      returnFocusRef,
    })
    return (
      <>
        <button type="button" ref={returnFocusRef}>
          Return
        </button>
        <div ref={containerRef}>
          {showInitial ? (
            <button type="button" ref={initialFocusRef}>
              Initial
            </button>
          ) : null}
          <input aria-label="First" />
          <input aria-label="Second" />
        </div>
      </>
    )
  }

  const {rerender} = render(<Example showInitial />)
  await expect.element(page.getByRole('button', {name: 'Initial'})).toHaveFocus()
  await userEvent.click(page.getByRole('textbox', {name: 'Second'}))
  rerender(<Example showInitial={false} />)
  expect(page.getByRole('textbox', {name: 'Second'}).element()).toHaveFocus()
})

it('allows outside clicks without mutating settings or restoring focus during cleanup', async () => {
  function Trap({returnFocusRef}: {returnFocusRef: React.RefObject<HTMLButtonElement | null>}) {
    const containerRef = useRef<HTMLDivElement>(null)
    const settings = {
      containerRef,
      returnFocusRef,
      allowOutsideClick: true,
      restoreFocusOnCleanUp: true,
    }
    useEffect(() => {
      Object.freeze(settings)
    })
    useFocusTrap(settings)
    return (
      <div ref={containerRef}>
        <button type="button">Inside</button>
      </div>
    )
  }
  function Example({open}: {open: boolean}) {
    const returnFocusRef = useRef<HTMLButtonElement>(null)
    return (
      <>
        <button type="button" ref={returnFocusRef}>
          Return
        </button>
        {open ? <Trap returnFocusRef={returnFocusRef} /> : null}
        <button type="button">Outside</button>
      </>
    )
  }

  const {rerender, unmount} = render(<Example open />)
  await expect.element(page.getByRole('button', {name: 'Inside'})).toHaveFocus()
  await userEvent.click(page.getByRole('button', {name: 'Outside'}))
  expect(page.getByRole('button', {name: 'Outside'}).element()).toHaveFocus()
  rerender(<Example open={false} />)
  expect(page.getByRole('button', {name: 'Outside'}).element()).toHaveFocus()
  unmount()
  expect(document.activeElement).toBe(document.body)
})

it('preserves the return target captured when the trap is enabled', async () => {
  function Trap({returnFocusRef}: {returnFocusRef: React.RefObject<HTMLButtonElement | null>}) {
    const containerRef = useRef<HTMLDivElement>(null)
    useFocusTrap({
      containerRef,
      returnFocusRef,
    })
    return (
      <div ref={containerRef}>
        <button type="button">Inside</button>
      </div>
    )
  }
  function Example({open, target}: {open: boolean; target: 'first' | 'second'}) {
    const firstRef = useRef<HTMLButtonElement>(null)
    const secondRef = useRef<HTMLButtonElement>(null)
    return (
      <>
        <button type="button" ref={firstRef}>
          First
        </button>
        <button type="button" ref={secondRef}>
          Second
        </button>
        {open ? <Trap returnFocusRef={target === 'first' ? firstRef : secondRef} /> : null}
      </>
    )
  }

  const {rerender} = render(<Example open target="first" />)
  await expect.element(page.getByRole('button', {name: 'Inside'})).toHaveFocus()
  rerender(<Example open target="second" />)
  expect(page.getByRole('button', {name: 'Inside'}).element()).toHaveFocus()
  rerender(<Example open={false} target="second" />)
  expect(page.getByRole('button', {name: 'First'}).element()).toHaveFocus()
})

it('uses the requested fallback when the explicit return target is cleared before cleanup', async () => {
  const returnFocusRef: React.MutableRefObject<HTMLButtonElement | null> = {
    current: null,
  }
  function Trap() {
    const containerRef = useRef<HTMLDivElement>(null)
    useFocusTrap({
      containerRef,
      returnFocusRef,
      restoreFocusOnCleanUp: true,
    })
    return (
      <div ref={containerRef}>
        <button type="button">Inside</button>
      </div>
    )
  }
  function Example({open}: {open: boolean}) {
    return (
      <>
        <button type="button">Original</button>
        <button type="button" ref={returnFocusRef}>
          Explicit
        </button>
        {open ? <Trap /> : null}
      </>
    )
  }
  const {rerender} = render(<Example open={false} />)
  act(() => {
    page.getByRole('button', {name: 'Original'}).element().focus()
  })
  rerender(<Example open />)
  await expect.element(page.getByRole('button', {name: 'Inside'})).toHaveFocus()
  returnFocusRef.current = null
  rerender(<Example open={false} />)
  expect(page.getByRole('button', {name: 'Original'}).element()).toHaveFocus()
})

it('cleans up with the previous return target before applying disabled settings', async () => {
  const focused: Array<string> = []
  function Example({disabled}: {disabled: boolean}) {
    const containerRef = useRef<HTMLDivElement>(null)
    const firstRef = useRef<HTMLButtonElement>(null)
    const secondRef = useRef<HTMLButtonElement>(null)
    useFocusTrap({
      containerRef,
      disabled,
      returnFocusRef: disabled ? secondRef : firstRef,
    })
    return (
      <>
        <button
          type="button"
          ref={firstRef}
          onFocus={() => {
            focused.push('first')
          }}
        >
          First
        </button>
        <button
          type="button"
          ref={secondRef}
          onFocus={() => {
            focused.push('second')
          }}
        >
          Second
        </button>
        <div ref={containerRef}>
          <button type="button">Inside</button>
        </div>
      </>
    )
  }

  const {rerender} = render(<Example disabled={false} />)
  await expect.element(page.getByRole('button', {name: 'Inside'})).toHaveFocus()
  rerender(<Example disabled />)
  expect(focused).toEqual(['first', 'second'])
})

it('cleans up and re-enables trapping when disabled changes', async () => {
  function Example({disabled}: {disabled: boolean}) {
    const containerRef = useRef<HTMLDivElement>(null)
    useFocusTrap({
      containerRef,
      disabled,
    })
    return (
      <>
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

  rerender(<Example disabled />)
  act(() => {
    outside.element().focus()
  })
  expect(outside.element()).toHaveFocus()

  rerender(<Example disabled={false} />)
  await expect.element(inside).toHaveFocus()
  act(() => {
    outside.element().focus()
  })
  expect(inside.element()).toHaveFocus()
})

it('restores focus to the external trigger when a trapped input autofocuses on mount', async () => {
  function Trap() {
    const containerRef = useRef<HTMLDivElement>(null)
    useFocusTrap({
      containerRef,
      restoreFocusOnCleanUp: true,
    })
    return (
      <div ref={containerRef}>
        <input aria-label="Autofocused" autoFocus />
      </div>
    )
  }
  function Example({open}: {open: boolean}) {
    return (
      <>
        <button type="button">Trigger</button>
        {open ? <Trap /> : null}
      </>
    )
  }

  const {rerender} = render(<Example open={false} />)
  const trigger = page.getByRole('button', {name: 'Trigger'})
  act(() => {
    trigger.element().focus()
  })
  rerender(<Example open />)
  expect(page.getByRole('textbox', {name: 'Autofocused'}).element()).toHaveFocus()
  rerender(<Example open={false} />)
  expect(trigger.element()).toHaveFocus()
})
