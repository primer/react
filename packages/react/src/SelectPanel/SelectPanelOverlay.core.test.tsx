import React from 'react'
import {render} from '@testing-library/react'
import {describe, expect, it, vi} from 'vitest'
import {page, userEvent} from 'vitest/browser'
import {FeatureFlags} from '../FeatureFlags'
import {implementsClassName} from '../utils/testing'
import {SelectPanel} from './SelectPanel'
import type {SelectPanelOpenChange} from './useSelectPanel'

describe('ordinary SelectPanel overlay', () => {
  it('uses direct labels ahead of an automatic title and respects nested overrides', async () => {
    const picker = (overlayProps?: {'aria-label'?: string}) => (
      <SelectPanel.Root defaultOpen>
        <SelectPanel.Overlay aria-label="Direct label" overlayProps={overlayProps}>
          <SelectPanel.Title>Title</SelectPanel.Title>
          <SelectPanel.CloseButton />
        </SelectPanel.Overlay>
      </SelectPanel.Root>
    )
    const {rerender} = render(picker())
    await expect
      .element(page.getByRole('dialog', {name: 'Direct label', exact: true}))
      .not.toHaveAttribute('aria-labelledby')
    rerender(picker({'aria-label': 'Nested label'}))
    await expect
      .element(page.getByRole('dialog', {name: 'Nested label', exact: true}))
      .not.toHaveAttribute('aria-labelledby')
    rerender(picker({'aria-label': undefined}))
    await expect.element(page.getByRole('dialog', {name: 'Title', exact: true})).toHaveAttribute('aria-labelledby')
  })

  it('forwards click events from renderAnchor and allows cancelling the request', async () => {
    await page.viewport(1200, 800)
    const onOpenChange = vi.fn<(change: SelectPanelOpenChange) => void>(change => {
      if (change.open) change.cancel()
    })
    render(
      <SelectPanel.Root onOpenChange={onOpenChange}>
        <SelectPanel.Overlay
          aria-label="Options"
          renderAnchor={props => (
            <button type="button" {...props}>
              Custom anchor
            </button>
          )}
        />
      </SelectPanel.Root>,
    )
    await userEvent.click(page.getByRole('button', {name: 'Custom anchor', exact: true}))
    expect(onOpenChange).toHaveBeenCalledWith(
      expect.objectContaining({open: true, reason: 'toggle-popover', event: expect.objectContaining({type: 'click'})}),
    )
    await expect.element(page.getByRole('dialog', {name: 'Options', exact: true})).not.toBeInTheDocument()
    onOpenChange.mockImplementation(() => {})
    await userEvent.click(page.getByRole('button', {name: 'Custom anchor', exact: true}))
    await userEvent.click(page.getByRole('button', {name: 'Custom anchor', exact: true}))
    expect(onOpenChange).toHaveBeenLastCalledWith(
      expect.objectContaining({open: false, reason: 'toggle-popover', event: expect.objectContaining({type: 'click'})}),
    )
  })

  it('forwards events from the inherited responsive close control', async () => {
    await page.viewport(400, 800)
    const onOpenChange = vi.fn()
    render(
      <SelectPanel.Root defaultOpen onOpenChange={onOpenChange}>
        <SelectPanel.Overlay aria-label="Options" displayCloseButton />
      </SelectPanel.Root>,
    )
    await userEvent.click(page.getByRole('button', {name: 'Close', exact: true}))
    expect(onOpenChange).toHaveBeenCalledWith(
      expect.objectContaining({open: false, reason: 'close', event: expect.objectContaining({type: 'click'})}),
    )
  })

  implementsClassName(({className}) => (
    <SelectPanel.Root defaultOpen>
      <SelectPanel.Trigger>Open options</SelectPanel.Trigger>
      <SelectPanel.Overlay className={className} overlayProps={{'aria-label': 'Options'}}>
        <SelectPanel.CloseButton />
      </SelectPanel.Overlay>
    </SelectPanel.Root>
  ))

  it('distinguishes trigger dismissal from an outside click without activating the outside control', async () => {
    await page.viewport(1200, 800)
    const onOpenChange = vi.fn()
    const onOutsideClick = vi.fn()
    const ignoredRef = React.createRef<HTMLButtonElement>()
    render(
      <>
        <SelectPanel.Root onOpenChange={onOpenChange}>
          <SelectPanel.Trigger>Open options</SelectPanel.Trigger>
          <SelectPanel.Overlay overlayProps={{'aria-label': 'Options', ignoreClickRefs: [ignoredRef]}}>
            <SelectPanel.CloseButton />
          </SelectPanel.Overlay>
        </SelectPanel.Root>
        <button type="button" ref={ignoredRef} style={{position: 'fixed', bottom: 0, left: 0}}>
          Ignored action
        </button>
        <button type="button" style={{position: 'fixed', bottom: 0, right: 0}} onClick={onOutsideClick}>
          Outside action
        </button>
      </>,
    )
    const trigger = page.getByRole('button', {name: 'Open options', exact: true})
    const dialog = page.getByRole('dialog', {name: 'Options', exact: true})
    await userEvent.click(trigger)
    await expect.element(dialog).toBeVisible()
    await userEvent.click(page.getByRole('button', {name: 'Ignored action', exact: true}))
    expect(onOpenChange).toHaveBeenLastCalledWith(expect.objectContaining({open: true, reason: 'toggle-popover'}))
    await userEvent.click(trigger)
    expect(onOpenChange).toHaveBeenLastCalledWith(expect.objectContaining({open: false, reason: 'toggle-popover'}))

    await userEvent.click(trigger)
    await expect.element(dialog).toBeVisible()
    const outside = page.getByRole('button', {name: 'Outside action', exact: true})
    await userEvent.click(outside)
    expect(onOpenChange).toHaveBeenLastCalledWith(expect.objectContaining({open: false, reason: 'outside-press'}))
    expect(onOutsideClick).not.toHaveBeenCalled()
    await userEvent.click(outside)
    expect(onOutsideClick).toHaveBeenCalledOnce()
  })

  it('clears the active descendant when filtering hides the last visible option', async () => {
    const picker = (hidden: boolean) => (
      <SelectPanel.Root>
        <SelectPanel.SearchInput aria-label="Filter options" />
        <SelectPanel.List aria-label="Options">
          <SelectPanel.Item value="a" style={hidden ? {display: 'none'} : undefined}>
            Alpha
          </SelectPanel.Item>
        </SelectPanel.List>
      </SelectPanel.Root>
    )
    const {rerender} = render(picker(false))
    const input = page.getByRole('combobox', {name: 'Filter options', exact: true})
    await userEvent.click(input)
    await expect
      .element(input)
      .toHaveAttribute('aria-activedescendant', page.getByRole('option', {name: 'Alpha', exact: true}).element().id)
    rerender(picker(true))
    await expect.element(input).not.toHaveAttribute('aria-activedescendant')
    await userEvent.keyboard('{ArrowDown}')
    expect(input.element()).not.toHaveAttribute('aria-activedescendant')
  })

  it.each([undefined, 'custom-panel'])('links the trigger to the native popover with id %s', async id => {
    await page.viewport(1200, 800)
    render(
      <FeatureFlags flags={{primer_react_css_anchor_positioning: true}}>
        <SelectPanel.Root>
          <SelectPanel.Trigger>Open popover</SelectPanel.Trigger>
          <SelectPanel.Overlay renderAs="popover" overlayProps={{id, 'aria-label': 'Popover options'}}>
            <SelectPanel.CloseButton />
          </SelectPanel.Overlay>
        </SelectPanel.Root>
      </FeatureFlags>,
    )
    const trigger = page.getByRole('button', {name: 'Open popover', exact: true})
    await userEvent.click(trigger)
    const dialog = page.getByRole('dialog', {name: 'Popover options', exact: true})
    await expect.element(dialog).toHaveAttribute('popover', 'manual')
    const panelId = dialog.element().id
    expect(panelId).not.toBe('')
    if (id) expect(panelId).toBe(id)
    expect(trigger.element()).toHaveAttribute('aria-controls', panelId)
  })

  it.each(['active-descendant', 'roving'] as const)('skips CSS-hidden options with %s focus', async focusStrategy => {
    render(
      <SelectPanel.Root focusStrategy={focusStrategy}>
        <SelectPanel.SearchInput aria-label="Filter options" />
        <SelectPanel.List aria-label="Options">
          <SelectPanel.Item value="a">Alpha</SelectPanel.Item>
          <SelectPanel.Item value="b" style={{display: 'none'}}>
            Bravo
          </SelectPanel.Item>
          <SelectPanel.Item value="c">Charlie</SelectPanel.Item>
        </SelectPanel.List>
      </SelectPanel.Root>,
    )
    const roving = focusStrategy === 'roving'
    const input = page.getByRole(roving ? 'textbox' : 'combobox', {name: 'Filter options', exact: true})
    const alpha = page.getByRole('option', {name: 'Alpha', exact: true})
    const charlie = page.getByRole('option', {name: 'Charlie', exact: true})
    await userEvent.click(input)
    if (roving) {
      await userEvent.keyboard('{ArrowDown}')
      await expect.element(alpha).toHaveFocus()
    } else {
      await expect.element(input).toHaveAttribute('aria-activedescendant', alpha.element().id)
    }
    await userEvent.keyboard('{ArrowDown}')
    if (roving) await expect.element(charlie).toHaveFocus()
    else await expect.element(input).toHaveAttribute('aria-activedescendant', charlie.element().id)
  })

  it.each(['anchored', 'modal'] as const)(
    'supports regular %s positioning without changing body overflow',
    async variant => {
      await page.viewport(1200, 800)
      const previousOverflow = document.body.style.overflow
      const {unmount} = render(
        <SelectPanel.Root>
          <SelectPanel.Trigger>Open overlay</SelectPanel.Trigger>
          <SelectPanel.Overlay variant={{regular: variant}} overlayProps={{'aria-label': 'Options'}}>
            <SelectPanel.CloseButton />
            <SelectPanel.List aria-label="Items">
              <SelectPanel.Item value={1}>One</SelectPanel.Item>
            </SelectPanel.List>
          </SelectPanel.Overlay>
        </SelectPanel.Root>,
      )
      await userEvent.click(page.getByRole('button', {name: 'Open overlay', exact: true}))
      const dialog = page.getByRole('dialog', {name: 'Options', exact: true})
      await expect.element(dialog).toHaveAttribute('data-variant', variant)
      expect(document.body.style.overflow).toBe(previousOverflow)
      await userEvent.keyboard('{Escape}')
      await expect.element(page.getByRole('button', {name: 'Open overlay', exact: true})).toHaveFocus()
      expect(document.body.style.overflow).toBe(previousOverflow)
      unmount()
      expect(document.body.style.overflow).toBe(previousOverflow)
    },
  )

  it.each(['anchored', 'fullscreen', 'bottom-sheet'] as const)('supports narrow %s positioning', async narrow => {
    await page.viewport(390, 844)
    const previousOverflow = document.body.style.overflow
    const {unmount} = render(
      <SelectPanel.Root defaultOpen>
        <SelectPanel.Trigger>Responsive picker</SelectPanel.Trigger>
        <SelectPanel.Overlay variant={{narrow}} overlayProps={{'aria-label': 'Responsive options'}}>
          <SelectPanel.CloseButton />
        </SelectPanel.Overlay>
      </SelectPanel.Root>,
    )
    await expect
      .element(page.getByRole('dialog', {name: 'Responsive options', exact: true}))
      .toHaveAttribute('data-variant', narrow)
    expect(document.body.style.overflow).toBe(previousOverflow)
    unmount()
    expect(document.body.style.overflow).toBe(previousOverflow)
  })

  it.each(['scroll', 'hidden'])('preserves externally managed body overflow: %s', async overflow => {
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = overflow
    try {
      const {unmount} = render(
        <SelectPanel.Root>
          <SelectPanel.Trigger>Open overlay</SelectPanel.Trigger>
          <SelectPanel.Overlay overlayProps={{'aria-label': 'Options'}}>
            <SelectPanel.CloseButton />
          </SelectPanel.Overlay>
        </SelectPanel.Root>,
      )
      await userEvent.click(page.getByRole('button', {name: 'Open overlay', exact: true}))
      await expect.element(page.getByRole('dialog', {name: 'Options', exact: true})).toBeVisible()
      expect(document.body.style.overflow).toBe(overflow)
      await userEvent.click(page.getByRole('button', {name: 'Close', exact: true}))
      await expect.element(page.getByRole('dialog', {name: 'Options', exact: true})).not.toBeInTheDocument()
      expect(document.body.style.overflow).toBe(overflow)
      unmount()
      expect(document.body.style.overflow).toBe(overflow)
    } finally {
      document.body.style.overflow = previousOverflow
    }
  })

  it('keeps a controlled panel open when a close request is rejected', async () => {
    const onOpenChange = vi.fn()
    render(
      <SelectPanel.Root open onOpenChange={onOpenChange}>
        <SelectPanel.Trigger>Controlled picker</SelectPanel.Trigger>
        <SelectPanel.Overlay overlayProps={{'aria-label': 'Controlled options'}}>
          <SelectPanel.CloseButton />
          <SelectPanel.List aria-label="Items">
            <SelectPanel.Item value={1}>One</SelectPanel.Item>
          </SelectPanel.List>
        </SelectPanel.Overlay>
      </SelectPanel.Root>,
    )
    await expect.element(page.getByRole('dialog', {name: 'Controlled options', exact: true})).toBeVisible()
    await userEvent.click(page.getByRole('button', {name: 'Close', exact: true}))
    expect(onOpenChange).toHaveBeenCalledWith(expect.objectContaining({open: false, reason: 'close'}))
    await expect.element(page.getByRole('dialog', {name: 'Controlled options', exact: true})).toBeVisible()
  })

  it('warns for an unnamed open panel, including an empty aria-label', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    render(
      <SelectPanel.Root defaultOpen>
        <SelectPanel.Trigger>Unnamed picker</SelectPanel.Trigger>
        <SelectPanel.Overlay overlayProps={{'aria-label': ''}}>
          <SelectPanel.CloseButton />
        </SelectPanel.Overlay>
      </SelectPanel.Root>,
    )
    await expect.poll(() => warn.mock.calls.length).toBeGreaterThan(0)
    expect(warn).toHaveBeenCalledWith('Warning:', expect.stringContaining('No accessible name'))
    warn.mockRestore()
  })
})
