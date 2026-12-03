import {page, userEvent} from 'vitest/browser'
import type React from 'react'
import {createRef, useState} from 'react'
import {describe, expect, it, vi} from 'vitest'
import {act, fireEvent, render as HTMLRender, waitFor} from '@testing-library/react'
import {XIcon} from '@primer/octicons-react'
import {ActionList} from '../../ActionList'
import {ActionMenu} from '../../ActionMenu'
import {Button, IconButton} from '../../Button'
import {Tooltip, type TooltipOpenChange} from '../Tooltip'
import {withExpectedConsoleError} from '../../utils/testing'

const isOpen = (el: Element) => el.matches(':popover-open')

describe('Tooltip parts composition', () => {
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
    await userEvent.hover(trigger)
    await waitFor(() => expect(isOpen(popup)).toBe(true))
    act(() => {
      fireEvent.mouseLeave(el)
      fireEvent.mouseEnter(popup)
    })
    expect(isOpen(popup)).toBe(true)
    fireEvent.mouseLeave(popup)
    await waitFor(() => expect(isOpen(popup)).toBe(false))
  })

  it('closes for blank content without dropping trigger focus or external ARIA', async () => {
    const ui = (content: React.ReactNode, shortcut?: string) => (
      <Tooltip.Root>
        <Tooltip.Trigger aria-describedby="ext">Save</Tooltip.Trigger>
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
    expect(trigger).toHaveAttribute('aria-describedby', 'ext')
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
    expect(trigger).toHaveAttribute('aria-describedby', 'ext detail')
    expect(trigger).toHaveFocus()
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
    expect(merged).toHaveAttribute('aria-describedby', `ext ${override.id}`)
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
    expect(fnBtn.element()).not.toHaveAttribute('data-component')
    await expect.element(fnBtn).toHaveAttribute('data-o', 'true')
    await expect.element(fnPopup).toHaveAttribute('data-o', 'true')
  })

  it('deduplicates IconButton tooltip only when an external popup has content', () => {
    const ui = (text: string) => (
      <Tooltip.Root>
        <Tooltip.Trigger render={<IconButton icon={XIcon} aria-label="Close" />} />
        <Tooltip.Popup>{text}</Tooltip.Popup>
      </Tooltip.Root>
    )
    const {container, rerender} = HTMLRender(ui('Close dialog'))
    const button = container.querySelector('button')!
    expect(container.querySelectorAll('button')).toHaveLength(1)
    expect(container.querySelector('[data-component="Tooltip"]')).toBeNull()
    expect(button).toHaveAttribute('data-component', 'IconButton')
    expect(button.getAttribute('aria-describedby')).toContain(
      container.querySelector('[data-component="Tooltip.Popup"]')!.id,
    )
    rerender(ui(' '))
    expect(page.getByRole('button', {name: 'Close', exact: true}).element()).toHaveAttribute('aria-labelledby')
  })

  it('supports onOpenChange cancel(), disabled, and ActionMenu coordination', async () => {
    const changes: Array<Pick<TooltipOpenChange, 'open' | 'reason'>> = []
    let blockOpen = true
    function Harness() {
      const [menuOpen, setMenuOpen] = useState(false)
      return (
        <div>
          <button type="button">Before</button>
          <Tooltip.Root
            disabled={menuOpen}
            onOpenChange={c => {
              changes.push({open: c.open, reason: c.reason})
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
        </div>
      )
    }
    HTMLRender(<Harness />)
    const menuBtn = page.getByRole('button', {name: 'More actions'})
    const menuPopup = page.getByText('More draft actions').element()
    await userEvent.tab()
    await userEvent.tab()
    expect(changes).toEqual([{open: true, reason: 'trigger-focus'}])
    expect(isOpen(menuPopup)).toBe(false)
    blockOpen = false
    await userEvent.tab({shift: true})
    await userEvent.tab()
    expect(isOpen(menuPopup)).toBe(true)
    await userEvent.keyboard('{Escape}')
    expect(changes.at(-1)).toEqual({open: false, reason: 'escape-key'})
    await userEvent.hover(menuBtn)
    await waitFor(() => expect(isOpen(menuPopup)).toBe(true))
    await userEvent.click(menuBtn)
    await expect.element(page.getByRole('menuitem', {name: 'Preview draft'})).toBeVisible()
    await waitFor(() => expect(isOpen(menuPopup)).toBe(false))
    expect(changes.at(-1)).toEqual({open: false, reason: 'disabled'})
  })

  it('throws on conflicting as+render props and warns on interactive popup content', () => {
    const badTrigger = {as: 'a', render: <button type="button">X</button>} as Record<string, unknown>
    const badPopup = {as: 'div', render: <span>X</span>} as Record<string, unknown>
    const mount = (el: React.ReactElement) => HTMLRender(<Tooltip.Root>{el}</Tooltip.Root>)
    withExpectedConsoleError(() => {
      expect(() => mount(<Tooltip.Trigger {...badTrigger} />)).toThrow('Tooltip.Trigger cannot use both')
      expect(() => mount(<Tooltip.Popup {...badPopup} />)).toThrow('Tooltip.Popup cannot use both')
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

void (() => [
  <Tooltip.Trigger key="b" as={Button} variant="primary" ref={createRef<HTMLButtonElement>()}>
    Save
  </Tooltip.Trigger>,
  // @ts-expect-error Tooltip.Trigger cannot combine `as` and `render`
  <Tooltip.Trigger key="d" as="a" render={<button type="button">X</button>} />,
  // @ts-expect-error Tooltip.Popup cannot combine `as` and `render`
  <Tooltip.Popup key="e" as="div" render={<span>X</span>} />,
])
