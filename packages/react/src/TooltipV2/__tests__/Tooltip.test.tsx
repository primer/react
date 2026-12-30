import type React from 'react'
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest'
import {page, userEvent} from 'vitest/browser'
import type {TooltipOpenChange, TooltipProps} from '../Tooltip'
import {Tooltip} from '../Tooltip'
import {act, fireEvent, render as HTMLRender, waitFor} from '@testing-library/react'
import BaseStyles from '../../BaseStyles'
import {Button, IconButton} from '../../Button'
import {ActionMenu} from '../../ActionMenu'
import {ActionList} from '../../ActionList'
import ButtonGroup from '../../ButtonGroup'
import {XIcon} from '@primer/octicons-react'
import classes from '../Tooltip.module.css'

import type {JSX} from 'react'
import {createRef, forwardRef, useEffect, useImperativeHandle, useState} from 'react'
import {implementsClassName, withExpectedConsoleError, withExpectedConsoleWarning} from '../../utils/testing'

const TooltipComponent = (props: Omit<TooltipProps, 'text'> & {text?: string}) => (
  <Tooltip text="Tooltip text" {...props}>
    <Button>Button Text</Button>
  </Tooltip>
)

const TooltipComponentWithExistingDescription = (props: Omit<TooltipProps, 'text'> & {text?: string}) => (
  <>
    <span id="external-description">External description</span>
    <Tooltip text="Tooltip text" {...props}>
      <Button aria-describedby="external-description">Button Text</Button>
    </Tooltip>
  </>
)

const InvalidRefTrigger = forwardRef<HTMLElement, React.ButtonHTMLAttributes<HTMLButtonElement>>(
  ({children, ...props}, forwardedRef) => {
    useImperativeHandle(forwardedRef, () => ({}) as HTMLElement, [])
    return (
      <button type="button" {...props}>
        {children}
      </button>
    )
  },
)

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function ExampleWithActionMenu({actionMenuTrigger}: {actionMenuTrigger: React.ReactElement<any>}): JSX.Element {
  return (
    <BaseStyles>
      <ActionMenu>
        {actionMenuTrigger}
        <ActionMenu.Overlay>
          <ActionList>
            <ActionList.Item>New file</ActionList.Item>
          </ActionList>
        </ActionMenu.Overlay>
      </ActionMenu>
    </BaseStyles>
  )
}

describe('Tooltip', () => {
  implementsClassName(TooltipComponent, classes.Tooltip)
  it('renders `data-direction="s"` by default', async () => {
    HTMLRender(<TooltipComponent />)
    await expect.element(page.getByText('Tooltip text')).toHaveAttribute('data-direction', 's')
  })
  it('renders `data-direction` attribute with the correct value when the `direction` prop is specified', async () => {
    HTMLRender(<TooltipComponent direction="n" />)
    await expect.element(page.getByText('Tooltip text')).toHaveAttribute('data-direction', 'n')
  })
  it('labels the trigger element by its tooltip when the tooltip type is label', async () => {
    HTMLRender(<TooltipComponent type="label" />)
    const triggerEL = page.getByRole('button')
    const tooltipEl = page.getByText('Tooltip text')
    await expect.element(triggerEL).toHaveAttribute('aria-labelledby', tooltipEl.element().id)
  })
  it('renders aria-hidden on the tooltip element when the tooltip is label type', async () => {
    HTMLRender(<TooltipComponent type="label" />)
    await expect.element(page.getByText('Tooltip text')).toHaveAttribute('aria-hidden', 'true')
  })
  it('renders aria-hidden on the tooltip element when the tooltip is description type', async () => {
    HTMLRender(<TooltipComponent type="description" />)
    await expect.element(page.getByText('Tooltip text')).toHaveAttribute('aria-hidden', 'true')
  })
  it('describes the trigger element by its tooltip when the tooltip type is description (by default)', () => {
    HTMLRender(<TooltipComponent />)
    const triggerEL = page.getByRole('button')
    const tooltipEl = page.getByText('Tooltip text')
    expect(triggerEL.element().getAttribute('aria-describedby')).toContain(tooltipEl.element().id)
  })
  it('renders the tooltip element with role="tooltip" when the tooltip type is description (by default)', async () => {
    HTMLRender(<TooltipComponent />)
    await expect.element(page.getByText('Tooltip text')).toHaveAttribute('role', 'tooltip')
  })

  it('spreads the accessibility attributes correctly on the trigger (ActionMenu.Button) when tooltip is used in an action menu', async () => {
    HTMLRender(
      <ExampleWithActionMenu
        actionMenuTrigger={
          <Tooltip text="Additional context about the menu button">
            <ActionMenu.Button>Toggle Menu</ActionMenu.Button>
          </Tooltip>
        }
      />,
    )
    const menuButton = page.getByRole('button')
    const tooltip = page.getByText('Additional context about the menu button')
    expect(menuButton.element().getAttribute('aria-describedby')).toContain(tooltip.element().id)
    await expect.element(menuButton).toHaveAttribute('aria-haspopup', 'true')
  })

  it('spreads the accessibility attributes correctly on the trigger (Button) when tooltip is used in an action menu', async () => {
    HTMLRender(
      <ExampleWithActionMenu
        actionMenuTrigger={
          <ActionMenu.Anchor>
            <Tooltip text="Additional context about the menu button">
              <Button>Toggle Menu</Button>
            </Tooltip>
          </ActionMenu.Anchor>
        }
      />,
    )
    const menuButton = page.getByRole('button')
    const tooltip = page.getByText('Additional context about the menu button')
    expect(menuButton.element().getAttribute('aria-describedby')).toContain(tooltip.element().id)
    await expect.element(menuButton).toHaveAttribute('aria-haspopup', 'true')
  })
  it('uses the custom tooltip id (if present) to label the trigger element', async () => {
    HTMLRender(
      <Tooltip id="custom-tooltip-id" text="Close feedback form" direction="nw" type="label">
        <IconButton aria-labelledby="custom-tooltip-id" icon={XIcon} variant="invisible" onClick={() => {}} />
      </Tooltip>,
    )
    const triggerEL = page.getByRole('button')
    await expect.element(triggerEL).toHaveAttribute('aria-labelledby', 'custom-tooltip-id')
  })
  it('uses the custom tooltip id (if present) to described the trigger element', () => {
    HTMLRender(
      <Tooltip text="This operation cannot be reverted" id="custom-tooltip-id">
        <Button>Delete</Button>
      </Tooltip>,
    )
    const triggerEL = page.getByRole('button')
    expect(triggerEL.element().getAttribute('aria-describedby')).toContain('custom-tooltip-id')
  })
  it('throws an error if the trigger element is disabled', () => {
    withExpectedConsoleError(() => {
      expect(() => {
        HTMLRender(
          <Tooltip text="Tooltip text" direction="n">
            <Button disabled>Delete</Button>
          </Tooltip>,
        )
      }).toThrow(
        'The `Tooltip` component expects a single React element that contains interactive content. Consider using a `<button>` or equivalent interactive element instead.',
      )
    })
  })
  it('should warn and render the trigger unchanged if it is a React Fragment', () => {
    withExpectedConsoleWarning(() => {
      HTMLRender(
        <Tooltip text="Tooltip text">
          <>
            <Button>Button Text</Button>
          </>
        </Tooltip>,
      )

      expect(page.getByRole('button', {name: 'Button Text'}).element()).toBeInTheDocument()
      expect(page.getByText('Tooltip text').query()).not.toBeInTheDocument()
    })
  })
  it('does not throw an error when the trigger element is a button in a fieldset', async () => {
    HTMLRender(
      <fieldset>
        <legend>Legend</legend>
        <Tooltip text="Tooltip text">
          <button type="button">Button Text</button>
        </Tooltip>
      </fieldset>,
    )

    const triggerEL = page.getByRole('button')
    await expect.element(triggerEL).toBeInTheDocument()
  })
  it('allows for two-level deep interactive elements', async () => {
    HTMLRender(
      <Tooltip text="Tooltip text">
        <ButtonGroup>
          <Button>Button 1</Button>
          <Button>Button 2</Button>
          <Button>Button 3</Button>
        </ButtonGroup>
      </Tooltip>,
    )

    const triggerEL = page.getByText('Button 1')
    await expect.element(triggerEL).toBeInTheDocument()
  })
  it('includes keybinding hints in the label text', async () => {
    HTMLRender(<TooltipComponent type="label" keybindingHint="Control+K" />)
    await expect.element(page.getByRole('button', {name: 'Tooltip text (control k)'})).toBeInTheDocument()
  })
  it('allows overriding the accessible label with aria-label', async () => {
    HTMLRender(<TooltipComponent type="label" keybindingHint="Control+K" aria-label="Overridden label" />)
    await expect.element(page.getByRole('button', {name: 'Overridden label'})).toBeInTheDocument()
  })
  it('includes multiple keybinding hints joined with "or" in the label text', async () => {
    HTMLRender(<TooltipComponent type="label" keybindingHint={['Control+K', 'Control+Shift+K']} />)
    await expect
      .element(page.getByRole('button', {name: 'Tooltip text (control k or control shift k)'}))
      .toBeInTheDocument()
  })
  it('renders multiple keybinding hints when an array is provided', () => {
    const {container} = HTMLRender(<TooltipComponent keybindingHint={['Control+K', 'Control+Shift+K']} />)
    expect(page.getByTestId('keybinding-hint').elements()).toHaveLength(2)
    // Verify the "or" separator is rendered between keybinding hints
    const hintContainer = container.querySelector('[aria-hidden="true"] [aria-hidden="true"]')
    expect(hintContainer?.textContent).toContain(' or ')
  })
  it('treats an empty array keybindingHint as if no hint was provided', async () => {
    HTMLRender(<TooltipComponent keybindingHint={[]} />)
    await expect.element(page.getByTestId('keybinding-hint')).not.toBeInTheDocument()
  })

  it('should append tooltip id to existing aria-describedby value on the trigger element', () => {
    HTMLRender(<TooltipComponentWithExistingDescription />)
    const triggerEL = page.getByRole('button')
    const tooltipEl = page.getByText('Tooltip text')
    const externalDescription = page.getByText('External description')

    // Check that aria-describedby contains both the external description ID and the tooltip ID
    const describedBy = triggerEL.element().getAttribute('aria-describedby')
    expect(describedBy).toContain(externalDescription.element().id)
    expect(describedBy).toContain(tooltipEl.element().id)
  })
})

describe('Tooltip with empty text', () => {
  const getTooltipElement = (container: HTMLElement) =>
    container.querySelector<HTMLElement>('[data-component="Tooltip"]')!

  it('does not describe the trigger', () => {
    const {getByRole} = HTMLRender(<TooltipComponent text="" />)
    expect(getByRole('button')).not.toHaveAttribute('aria-describedby')
  })

  it('does not label the trigger when the tooltip type is label', () => {
    const {getByRole} = HTMLRender(<TooltipComponent text="" type="label" />)
    const trigger = getByRole('button')
    expect(trigger).not.toHaveAttribute('aria-labelledby')
    expect(trigger).toHaveAccessibleName('Button Text')
  })

  it("keeps the trigger's own aria-describedby", () => {
    const {getByRole} = HTMLRender(<TooltipComponentWithExistingDescription text="" />)
    expect(getByRole('button')).toHaveAttribute('aria-describedby', 'external-description')
  })

  it('still labels the trigger when a keybinding hint is provided', () => {
    const {getByRole, container} = HTMLRender(<TooltipComponent text="" type="label" keybindingHint="Control+K" />)
    expect(getByRole('button')).toHaveAttribute(
      'aria-labelledby',
      getTooltipElement(container).querySelector('[id]')!.id,
    )
  })

  it('does not open on keyboard focus', async () => {
    const {container} = HTMLRender(<TooltipComponent text="" />)
    await userEvent.tab()
    expect(page.getByRole('button', {name: 'Button Text', exact: true}).element()).toHaveFocus()
    expect(getTooltipElement(container).matches(':popover-open')).toBe(false)
  })

  it.each([' ', '\t\n', '\u00a0'])('treats whitespace-only text as empty: %j', async text => {
    const {container} = HTMLRender(<TooltipComponentWithExistingDescription text={text} />)
    const trigger = page.getByRole('button', {name: 'Button Text', exact: true})
    await userEvent.tab()
    expect(trigger.element()).toHaveFocus()
    expect(trigger.element()).toHaveAttribute('aria-describedby', 'external-description')
    expect(getTooltipElement(container).matches(':popover-open')).toBe(false)
  })

  it('closes and removes the label when text becomes whitespace-only', async () => {
    const {container, rerender} = HTMLRender(<TooltipComponent type="label" />)
    const tooltip = getTooltipElement(container)
    await userEvent.tab()
    expect(tooltip.matches(':popover-open')).toBe(true)

    rerender(<TooltipComponent type="label" text=" " />)
    await expect.poll(() => tooltip.matches(':popover-open')).toBe(false)
    expect(page.getByRole('button', {name: 'Button Text', exact: true}).element()).not.toHaveAttribute(
      'aria-labelledby',
    )
  })

  it('opens and labels the trigger for whitespace-only text with a keybinding hint', async () => {
    const {container} = HTMLRender(<TooltipComponent type="label" text=" " keybindingHint="Control+K" />)
    await userEvent.tab()
    const trigger = page.getByRole('button', {name: '(control k)', exact: true})
    expect(trigger.element()).toHaveFocus()
    expect(trigger.element()).toHaveAttribute('aria-labelledby')
    expect(getTooltipElement(container).matches(':popover-open')).toBe(true)
  })

  it('closes an open tooltip when the text becomes empty', async () => {
    const {container, rerender} = HTMLRender(<TooltipComponent />)
    const tooltip = getTooltipElement(container)
    await userEvent.tab()
    expect(tooltip.matches(':popover-open')).toBe(true)

    rerender(<TooltipComponent text="" />)
    await expect.poll(() => tooltip.matches(':popover-open')).toBe(false)
    expect(getTooltipElement(container)).toBe(tooltip)
  })

  it('opens from a pending hover when the text returns before the delay elapses', () => {
    vi.useFakeTimers()
    try {
      const {container, rerender, getByRole} = HTMLRender(<TooltipComponent />)
      const tooltip = getTooltipElement(container)

      fireEvent.mouseOver(getByRole('button'))
      rerender(<TooltipComponent text="" />)
      rerender(<TooltipComponent text="Back again" />)
      act(() => {
        vi.advanceTimersByTime(100)
      })

      expect(tooltip.matches(':popover-open')).toBe(true)
      expect(tooltip).toHaveTextContent('Back again')
    } finally {
      vi.useRealTimers()
    }
  })

  it.each(['', ' \t'])('does not open from a pending hover when the text is still empty: %j', text => {
    vi.useFakeTimers()
    try {
      const {container, rerender, getByRole} = HTMLRender(<TooltipComponent />)
      const tooltip = getTooltipElement(container)

      fireEvent.mouseOver(getByRole('button'))
      rerender(<TooltipComponent text={text} />)
      act(() => {
        vi.advanceTimersByTime(100)
      })

      expect(tooltip.matches(':popover-open')).toBe(false)
    } finally {
      vi.useRealTimers()
    }
  })

  it('does not open from a pending hover once the tooltip is disconnected', () => {
    vi.useFakeTimers()
    try {
      const {container, getByRole} = HTMLRender(<TooltipComponent />)
      const tooltip = getTooltipElement(container)

      fireEvent.mouseOver(getByRole('button'))
      container.remove()
      act(() => {
        vi.advanceTimersByTime(100)
      })

      expect(tooltip.matches(':popover-open')).toBe(false)
    } finally {
      vi.useRealTimers()
    }
  })

  it('keeps the trigger mounted and focused when the text is toggled', async () => {
    function ConditionalTooltip() {
      const [allowed, setAllowed] = useState(false)
      return (
        <Tooltip text={allowed ? '' : 'Not allowed'}>
          <Button onClick={() => setAllowed(value => !value)}>Toggle</Button>
        </Tooltip>
      )
    }
    const {container} = HTMLRender(<ConditionalTooltip />)
    const button = page.getByRole('button', {name: 'Toggle', exact: true})
    const trigger = button.element()
    const tooltip = getTooltipElement(container)

    await userEvent.tab()
    expect(trigger).toHaveFocus()
    expect(tooltip.matches(':popover-open')).toBe(true)
    expect(trigger).toHaveAccessibleDescription('Not allowed')

    await userEvent.keyboard('{Enter}')
    await expect.element(button).not.toHaveAttribute('aria-describedby')
    await expect.poll(() => tooltip.matches(':popover-open')).toBe(false)
    expect(button.element()).toBe(trigger)
    expect(trigger).toHaveFocus()

    await userEvent.keyboard('{Enter}')
    await expect.element(button).toHaveAccessibleDescription('Not allowed')
    expect(button.element()).toBe(trigger)
    expect(trigger).toHaveFocus()
  })
})

describe('Tooltip positioning', () => {
  const getTooltipElement = (container: HTMLElement) =>
    container.querySelector<HTMLElement>('[data-component="Tooltip"]')!
  let viewport: {width: number; height: number}

  beforeEach(async () => {
    viewport = {width: window.innerWidth, height: window.innerHeight}
    await page.viewport(1000, 800)
    window.scrollTo(0, 0)
  })

  afterEach(async () => {
    await page.viewport(viewport.width, viewport.height)
  })

  it('repositions when its text, trigger size, or surrounding layout changes', async () => {
    const example = (text: string, buttonWidth: number, spaceAbove: number) => (
      <div style={{padding: 100}}>
        <div style={{height: spaceAbove}} />
        <Tooltip text={text}>
          <button type="button" style={{width: buttonWidth}}>
            Link
          </button>
        </Tooltip>
      </div>
    )
    const {container, rerender} = HTMLRender(example('Copy', 80, 0))
    const button = page.getByRole('button', {name: 'Link', exact: true})
    const tooltip = getTooltipElement(container)
    await userEvent.tab()
    expect(tooltip.matches(':popover-open')).toBe(true)

    const expectAligned = async () => {
      await expect
        .poll(() => {
          const anchor = button.element().getBoundingClientRect()
          const popup = tooltip.getBoundingClientRect()
          return Math.abs(anchor.left + anchor.width / 2 - (popup.left + popup.width / 2))
        })
        .toBeLessThan(1)
      await expect
        .poll(() => {
          const anchor = button.element().getBoundingClientRect()
          const popup = tooltip.getBoundingClientRect()
          return Math.abs(popup.top - anchor.bottom - 4)
        })
        .toBeLessThan(1)
    }

    await expectAligned()
    rerender(example('The link is on your clipboard', 80, 0))
    await expectAligned()
    rerender(example('The link is on your clipboard', 160, 0))
    await expectAligned()
    rerender(example('The link is on your clipboard', 160, 50))
    await expectAligned()
    expect(button.element()).toHaveFocus()
  })

  it('repositions when the viewport changes', async () => {
    const viewport = {width: window.innerWidth, height: window.innerHeight}
    try {
      await page.viewport(1000, 800)
      const {container} = HTMLRender(
        <div style={{paddingTop: 100, textAlign: 'center'}}>
          <Tooltip text="Copy">
            <button type="button">Link</button>
          </Tooltip>
        </div>,
      )
      const button = page.getByRole('button', {name: 'Link', exact: true})
      const tooltip = getTooltipElement(container)
      await userEvent.tab()
      expect(tooltip.matches(':popover-open')).toBe(true)
      const initialLeft = tooltip.getBoundingClientRect().left

      await page.viewport(600, 800)
      await expect.poll(() => tooltip.getBoundingClientRect().left).toBeCloseTo(initialLeft - 200, 0)
      expect(button.element()).toHaveFocus()
    } finally {
      await page.viewport(viewport.width, viewport.height)
    }
  })

  it('repositions the parts when their trigger scrolls', async () => {
    const {container} = HTMLRender(
      <div style={{padding: 100}}>
        <div data-testid="scroller" style={{height: 120, width: 400, overflow: 'auto'}}>
          <div style={{height: 70}} />
          <Tooltip.Root>
            <Tooltip.Trigger>Link</Tooltip.Trigger>
            <Tooltip.Popup>Copy link</Tooltip.Popup>
          </Tooltip.Root>
          <div style={{height: 200}} />
        </div>
      </div>,
    )
    const button = page.getByRole('button', {name: 'Link', exact: true})
    const tooltip = container.querySelector('[data-component="Tooltip.Popup"]')!
    await userEvent.tab()
    expect(tooltip.matches(':popover-open')).toBe(true)
    const initialTop = tooltip.getBoundingClientRect().top
    page.getByTestId('scroller').element().scrollTop = 40
    await expect.poll(() => tooltip.getBoundingClientRect().top).toBeCloseTo(initialTop - 40, 0)
    expect(button.element()).toHaveFocus()
  })

  it('stops monitoring a controlled tooltip after native dismissal', async () => {
    const {container} = HTMLRender(
      <Tooltip.Root open>
        <Tooltip.Trigger>Link</Tooltip.Trigger>
        <Tooltip.Popup>Copy link</Tooltip.Popup>
      </Tooltip.Root>,
    )
    const button = page.getByRole('button', {name: 'Link', exact: true}).element()
    const tooltip = container.querySelector<HTMLElement>('[data-component="Tooltip.Popup"]')!
    expect(tooltip.matches(':popover-open')).toBe(true)
    const measure = vi.spyOn(button, 'getBoundingClientRect')
    act(() => tooltip.hidePopover())
    measure.mockClear()

    await new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve())))
    expect(measure).not.toHaveBeenCalled()
    measure.mockRestore()
  })
})

describe('Tooltip data-component attributes', () => {
  it('renders Tooltip with data-component attribute', async () => {
    HTMLRender(<TooltipComponent />)
    const tooltip = page.getByText('Tooltip text')
    await expect.element(tooltip).toHaveAttribute('data-component', 'Tooltip')
  })

  it('renders Tooltip.KeybindingHintContainer with data-component attribute when keybindingHint is provided', () => {
    const {container} = HTMLRender(<TooltipComponent keybindingHint="Control+K" />)
    const keybindingHintContainer = container.querySelector('[data-component="Tooltip.KeybindingHintContainer"]')
    expect(keybindingHintContainer).toBeInTheDocument()
  })
})

describe('Tooltip forwarded ref', () => {
  it('forwards a ref object to the trigger element', () => {
    const ref = createRef<HTMLButtonElement>()
    HTMLRender(
      <Tooltip text="Tooltip text" ref={ref}>
        <Button>Button Text</Button>
      </Tooltip>,
    )
    expect(ref.current).toBeInstanceOf(HTMLButtonElement)
    expect(ref.current).toHaveTextContent('Button Text')
  })

  it('calls a callback ref with the trigger element', () => {
    const refCallback = vi.fn()
    HTMLRender(
      <Tooltip text="Tooltip text" ref={refCallback}>
        <Button>Button Text</Button>
      </Tooltip>,
    )
    const button = page.getByRole('button')
    expect(refCallback).toHaveBeenCalledWith(button.element())
  })

  it("preserves trigger element's own ref", () => {
    const buttonRefCallback = vi.fn()

    HTMLRender(
      <Tooltip text="Tooltip text">
        <Button ref={buttonRefCallback}>Button Text</Button>
      </Tooltip>,
    )

    const button = page.getByRole('button')
    expect(buttonRefCallback).toHaveBeenCalledWith(button.element())
  })

  it("merges trigger's own ref with tooltip ref", () => {
    const buttonRefCallback = vi.fn()
    const tooltipRefCallback = vi.fn()

    HTMLRender(
      <Tooltip text="Tooltip text" ref={tooltipRefCallback}>
        <Button ref={buttonRefCallback}>Button Text</Button>
      </Tooltip>,
    )

    const button = page.getByRole('button')
    expect(buttonRefCallback).toHaveBeenCalledWith(button.element())
    expect(tooltipRefCallback).toHaveBeenCalledWith(button.element())
  })

  it('warns without crashing when a custom trigger ref does not resolve to an HTML element', () => {
    withExpectedConsoleWarning(() => {
      HTMLRender(
        <Tooltip text="Tooltip text">
          <InvalidRefTrigger>Button Text</InvalidRefTrigger>
        </Tooltip>,
      )

      expect(() => fireEvent.focus(page.getByRole('button', {name: 'Button Text'}).element())).not.toThrow()
    })
  })
})

const isOpen = (el: Element) => el.matches(':popover-open')

describe('Tooltip parts', () => {
  implementsClassName(
    props => (
      <Tooltip.Root>
        <Tooltip.Trigger>Save</Tooltip.Trigger>
        <Tooltip.Popup {...props}>Save changes</Tooltip.Popup>
      </Tooltip.Root>
    ),
    classes.Tooltip,
  )

  it('handles hover, focus, pointer transfer, and Escape dismissal', async () => {
    HTMLRender(
      <Tooltip.Root>
        <Tooltip.Trigger>Save</Tooltip.Trigger>
        <Tooltip.Popup direction="n">Save changes</Tooltip.Popup>
      </Tooltip.Root>,
    )
    const trigger = page.getByRole('button', {name: 'Save'})
    const [el, popup] = [trigger.element(), page.getByText('Save changes').element()]
    expect(el).toHaveAttribute('type', 'button')
    expect(el).toHaveAttribute('data-component', 'Tooltip.Trigger')
    expect(el).toHaveAttribute('aria-describedby', popup.id)
    expect(popup).toHaveAttribute('data-component', 'Tooltip.Popup')
    expect(popup).toHaveAttribute('data-direction', 'n')
    expect(popup).toHaveAttribute('role', 'tooltip')
    expect(popup).toHaveAttribute('aria-hidden', 'true')

    await userEvent.tab()
    expect(el).toHaveAttribute('data-open', '')
    expect(isOpen(popup)).toBe(true)
    await userEvent.keyboard('{Escape}')
    expect(el).not.toHaveAttribute('data-open')
    expect(isOpen(popup)).toBe(false)
    expect(document.activeElement).toBe(el)
    fireEvent.mouseOver(el)
    await waitFor(() => expect(isOpen(popup)).toBe(true))
    act(() => {
      fireEvent.mouseLeave(el)
      fireEvent.mouseEnter(popup)
    })
    expect(isOpen(popup)).toBe(true)
    fireEvent.mouseLeave(popup)
    await waitFor(() => expect(isOpen(popup)).toBe(false))

    vi.useFakeTimers()
    try {
      fireEvent.mouseOver(el)
      fireEvent.keyDown(document, {key: 'Escape'})
      act(() => vi.advanceTimersByTime(100))
      expect(isOpen(popup)).toBe(false)
    } finally {
      vi.useRealTimers()
    }
  })

  it('tracks blank and async descendant content without dropping trigger focus', async () => {
    const asyncSetter = {set: (_value: string) => {}}
    function AsyncText() {
      const [value, setValue] = useState('')
      useEffect(() => {
        asyncSetter.set = setValue
      }, [])
      return <span>{value}</span>
    }
    const ui = (content: React.ReactNode, shortcut?: string) => (
      <Tooltip.Root>
        <Tooltip.Trigger>Save</Tooltip.Trigger>
        <Tooltip.Popup id="detail" keybindingHint={shortcut}>
          {content}
        </Tooltip.Popup>
      </Tooltip.Root>
    )
    const {rerender} = HTMLRender(ui('Extra info'))
    const trigger = page.getByRole('button', {name: 'Save', exact: true}).element()
    const popup = page.getByText('Extra info').element()
    await userEvent.tab()
    expect(isOpen(popup)).toBe(true)

    rerender(ui(<span>{' \t '}</span>, ''))
    expect(trigger).toHaveFocus()
    expect(trigger).not.toHaveAttribute('aria-describedby')
    expect(isOpen(popup)).toBe(false)
    vi.useFakeTimers()
    try {
      fireEvent.mouseOver(trigger)
      act(() => vi.advanceTimersByTime(50))
      expect(isOpen(popup)).toBe(false)
    } finally {
      vi.useRealTimers()
    }
    rerender(ui('', 'Control+S'))
    expect(trigger).toHaveAttribute('aria-describedby', 'detail')
    expect(trigger).toHaveFocus()

    rerender(ui(<AsyncText />))
    await waitFor(() => expect(trigger).not.toHaveAttribute('aria-describedby'))
    act(() => asyncSetter.set('Loaded async'))
    await waitFor(() => expect(trigger).toHaveAttribute('aria-describedby', 'detail'))
    act(() => asyncSetter.set('   '))
    await waitFor(() => expect(trigger).not.toHaveAttribute('aria-describedby'))
  })

  it('supports polymorphic as, element/function render, precedence, ref merging, and data-component', async () => {
    const aRef = createRef<HTMLAnchorElement>()
    const bRef = createRef<HTMLButtonElement>()
    const tRef = createRef<HTMLElement>()
    const pRef = createRef<HTMLElement>()
    const rpRef = createRef<HTMLDivElement>()
    const calls: string[] = []
    const onPartFocus = (e: React.FocusEvent<HTMLElement>) => {
      calls.push('part')
      e.preventDefault()
    }
    const mergedEl = (
      <Button ref={bRef} className="btn-cls" aria-describedby="ext" onFocus={() => calls.push('render')}>
        Merged
      </Button>
    )
    const overrideEl = (
      <div ref={rpRef} role="note" aria-hidden={false} style={{color: 'blue'}} title={undefined}>
        Override
      </div>
    )
    HTMLRender(
      <>
        <Tooltip.Root>
          <Tooltip.Trigger as="a" href="/docs" ref={aRef}>
            Docs
          </Tooltip.Trigger>
          <Tooltip.Popup as="div" direction="e">
            Docs hint
          </Tooltip.Popup>
        </Tooltip.Root>
        <Tooltip.Root onOpenChange={() => calls.push('primer')}>
          <div>
            <Tooltip.Trigger ref={tRef} className="trig-cls" onFocus={onPartFocus} render={mergedEl} />
          </div>
          <Tooltip.Popup ref={pRef} role="tooltip" style={{color: 'red', margin: 0}} title="P" render={overrideEl}>
            Replaced
          </Tooltip.Popup>
        </Tooltip.Root>
        <Tooltip.Root>
          <Tooltip.Trigger render={(p, s) => <button {...p} data-o={String(s.open)} type="button" aria-label="Fn" />} />
          <Tooltip.Popup direction="n" render={(p, s) => <div {...p} data-dir={s.direction} data-o={String(s.open)} />}>
            Fn hint
          </Tooltip.Popup>
        </Tooltip.Root>
      </>,
    )

    const merged = page.getByRole('button', {name: 'Merged'}).element()
    const override = page.getByText('Override').element()
    expect([aRef.current?.tagName, page.getByText('Docs hint').element().tagName]).toEqual(['A', 'DIV'])
    expect([tRef.current, bRef.current, pRef.current, rpRef.current]).toEqual([merged, merged, override, override])
    expect(merged).toHaveAttribute('data-component', 'Button')
    expect(merged.className).toMatch(/trig-cls.*btn-cls|btn-cls.*trig-cls/)
    expect(merged).toHaveAttribute('aria-describedby', 'ext')
    expect(override).toHaveAttribute('role', 'note')
    expect(override).toHaveAttribute('aria-hidden', 'false')
    expect(override).not.toHaveAttribute('title')
    expect([rpRef.current?.style.color, rpRef.current?.style.margin]).toEqual(['blue', '0px'])
    const fnPopup = page.getByText('Fn hint')
    await expect.element(fnPopup).toHaveAttribute('data-dir', 'n')
    await userEvent.tab()
    await userEvent.tab()
    expect(calls).toEqual(['primer', 'part'])
    await userEvent.tab()
    const fnBtn = page.getByRole('button', {name: 'Fn'})
    await expect.element(fnBtn).toHaveAttribute('data-component', 'Tooltip.Trigger')
    await expect.element(fnBtn).toHaveAttribute('data-o', 'true')
    await expect.element(fnPopup).toHaveAttribute('data-o', 'true')
  })

  it('deduplicates IconButton tooltip and preserves trigger focus when content becomes empty', async () => {
    const ui = (text: string) => (
      <div>
        <Tooltip.Root>
          <Tooltip.Trigger render={<IconButton icon={XIcon} aria-label="Close" />} />
          <Tooltip.Popup>{text}</Tooltip.Popup>
        </Tooltip.Root>
        <Tooltip text={text}>
          <IconButton icon={XIcon} aria-label="Dismiss" />
        </Tooltip>
      </div>
    )
    const {container, rerender} = HTMLRender(ui('Extra detail'))
    const closeBtn = page.getByRole('button', {name: 'Close', exact: true}).element()
    const dismissBtn = page.getByRole('button', {name: 'Dismiss', exact: true}).element()
    expect(container.querySelectorAll('button')).toHaveLength(2)
    expect(container.querySelectorAll('[data-component="Tooltip"]')).toHaveLength(1)
    expect(closeBtn).toHaveAttribute(
      'aria-describedby',
      container.querySelector('[data-component="Tooltip.Popup"]')!.id,
    )

    await userEvent.tab()
    await userEvent.tab()
    expect(dismissBtn).toHaveFocus()
    rerender(ui(' '))
    expect(dismissBtn).toHaveFocus()
    expect(container.querySelectorAll('[data-component="Tooltip"]')).toHaveLength(1)
    expect(dismissBtn).not.toHaveAttribute('aria-describedby')
    expect(closeBtn).not.toHaveAttribute('aria-describedby')
  })

  it('supports controlled open, defaultOpen, onOpenChange cancel(), disabled, and light-dismiss', async () => {
    const changes: Array<{open: boolean; reason: TooltipOpenChange['reason']; hasCancel: boolean}> = []
    let blockOpen = true
    const controlledSetter = {set: (_open: boolean) => {}}
    function Harness() {
      const [menuOpen, setMenuOpen] = useState(false)
      const [controlledOpen, updateControlledOpen] = useState(false)
      useEffect(() => {
        controlledSetter.set = updateControlledOpen
      }, [])
      return (
        <div style={{display: 'flex', gap: 160}}>
          <button type="button">Before</button>
          <Tooltip.Root
            disabled={menuOpen}
            onOpenChange={c => {
              changes.push({open: c.open, reason: c.reason, hasCancel: 'cancel' in c})
              if (blockOpen && c.open) c.cancel()
            }}
          >
            <ActionMenu open={menuOpen} onOpenChange={setMenuOpen}>
              <ActionMenu.Anchor>
                <Tooltip.Trigger render={<Button>More actions</Button>} />
              </ActionMenu.Anchor>
              <ActionMenu.Overlay>
                <ActionList>
                  <ActionList.Item>Preview draft</ActionList.Item>
                </ActionList>
              </ActionMenu.Overlay>
            </ActionMenu>
            <Tooltip.Popup>More draft actions</Tooltip.Popup>
          </Tooltip.Root>
          <Tooltip text="Checking mergeability" direction="se">
            <div role="group">
              <Button>Merge when ready</Button>
              <Button>Select merge method</Button>
            </div>
          </Tooltip>
          <Tooltip.Root defaultOpen>
            <Tooltip.Trigger>Initially open</Tooltip.Trigger>
            <Tooltip.Popup>Initial hint</Tooltip.Popup>
          </Tooltip.Root>
          <Tooltip.Root
            open={controlledOpen}
            onOpenChange={c => changes.push({open: c.open, reason: c.reason, hasCancel: 'cancel' in c})}
          >
            <Tooltip.Trigger>Controlled</Tooltip.Trigger>
            <Tooltip.Popup>Controlled hint</Tooltip.Popup>
          </Tooltip.Root>
        </div>
      )
    }
    HTMLRender(<Harness />)
    const initialPopup = page.getByText('Initial hint').element()
    const controlledPopup = page.getByText('Controlled hint').element()
    expect(isOpen(initialPopup)).toBe(true)
    expect(isOpen(controlledPopup)).toBe(false)
    act(() => controlledSetter.set(true))
    expect(isOpen(controlledPopup)).toBe(true)
    expect(isOpen(initialPopup)).toBe(false)
    await userEvent.keyboard('{Escape}')
    expect(isOpen(controlledPopup)).toBe(true)
    expect(changes).toContainEqual({open: false, reason: 'escape', hasCancel: true})
    act(() => controlledSetter.set(false))
    expect(isOpen(controlledPopup)).toBe(false)
    changes.length = 0

    const menuBtn = page.getByRole('button', {name: 'More actions'})
    const menuPopup = page.getByText('More draft actions').element()
    await userEvent.tab()
    await userEvent.tab()
    expect(changes).toEqual([{open: true, reason: 'trigger-focus', hasCancel: true}])
    expect(isOpen(menuPopup)).toBe(false)
    blockOpen = false
    await userEvent.tab({shift: true})
    await userEvent.tab()
    expect(isOpen(menuPopup)).toBe(true)
    await userEvent.keyboard('{Escape}')
    expect(changes.at(-1)).toEqual({open: false, reason: 'escape', hasCancel: true})
    await userEvent.tab({shift: true})
    await userEvent.tab()
    expect(isOpen(menuPopup)).toBe(true)
    await userEvent.keyboard('{Enter}')
    await expect.element(page.getByRole('menuitem', {name: 'Preview draft'})).toBeVisible()
    await waitFor(() => expect(isOpen(menuPopup)).toBe(false))
    expect(changes.at(-1)).toEqual({open: false, reason: 'disabled', hasCancel: false})
    await userEvent.keyboard('{Escape}')

    const primaryMergeBtn = page.getByRole('button', {name: 'Merge when ready'})
    const secondaryMergeBtn = page.getByRole('button', {name: 'Select merge method'})
    const groupPopup = page.getByText('Checking mergeability').element()
    await userEvent.hover(primaryMergeBtn)
    await waitFor(() => expect(isOpen(groupPopup)).toBe(true))
    await userEvent.click(primaryMergeBtn)
    expect(isOpen(groupPopup)).toBe(false)
    await userEvent.hover(secondaryMergeBtn)
    await waitFor(() => expect(isOpen(groupPopup)).toBe(true))

    fireEvent.mouseOver(menuBtn.element())
    await waitFor(() => expect(isOpen(menuPopup)).toBe(true))
    await userEvent.click(menuBtn)
    expect(changes).toContainEqual({open: false, reason: 'light-dismiss', hasCancel: false})
  })

  it('rejects invalid render targets and warns on interactive popup content', () => {
    const badRender = {render: 'invalid'} as unknown as Record<string, unknown>
    const mount = (el: React.ReactElement) => HTMLRender(<Tooltip.Root>{el}</Tooltip.Root>)
    withExpectedConsoleError(() => {
      expect(() => mount(<Tooltip.Trigger {...badRender} />)).toThrow(
        'Tooltip.Trigger `render` must be a React element or a render function.',
      )
      expect(() => mount(<Tooltip.Popup {...badRender} />)).toThrow(
        'Tooltip.Popup `render` must be a React element or a render function.',
      )
    })
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {})
    try {
      mount(
        <>
          <Tooltip.Trigger>Info</Tooltip.Trigger>
          <Tooltip.Popup>
            <a href="https://example.com">docs</a>
          </Tooltip.Popup>
        </>,
      )
      expect(warnSpy).toHaveBeenCalledWith('Warning:', expect.stringContaining('must not contain interactive elements'))
    } finally {
      warnSpy.mockRestore()
    }
  })
})
