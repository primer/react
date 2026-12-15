import {render, fireEvent, act} from '@testing-library/react'
import {page, userEvent} from 'vitest/browser'
import {describe, it, expect, vi} from 'vitest'
import React from 'react'
import {useMenuInitialFocus} from '../useMenuInitialFocus'

const Component = () => {
  const [open, setOpen] = React.useState(false)
  const onOpen = () => setOpen(!open)

  const containerRef = React.useRef<HTMLDivElement>(null)
  const anchorRef = React.useRef<HTMLButtonElement>(null)
  useMenuInitialFocus(open, containerRef, anchorRef)

  return (
    <>
      <button
        ref={anchorRef}
        type="button"
        onClick={() => onOpen()}
        onKeyDown={event => {
          // Avoid a second toggle from the native Enter click.
          event.preventDefault()
          onOpen()
        }}
      >
        open container
      </button>
      {open && (
        <div ref={containerRef}>
          <span>not focusable</span>
          <button type="button">first focusable element</button>
          <button type="button">second focusable element</button>
          <button type="button">third focusable element</button>
          <span>not focusable</span>
        </div>
      )}
    </>
  )
}

describe('useMenuInitialFocus', () => {
  it('requires an anchor ref when a click-opened menu has no anchor ref object', async () => {
    class ErrorBoundary extends React.Component<React.PropsWithChildren, {error: Error | null}> {
      state: {error: Error | null} = {error: null}

      static getDerivedStateFromError(error: Error) {
        return {error}
      }

      render() {
        if (this.state.error) {
          return <div role="alert">{`${this.state.error.name}: ${this.state.error.message}`}</div>
        }

        return this.props.children
      }
    }

    const AnchorRefDisappearsOnOpen = () => {
      const [open, setOpen] = React.useState(false)
      const anchorRef = React.useRef<HTMLButtonElement>(null)
      const containerRef = React.useRef<HTMLDivElement>(null)
      useMenuInitialFocus(open, containerRef, open ? undefined : anchorRef)

      return (
        <>
          {!open && (
            <button ref={anchorRef} type="button" onClick={() => setOpen(true)}>
              open menu
            </button>
          )}
          {open && (
            <div ref={containerRef}>
              <button type="button">menu item</button>
            </div>
          )}
        </>
      )
    }

    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    try {
      render(
        <ErrorBoundary>
          <AnchorRefDisappearsOnOpen />
        </ErrorBoundary>,
      )
      await userEvent.click(page.getByRole('button', {name: 'open menu'}))

      await expect
        .element(page.getByRole('alert'))
        .toHaveTextContent('Invariant Violation: For focus management, please attach anchorRef')
    } finally {
      errorSpy.mockRestore()
    }
  })

  it('should focus first element when opened with Enter', async () => {
    render(<Component />)
    await userEvent.tab()
    await userEvent.keyboard('{Enter}')

    await expect.element(page.getByRole('button', {name: 'first focusable element'})).toHaveFocus()
  })

  it('should focus first element when opened with ArrowDown', async () => {
    render(<Component />)
    await userEvent.tab()
    await userEvent.keyboard('{ArrowDown}')

    await expect.element(page.getByRole('button', {name: 'first focusable element'})).toHaveFocus()
  })

  it('should focus last element when opened with ArrowUp', async () => {
    render(<Component />)
    await userEvent.tab()
    await userEvent.keyboard('{ArrowUp}')

    await expect.element(page.getByRole('button', {name: 'third focusable element'})).toHaveFocus()
  })

  it('keeps focus on the trigger when ArrowUp opens an empty menu', () => {
    vi.useFakeTimers()
    try {
      const EmptyMenu = () => {
        const containerRef = React.useRef<HTMLDivElement>(null)
        const anchorRef = React.useRef<HTMLButtonElement>(null)
        useMenuInitialFocus(true, containerRef, anchorRef)

        return (
          <>
            <button ref={anchorRef} type="button">
              open empty menu
            </button>
            <div ref={containerRef} />
          </>
        )
      }

      render(<EmptyMenu />)
      const trigger = page.getByRole('button', {name: 'open empty menu'})
      act(() => {
        trigger.element().focus()
      })
      fireEvent.keyDown(trigger.element(), {key: 'ArrowUp', code: 'ArrowUp'})

      act(() => {
        vi.runOnlyPendingTimers()
      })

      expect(trigger.element()).toHaveFocus()
    } finally {
      vi.useRealTimers()
    }
  })

  it('should focus neither when a different letter is pressed', async () => {
    render(<Component />)
    const button = page.getByRole('button', {name: 'open container'})

    // Dispatch without focusing the trigger to preserve the unmatched-key case.
    fireEvent.keyDown(button.element(), {key: 'ArrowRight', code: 'ArrowRight', keyCode: 39, charCode: 39})

    expect(page.getByRole('button', {name: 'first focusable element'}).element()).not.toEqual(document.activeElement)
    expect(page.getByRole('button', {name: 'third focusable element'}).element()).not.toEqual(document.activeElement)
    expect(document.body).toEqual(document.activeElement)
  })

  it('should keep focus on trigger when opened with click', async () => {
    render(<Component />)

    const button = page.getByRole('button', {name: 'open container'})
    await userEvent.tab()
    await expect.element(button).toHaveFocus()
    await button.click()

    await expect.element(button).toHaveFocus()
  })

  it('does not throw when the anchor unmounts after a click opens the menu', async () => {
    const AnchorUnmountsOnOpen = () => {
      const [open, setOpen] = React.useState(false)
      const containerRef = React.useRef<HTMLDivElement>(null)
      const anchorRef = React.useRef<HTMLButtonElement>(null)
      useMenuInitialFocus(open, containerRef, anchorRef)

      return open ? (
        <div ref={containerRef}>
          <button type="button">first focusable element</button>
        </div>
      ) : (
        <button ref={anchorRef} type="button" onClick={() => setOpen(true)}>
          open container
        </button>
      )
    }

    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {})
    try {
      render(<AnchorUnmountsOnOpen />)
      await userEvent.click(page.getByRole('button', {name: 'open container'}))

      await expect.element(page.getByRole('button', {name: 'first focusable element'})).toBeInTheDocument()
      expect(warnSpy).toHaveBeenCalledWith('Warning:', 'For focus management, please attach anchorRef')
    } finally {
      warnSpy.mockRestore()
    }
  })
})
