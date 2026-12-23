import React, {Suspense} from 'react'
import {describe, expect, it, vi} from 'vitest'
import {render, act} from '@testing-library/react'
import {page, userEvent} from 'vitest/browser'
import {Button} from '../../Button'
import {implementsClassName} from '../../utils/testing'
import stableClasses from '../../Dialog/Dialog.module.css'
import {Dialog, type DialogOpenChange} from '.'

function Example({
  onOpenChange,
  children,
}: {
  onOpenChange?: (change: DialogOpenChange) => void
  children?: React.ReactNode
}) {
  return (
    <Dialog.Root onOpenChange={onOpenChange}>
      <Dialog.Trigger>Rename</Dialog.Trigger>
      <Dialog.Popup>
        {children ?? (
          <>
            <Dialog.Header>
              <Dialog.Title>Rename session</Dialog.Title>
              <Dialog.Description>Names are visible to collaborators.</Dialog.Description>
              <Dialog.Close />
            </Dialog.Header>
            <Dialog.Body>Body</Dialog.Body>
          </>
        )}
      </Dialog.Popup>
    </Dialog.Root>
  )
}

describe('Dialog parts', () => {
  implementsClassName(
    props => (
      <Dialog.Root defaultOpen>
        <Dialog.Popup aria-label="Settings" {...props} />
      </Dialog.Root>
    ),
    stableClasses.Dialog,
  )

  it('keeps the configured Dialog working with its shared parts as children', () => {
    render(
      <Dialog onClose={() => {}}>
        <Dialog.Header>
          <Dialog.Title>Configured title</Dialog.Title>
        </Dialog.Header>
        <Dialog.Body>Body</Dialog.Body>
        <Dialog.Footer>Footer</Dialog.Footer>
      </Dialog>,
    )
    const dialog = page.getByRole('dialog').element()
    expect(dialog).toHaveAccessibleName('Configured title')
    expect(dialog).toHaveAttribute('data-has-footer')
    expect(dialog.querySelectorAll('[data-component="Dialog.Header"]')).toHaveLength(1)
    expect(dialog.querySelector('[data-component="Dialog.Body"]')).not.toHaveClass(stableClasses.DialogOverflowWrapper)
  })

  it('keeps a configured Dialog nested in a popup from registering with the outer popup', async () => {
    const {rerender} = render(
      <Dialog.Root defaultOpen>
        <Dialog.Popup>
          <Dialog.Title>Outer</Dialog.Title>
          <Dialog onClose={() => {}} title="Inner">
            <Dialog.Footer>Inner footer</Dialog.Footer>
          </Dialog>
        </Dialog.Popup>
      </Dialog.Root>,
    )
    const outer = page.getByRole('dialog', {name: 'Outer'})
    await expect.element(outer).not.toHaveAttribute('data-has-footer')

    rerender(
      <Dialog.Root defaultOpen>
        <Dialog.Popup>
          <Dialog.Title>Outer</Dialog.Title>
        </Dialog.Popup>
      </Dialog.Root>,
    )
    await expect.element(page.getByRole('dialog', {name: 'Outer'})).toBeInTheDocument()
  })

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

  it('follows a controlled open prop and leaves closing to the owner', async () => {
    const requests: Array<[boolean, string]> = []
    let allowClose = false
    function Controlled() {
      const [open, setOpen] = React.useState(false)
      return (
        <>
          <button type="button" onClick={() => setOpen(true)}>
            Open externally
          </button>
          <Dialog.Root
            open={open}
            onOpenChange={change => {
              requests.push([change.open, change.reason])
              if (change.open || allowClose) setOpen(change.open)
            }}
          >
            <Dialog.Trigger>Rename</Dialog.Trigger>
            <Dialog.Popup aria-label="Rename">
              <Dialog.Close />
            </Dialog.Popup>
          </Dialog.Root>
        </>
      )
    }
    render(<Controlled />)

    await userEvent.click(page.getByRole('button', {name: 'Open externally'}))
    await expect.element(page.getByRole('dialog', {name: 'Rename'})).toBeInTheDocument()
    await userEvent.keyboard('{Escape}')
    await expect.element(page.getByRole('dialog', {name: 'Rename'})).toBeInTheDocument()

    allowClose = true
    await userEvent.click(page.getByRole('button', {name: 'Close'}))
    await expect.element(page.getByRole('dialog')).not.toBeInTheDocument()
    await expect.element(page.getByRole('button', {name: 'Rename'})).toHaveAttribute('aria-expanded', 'false')

    await userEvent.click(page.getByRole('button', {name: 'Rename'}))
    await expect.element(page.getByRole('dialog', {name: 'Rename'})).toBeInTheDocument()
    expect(requests).toEqual([
      [false, 'escape'],
      [false, 'close-press'],
      [true, 'trigger-press'],
    ])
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
      <Dialog.Root defaultOpen>
        <Dialog.Popup>
          <Dialog.Header>
            <div>
              <Dialog.Title id="custom-title">Wrapped title</Dialog.Title>
            </div>
            <Dialog.Close />
          </Dialog.Header>
          <Dialog.Body style={{height: 50}}>
            <div style={{height: 500}}>Tall content</div>
          </Dialog.Body>
        </Dialog.Popup>
      </Dialog.Root>,
    )
    expect(page.getByRole('dialog').element()).toHaveAttribute('aria-labelledby', 'custom-title')
    await expect.element(page.getByRole('region', {name: 'Wrapped title'})).toBeInTheDocument()
    expect(page.getByRole('button', {name: 'Close'}).element()).toHaveClass(/HeaderClose/)

    rerender(
      <Dialog.Root defaultOpen>
        <Dialog.Popup>
          {/* eslint-disable-next-line jsx-a11y/heading-has-content -- the part supplies the heading's content */}
          <Dialog.Title render={<h2 id="renamed-title" />}>Renamed title</Dialog.Title>
          <Dialog.Description id="renamed-description">Renamed description</Dialog.Description>
        </Dialog.Popup>
      </Dialog.Root>,
    )
    await expect.element(page.getByRole('dialog')).toHaveAttribute('aria-labelledby', 'renamed-title')
    await expect.element(page.getByRole('dialog')).toHaveAttribute('aria-describedby', 'renamed-description')

    rerender(
      <Dialog.Root defaultOpen>
        <Dialog.Popup aria-label="Consumer name">
          <Dialog.Title>Visible title</Dialog.Title>
        </Dialog.Popup>
      </Dialog.Root>,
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
      return <Dialog.Body>Loaded content</Dialog.Body>
    }
    const popupRef = React.createRef<HTMLDivElement>()

    render(
      <Dialog.Root defaultOpen>
        <Dialog.Popup ref={popupRef} aria-label="Lazy">
          <Suspense fallback={<Dialog.Body>Loading</Dialog.Body>}>
            <Content />
          </Suspense>
        </Dialog.Popup>
      </Dialog.Root>,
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
        <Dialog.Root
          defaultOpen
          onOpenChange={() => {
            order.push('primer')
          }}
        >
          <Dialog.Popup aria-label="Rename">
            <Dialog.Footer>
              <Dialog.Actions>
                <Dialog.Close
                  aria-disabled={pending}
                  onClick={() => order.push('consumer')}
                  render={<Button>Cancel</Button>}
                />
              </Dialog.Actions>
            </Dialog.Footer>
          </Dialog.Popup>
        </Dialog.Root>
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

  it('lets the close tooltip take the first Escape when closeOnFirstEscape is false', async () => {
    const onOpenChange = vi.fn()
    render(
      <Example onOpenChange={onOpenChange}>
        <Dialog.Header>
          <Dialog.Title>Rename session</Dialog.Title>
          <Dialog.Close closeOnFirstEscape={false} />
        </Dialog.Header>
      </Example>,
    )
    await userEvent.click(page.getByRole('button', {name: 'Rename'}))
    await userEvent.keyboard('{Tab}')
    const close = page.getByRole('button', {name: 'Close'})
    await expect.element(close).toHaveFocus()
    const tooltip = () => document.querySelector('[data-component="Tooltip"]')
    await expect.poll(() => tooltip()?.matches(':popover-open')).toBe(true)

    await userEvent.keyboard('{Escape}')
    await expect.poll(() => tooltip()?.matches(':popover-open')).toBe(false)
    await expect.element(page.getByRole('dialog')).toBeInTheDocument()

    await userEvent.keyboard('{Escape}')
    await expect.element(page.getByRole('dialog')).not.toBeInTheDocument()
    expect(onOpenChange.mock.calls.map(([change]) => change.reason)).toEqual(['trigger-press', 'escape'])
  })

  it('keeps the layout when a form wraps the body and footer', async () => {
    render(
      <Dialog.Root defaultOpen>
        <Dialog.Popup aria-label="Form">
          <form data-testid="form">
            <Dialog.Body>Fields</Dialog.Body>
            <Dialog.Footer>
              <Button type="submit">Save</Button>
            </Dialog.Footer>
          </form>
        </Dialog.Popup>
      </Dialog.Root>,
    )
    expect(getComputedStyle(page.getByTestId('form').element()).display).toBe('contents')
  })

  it('places context, leading action, header actions, close, and navigation around the title', async () => {
    render(
      <Dialog.Root defaultOpen>
        <Dialog.Popup>
          <Dialog.Header>
            <Dialog.ContextArea data-testid="context">primer/react</Dialog.ContextArea>
            <Dialog.LeadingAction>
              <button type="button">Back</button>
            </Dialog.LeadingAction>
            <Dialog.Title>Settings</Dialog.Title>
            <Dialog.Description>Description</Dialog.Description>
            <Dialog.Close />
            <Dialog.Actions>
              <button type="button">Edit</button>
              <button type="button">Share</button>
            </Dialog.Actions>
            <Dialog.Navigation data-testid="navigation">Tabs</Dialog.Navigation>
          </Dialog.Header>
        </Dialog.Popup>
      </Dialog.Root>,
    )
    const rect = (element: Element) => element.getBoundingClientRect()
    const context = rect(page.getByTestId('context').element())
    const back = rect(page.getByRole('button', {name: 'Back'}).element())
    const title = rect(page.getByRole('heading', {name: 'Settings'}).element())
    const description = rect(page.getByText('Description').element())
    const edit = rect(page.getByRole('button', {name: 'Edit'}).element())
    const close = rect(page.getByRole('button', {name: 'Close'}).element())
    const navigation = rect(page.getByTestId('navigation').element())

    expect(context.bottom).toBeLessThanOrEqual(title.top)
    expect(back.top).toBe(title.top)
    expect(back.right).toBeLessThanOrEqual(title.left)
    expect(edit.top).toBe(title.top)
    expect(edit.left).toBeGreaterThanOrEqual(title.right)
    expect(close.top).toBe(title.top)
    expect(close.left).toBeGreaterThanOrEqual(edit.right)
    expect(description.top).toBeGreaterThan(title.top)
    expect(description.left).toBe(title.left)
    expect(navigation.top).toBeGreaterThanOrEqual(description.bottom)
    expect(navigation.width).toBeGreaterThanOrEqual(close.right - back.left)

    page.getByRole('button', {name: 'Edit'}).element().focus()
    await userEvent.keyboard('{ArrowRight}')
    await expect.element(page.getByRole('button', {name: 'Edit'})).toHaveFocus()
    await userEvent.keyboard('{Tab}')
    await expect.element(page.getByRole('button', {name: 'Share'})).toHaveFocus()
  })

  it('moves between footer actions with arrow keys, including in a render target popup opened from header actions', async () => {
    render(
      <Dialog.Root defaultOpen>
        <Dialog.Popup aria-label="Settings">
          <Dialog.Header>
            <Dialog.Title>Settings</Dialog.Title>
            <Dialog.Actions>
              <Dialog.Root>
                <Dialog.Trigger>Delete</Dialog.Trigger>
                <Dialog.Popup
                  render={
                    <section aria-label="Confirm">
                      <Dialog.Footer>
                        <Dialog.Actions>
                          <Button>Cancel</Button>
                          <Button variant="primary">Save</Button>
                        </Dialog.Actions>
                      </Dialog.Footer>
                    </section>
                  }
                />
              </Dialog.Root>
            </Dialog.Actions>
          </Dialog.Header>
        </Dialog.Popup>
      </Dialog.Root>,
    )
    await userEvent.click(page.getByRole('button', {name: 'Delete'}))
    await expect.element(page.getByRole('button', {name: 'Cancel'})).toHaveFocus()
    await userEvent.keyboard('{ArrowRight}')
    await expect.element(page.getByRole('button', {name: 'Save'})).toHaveFocus()
    await userEvent.keyboard('{ArrowLeft}')
    await expect.element(page.getByRole('button', {name: 'Cancel'})).toHaveFocus()
  })

  it('sets body padding and makes only a body that scrolls a region', async () => {
    render(
      <Dialog.Root defaultOpen>
        <Dialog.Popup aria-label="Settings">
          <Dialog.Body data-testid="body" padding="none" style={{height: 50, overflow: 'hidden'}}>
            <div style={{height: 500}}>Clipped content</div>
          </Dialog.Body>
          <Dialog.Body data-testid="scrolling" style={{height: 50}}>
            <div style={{height: 500}}>Tall content</div>
          </Dialog.Body>
        </Dialog.Popup>
      </Dialog.Root>,
    )
    const body = page.getByTestId('body').element()
    expect(getComputedStyle(body).padding).toBe('0px')
    await expect.element(page.getByTestId('scrolling')).toHaveAttribute('role', 'region')
    expect(body).not.toHaveAttribute('role')
    expect(body).not.toHaveAttribute('tabindex')
    expect(getComputedStyle(page.getByRole('dialog').element()).overflowY).toBe('auto')
  })

  it('tracks body overflow as content grows and shrinks and when the body element changes', async () => {
    function GrowingBody({swapped = false}: {swapped?: boolean}) {
      const [tall, setTall] = React.useState(false)
      return (
        <Dialog.Root defaultOpen>
          <Dialog.Popup aria-label="Settings">
            <Dialog.Body render={swapped ? <section /> : undefined} data-testid="body" style={{height: 50}}>
              <div style={{height: tall ? 500 : 10}}>
                <button type="button" onClick={() => setTall(!tall)}>
                  Toggle
                </button>
              </div>
            </Dialog.Body>
          </Dialog.Popup>
        </Dialog.Root>
      )
    }
    const {rerender} = render(<GrowingBody />)
    const body = () => page.getByTestId('body').element()
    expect(body()).not.toHaveAttribute('role')
    await userEvent.click(page.getByRole('button', {name: 'Toggle'}))
    await expect.element(page.getByTestId('body')).toHaveAttribute('role', 'region')
    rerender(<GrowingBody swapped />)
    await expect.poll(() => body().tagName).toBe('SECTION')
    await userEvent.click(page.getByRole('button', {name: 'Toggle'}))
    await expect.poll(() => body().hasAttribute('role')).toBe(false)
    await userEvent.click(page.getByRole('button', {name: 'Toggle'}))
    await expect.element(page.getByTestId('body')).toHaveAttribute('role', 'region')
  })

  it('returns focus to the trigger that opened the popup and keeps rendered triggers from submitting', async () => {
    const onSubmit = vi.fn((event: React.FormEvent) => event.preventDefault())
    render(
      <form onSubmit={onSubmit}>
        <Dialog.Root>
          <Dialog.Trigger>First</Dialog.Trigger>
          {/* eslint-disable-next-line react/button-has-type -- the part supplies the default type */}
          <Dialog.Trigger render={<button>Second</button>} />
          <Dialog.Popup aria-label="Settings">
            <Dialog.Close />
          </Dialog.Popup>
        </Dialog.Root>
      </form>,
    )
    const second = page.getByRole('button', {name: 'Second'})
    expect(second.element()).toHaveAttribute('type', 'button')

    await userEvent.click(second)
    expect(onSubmit).not.toHaveBeenCalled()
    await userEvent.click(page.getByRole('button', {name: 'Close'}))
    await expect.element(second).toHaveFocus()

    const first = page.getByRole('button', {name: 'First'})
    await userEvent.click(first)
    await userEvent.click(page.getByRole('button', {name: 'Close'}))
    await expect.element(first).toHaveFocus()
  })

  it('renders the popup as the element passed to render', async () => {
    render(
      <Dialog.Root defaultOpen>
        <Dialog.Popup aria-label="Rename" render={<form data-testid="popup-form" />}>
          <Dialog.Body>Fields</Dialog.Body>
        </Dialog.Popup>
      </Dialog.Root>,
    )
    const popup = page.getByTestId('popup-form').element()
    expect(popup.tagName).toBe('FORM')
    expect(popup).toHaveAttribute('role', 'dialog')
    expect(popup).toHaveAttribute('data-component', 'Dialog.Popup')
  })

  it('keeps the popup named and described when consumers pass undefined or a render target changes its ID', async () => {
    const SelfRenamingTitle = React.forwardRef<HTMLHeadingElement, React.HTMLAttributes<HTMLHeadingElement>>(
      function SelfRenamingTitle(props, ref) {
        const [renamed, setRenamed] = React.useState(false)
        return (
          <h2 {...props} ref={ref} id={renamed ? 'renamed-title' : 'first-title'}>
            <button type="button" onClick={() => setRenamed(true)}>
              Rename title
            </button>
          </h2>
        )
      },
    )
    render(
      <Dialog.Root defaultOpen>
        <Dialog.Popup aria-labelledby={undefined} aria-describedby={undefined}>
          <Dialog.Title id={undefined} render={props => <SelfRenamingTitle {...props} />} />
          <Dialog.Description id={undefined}>Description</Dialog.Description>
        </Dialog.Popup>
      </Dialog.Root>,
    )
    const dialog = page.getByRole('dialog')
    await expect.element(dialog).toHaveAttribute('aria-labelledby', 'first-title')
    await expect.element(dialog).toHaveAccessibleDescription('Description')

    await userEvent.click(page.getByRole('button', {name: 'Rename title'}))
    await expect.element(dialog).toHaveAttribute('aria-labelledby', 'renamed-title')
  })

  it('names an overflowing body from a popup named by its render target', async () => {
    function RenderNamedDialog() {
      const [label, setLabel] = React.useState('Settings')
      return (
        <Dialog.Root defaultOpen>
          <Dialog.Popup render={<section aria-label={label} />}>
            <Dialog.Body style={{height: 50}}>
              <button type="button" onClick={() => setLabel('Preferences')}>
                Rename
              </button>
              <div style={{height: 500}}>Tall content</div>
            </Dialog.Body>
          </Dialog.Popup>
        </Dialog.Root>
      )
    }
    const {unmount} = render(<RenderNamedDialog />)
    await expect.element(page.getByRole('region', {name: 'Settings'})).toBeInTheDocument()
    await userEvent.click(page.getByRole('button', {name: 'Rename'}))
    await expect.element(page.getByRole('region', {name: 'Preferences'})).toBeInTheDocument()
    unmount()

    render(
      <Dialog.Root defaultOpen>
        <Dialog.Popup render={<section aria-labelledby="custom-heading" />}>
          <h2 id="custom-heading">Custom heading</h2>
          <Dialog.Body style={{height: 50}}>
            <div style={{height: 500}}>Tall content</div>
          </Dialog.Body>
        </Dialog.Popup>
      </Dialog.Root>,
    )
    await expect.element(page.getByRole('region', {name: 'Custom heading'})).toBeInTheDocument()
  })

  it('names an overflowing body from a render target that overrides the title', async () => {
    render(
      <Dialog.Root defaultOpen>
        <Dialog.Popup render={<section aria-labelledby="custom-heading" />}>
          <Dialog.Title>Settings</Dialog.Title>
          <h3 id="custom-heading">Custom heading</h3>
          <Dialog.Body style={{height: 50}}>
            <div style={{height: 500}}>Tall content</div>
          </Dialog.Body>
        </Dialog.Popup>
      </Dialog.Root>,
    )
    await expect.element(page.getByRole('dialog', {name: 'Custom heading'})).toBeInTheDocument()
    await expect.element(page.getByRole('region', {name: 'Custom heading'})).toBeInTheDocument()
  })

  it('focuses a popup with no tabbable content and returns focus to the trigger', async () => {
    render(
      <Dialog.Root>
        <Dialog.Trigger>Open</Dialog.Trigger>
        <Dialog.Popup>
          <Dialog.Title>Loading</Dialog.Title>
        </Dialog.Popup>
      </Dialog.Root>,
    )
    await userEvent.click(page.getByRole('button', {name: 'Open'}))
    await expect.element(page.getByRole('dialog', {name: 'Loading'})).toHaveFocus()
    await expect.element(page.getByRole('dialog', {name: 'Loading'})).toHaveAttribute('tabindex', '-1')
    await userEvent.keyboard('{Escape}')
    await expect.element(page.getByRole('button', {name: 'Open'})).toHaveFocus()
  })

  it('keeps focus trapped when the popup element changes while open', async () => {
    function SwappingPopup() {
      const [asForm, setAsForm] = React.useState(false)
      return (
        <Dialog.Root>
          <Dialog.Trigger>Open</Dialog.Trigger>
          <Dialog.Popup as={asForm ? 'form' : 'div'}>
            <Dialog.Title>Settings</Dialog.Title>
            <button type="button" onClick={() => setAsForm(true)}>
              Swap
            </button>
            <Dialog.Close />
          </Dialog.Popup>
        </Dialog.Root>
      )
    }
    render(<SwappingPopup />)
    const trigger = page.getByRole('button', {name: 'Open'})
    await userEvent.click(trigger)
    const focusedTargets: Element[] = []
    const recordFocus = (event: FocusEvent) => focusedTargets.push(event.target as Element)
    document.addEventListener('focusin', recordFocus)
    await userEvent.click(page.getByRole('button', {name: 'Swap'}))
    await expect.element(page.getByRole('dialog', {name: 'Settings'})).toHaveAttribute('data-focus-trap', 'active')
    document.removeEventListener('focusin', recordFocus)
    expect(focusedTargets).not.toContain(trigger.element())

    trigger.element().focus()
    await expect.element(page.getByRole('button', {name: 'Swap'})).toHaveFocus()
    expect(page.getByRole('dialog', {name: 'Settings'}).element().hasAttribute('tabindex')).toBe(false)
  })

  it('moves Tab from a self-focused popup to content that loads later', async () => {
    const popup = (loaded: boolean) => (
      <Dialog.Root defaultOpen>
        <Dialog.Popup>
          <Dialog.Title>Settings</Dialog.Title>
          {loaded ? (
            <>
              <button type="button">First</button>
              <button type="button">Last</button>
            </>
          ) : null}
        </Dialog.Popup>
      </Dialog.Root>
    )
    const {rerender} = render(popup(false))
    const dialog = page.getByRole('dialog', {name: 'Settings'})
    await expect.element(dialog).toHaveFocus()
    rerender(popup(true))
    await userEvent.keyboard('{Tab}')
    await expect.element(page.getByRole('button', {name: 'First'})).toHaveFocus()
    dialog.element().focus()
    await userEvent.keyboard('{Shift>}{Tab}{/Shift}')
    await expect.element(page.getByRole('button', {name: 'Last'})).toHaveFocus()
  })

  it('keeps Tab on a popup with no tabbable content', async () => {
    render(
      <Dialog.Root defaultOpen>
        <Dialog.Popup>
          <Dialog.Title>Loading</Dialog.Title>
        </Dialog.Popup>
      </Dialog.Root>,
    )
    const dialog = page.getByRole('dialog', {name: 'Loading'})
    await expect.element(dialog).toHaveFocus()
    await userEvent.keyboard('{Tab}')
    await expect.element(dialog).toHaveFocus()
  })
})
