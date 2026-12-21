import React, {Suspense} from 'react'
import {describe, expect, it, vi} from 'vitest'
import {render, act} from '@testing-library/react'
import {page, userEvent} from 'vitest/browser'
import {Button} from '../../Button'
import {implementsClassName} from '../../utils/testing'
import stableClasses from '../../Dialog/Dialog.module.css'
import {
  DialogActions,
  DialogBody,
  DialogClose,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogPopup,
  DialogRoot,
  DialogTitle,
  DialogTrigger,
  type DialogOpenChange,
} from '.'

function Example({
  onOpenChange,
  children,
}: {
  onOpenChange?: (change: DialogOpenChange) => void
  children?: React.ReactNode
}) {
  return (
    <DialogRoot onOpenChange={onOpenChange}>
      <DialogTrigger>Rename</DialogTrigger>
      <DialogPopup>
        {children ?? (
          <>
            <DialogHeader>
              <DialogTitle>Rename session</DialogTitle>
              <DialogDescription>Names are visible to collaborators.</DialogDescription>
              <DialogClose />
            </DialogHeader>
            <DialogBody>Body</DialogBody>
          </>
        )}
      </DialogPopup>
    </DialogRoot>
  )
}

describe('Dialog parts', () => {
  implementsClassName(
    props => (
      <DialogRoot defaultOpen>
        <DialogPopup aria-label="Settings" {...props} />
      </DialogRoot>
    ),
    stableClasses.Dialog,
  )

  it('opens from the trigger, names the popup from its parts, and returns focus on close', async () => {
    render(<Example />)
    const trigger = page.getByRole('button', {name: 'Rename'})
    await expect.element(trigger).toHaveAttribute('aria-haspopup', 'dialog')
    await expect.element(trigger).toHaveAttribute('aria-expanded', 'false')
    expect(trigger.element()).toHaveAttribute('type', 'button')

    await userEvent.click(trigger)
    const dialog = page.getByRole('dialog')
    expect(dialog.element()).toHaveAccessibleName('Rename session')
    expect(dialog.element()).toHaveAccessibleDescription('Names are visible to collaborators.')
    await expect.element(trigger).toHaveAttribute('aria-expanded', 'true')

    await userEvent.click(page.getByRole('button', {name: 'Close'}))
    await expect.element(page.getByRole('dialog')).not.toBeInTheDocument()
    expect(trigger.element()).toHaveFocus()
  })

  it('reports each reason and keeps the popup open when the change is canceled', async () => {
    const reasons: string[] = []
    let cancelNext = false
    render(
      <Example
        onOpenChange={change => {
          reasons.push(change.reason)
          if (cancelNext) change.cancel()
        }}
      />,
    )
    const open = () => userEvent.click(page.getByRole('button', {name: 'Rename'}))

    await open()
    await userEvent.keyboard('{Escape}')
    await open()
    const backdrop = page.getByRole('dialog').element().parentElement!
    await userEvent.click(backdrop, {position: {x: 2, y: 2}})
    await expect.element(page.getByRole('dialog')).not.toBeInTheDocument()

    await open()
    cancelNext = true
    await userEvent.click(page.getByRole('button', {name: 'Close'}))
    await expect.element(page.getByRole('dialog')).toBeInTheDocument()

    expect(reasons).toEqual([
      'trigger-press',
      'escape',
      'trigger-press',
      'light-dismiss',
      'trigger-press',
      'close-press',
    ])
  })

  it('labels the popup from a title inside a wrapper and lets consumer labelling win', async () => {
    const {rerender} = render(
      <DialogRoot defaultOpen>
        <DialogPopup>
          <DialogHeader>
            <div>
              <DialogTitle id="custom-title">Wrapped title</DialogTitle>
            </div>
            <DialogClose />
          </DialogHeader>
          <DialogBody style={{height: 50}}>
            <div style={{height: 500}}>Tall content</div>
          </DialogBody>
        </DialogPopup>
      </DialogRoot>,
    )
    expect(page.getByRole('dialog').element()).toHaveAttribute('aria-labelledby', 'custom-title')
    await expect.element(page.getByRole('region', {name: 'Wrapped title'})).toBeInTheDocument()
    expect(page.getByRole('button', {name: 'Close'}).element()).toHaveClass(/HeaderClose/)

    rerender(
      <DialogRoot defaultOpen>
        <DialogPopup aria-label="Consumer name">
          <DialogTitle>Visible title</DialogTitle>
        </DialogPopup>
      </DialogRoot>,
    )
    expect(page.getByRole('dialog').element()).toHaveAccessibleName('Consumer name')
    expect(page.getByRole('dialog').element()).not.toHaveAttribute('aria-labelledby')
  })

  it('keeps the shell mounted while its content suspends', async () => {
    let resolve!: () => void
    const pending = new Promise<void>(r => (resolve = r))
    let ready = false
    void (async () => {
      await pending
      ready = true
    })()
    function Content() {
      if (!ready) throw pending
      return <DialogBody>Loaded content</DialogBody>
    }
    const popupRef = React.createRef<HTMLDivElement>()

    render(
      <DialogRoot defaultOpen>
        <DialogPopup ref={popupRef} aria-label="Lazy">
          <Suspense fallback={<DialogBody>Loading</DialogBody>}>
            <Content />
          </Suspense>
        </DialogPopup>
      </DialogRoot>,
    )
    await expect.element(page.getByText('Loading')).toBeInTheDocument()
    const shell = popupRef.current
    await act(async () => resolve())
    await expect.element(page.getByText('Loaded content')).toBeInTheDocument()
    expect(popupRef.current).toBe(shell)
  })

  it('runs consumer close handlers after Primer and ignores a disabled close control', async () => {
    const order: string[] = []
    function Harness({pending}: {pending: boolean}) {
      return (
        <DialogRoot
          defaultOpen
          onOpenChange={() => {
            order.push('primer')
          }}
        >
          <DialogPopup aria-label="Rename">
            <DialogFooter>
              <DialogActions>
                <DialogClose
                  aria-disabled={pending}
                  onClick={() => order.push('consumer')}
                  render={<Button>Cancel</Button>}
                />
              </DialogActions>
            </DialogFooter>
          </DialogPopup>
        </DialogRoot>
      )
    }
    const {rerender} = render(<Harness pending />)
    const cancel = page.getByRole('button', {name: 'Cancel'})
    expect(cancel.element()).toHaveAttribute('type', 'button')
    expect(page.getByRole('dialog').element()).toHaveAttribute('data-has-footer')

    // Playwright refuses aria-disabled targets; assistive technology can still activate them.
    act(() => (cancel.element() as HTMLElement).click())
    expect(order).toEqual(['consumer'])
    await expect.element(page.getByRole('dialog')).toBeInTheDocument()

    rerender(<Harness pending={false} />)
    await userEvent.click(cancel)
    expect(order).toEqual(['consumer', 'primer', 'consumer'])
    await expect.element(page.getByRole('dialog')).not.toBeInTheDocument()
  })

  it('closes once when Escape is pressed on the focused close button', async () => {
    const onOpenChange = vi.fn()
    render(<Example onOpenChange={onOpenChange} />)
    await userEvent.click(page.getByRole('button', {name: 'Rename'}))
    page.getByRole('button', {name: 'Close'}).element().focus()
    await userEvent.keyboard('{Escape}')
    await expect.element(page.getByRole('dialog')).not.toBeInTheDocument()
    expect(onOpenChange.mock.calls.map(([change]) => change.reason)).toEqual(['trigger-press', 'escape'])
  })

  it('keeps the layout when a form wraps the body and footer', async () => {
    render(
      <DialogRoot defaultOpen>
        <DialogPopup aria-label="Form">
          <form data-testid="form">
            <DialogBody>Fields</DialogBody>
            <DialogFooter>
              <Button type="submit">Save</Button>
            </DialogFooter>
          </form>
        </DialogPopup>
      </DialogRoot>,
    )
    expect(getComputedStyle(page.getByTestId('form').element()).display).toBe('contents')
  })
})
