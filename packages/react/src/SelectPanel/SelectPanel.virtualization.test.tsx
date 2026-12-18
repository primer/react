import React from 'react'
import {act, render} from '@testing-library/react'
import {describe, expect, it, vi} from 'vitest'
import {page, userEvent} from 'vitest/browser'
import {BaseStyles, SelectPanel, type SelectPanelRootProps, type SelectPanelVirtualItem} from '..'
import {MeasuredRefList, RefSelectorExample} from './virtualization/RefSelectorExample'
import {implementsClassName} from '../utils/testing'
import axe from 'axe-core'

const items = Array.from({length: 40}, (_, value) => ({value, disabled: value === 39}))
const search = () => page.getByRole('combobox', {name: 'Find', exact: true})
const row = (value: string | number, collection = 'branches') =>
  page.getByRole('option', {name: `${collection} ${typeof value} ${value}`, exact: true})

function DelayedPicker({
  collection = 'branches',
  options = items,
  release = false,
  mountedValues = [],
  onRequestVisible = () => {},
  onItemRef,
  ...props
}: SelectPanelRootProps & {
  collection?: string
  options?: readonly SelectPanelVirtualItem[]
  release?: boolean
  mountedValues?: readonly (string | number)[]
  onRequestVisible?: (request: {value: string | number}) => void
  onItemRef?: (value: string | number, node: HTMLLIElement | null) => void
}) {
  return (
    <BaseStyles>
      <SelectPanel.Root defaultOpen {...props}>
        <SelectPanel.SearchInput aria-label="Find" />
        <button type="button">Elsewhere</button>
        <SelectPanel.List
          key={collection}
          aria-label={collection}
          virtualization={{
            items: options,
            onRequestVisible,
            getPageValue: ({direction}) => options[direction === 'next' ? options.length - 1 : 0].value,
          }}
        >
          {({activeValue, pendingValue}) =>
            options
              .filter(
                (item, index) =>
                  index < 2 ||
                  mountedValues.some(value => Object.is(value, item.value)) ||
                  Object.is(item.value, activeValue) ||
                  (release && Object.is(item.value, pendingValue)),
              )
              .map(item => (
                <SelectPanel.Item
                  key={`${typeof item.value}:${item.value}`}
                  value={item.value}
                  ref={onItemRef ? node => onItemRef(item.value, node) : undefined}
                >
                  {collection} {typeof item.value} {item.value}
                </SelectPanel.Item>
              ))
          }
        </SelectPanel.List>
      </SelectPanel.Root>
    </BaseStyles>
  )
}

function expectDescendant(input: Element, option: Element) {
  expect(input).toHaveFocus()
  expect(input).toHaveAttribute('aria-activedescendant', option.id)
  expect(document.getElementById(option.id)).toBe(option)
  expect(option.closest('[role="listbox"]')?.id).toBe(input.getAttribute('aria-controls'))
}

describe('SelectPanel public virtualization', () => {
  implementsClassName(({className}) => (
    <SelectPanel.Root defaultOpen>
      <SelectPanel.List
        className={className}
        virtualization={{items: [], onRequestVisible: () => {}, getPageValue: ({value}) => value}}
      >
        {() => null}
      </SelectPanel.List>
    </SelectPanel.Root>
  ))

  it.each(['active-descendant', 'roving'] as const)(
    '%s waits for the mounted destination and activates it once, not the previous row',
    async focusStrategy => {
      const onSelectedChange = vi.fn()
      const onRequestVisible = vi.fn()
      const props = {focusStrategy, onSelectedChange, onRequestVisible}
      const {rerender} = render(<DelayedPicker {...props} />)
      const input = page.getByRole(focusStrategy === 'roving' ? 'textbox' : 'combobox', {name: 'Find'})
      await userEvent.click(input)
      if (focusStrategy === 'roving') await userEvent.keyboard('{ArrowDown}')
      await userEvent.keyboard('{End}{Enter}')
      expect(onRequestVisible).toHaveBeenLastCalledWith({value: 38})
      expect(onSelectedChange).not.toHaveBeenCalled()
      if (focusStrategy === 'roving') expect(row(0).element()).toHaveFocus()
      else expectDescendant(input.element(), row(0).element())
      rerender(<DelayedPicker {...props} release />)
      await expect.element(row(38)).toHaveAttribute('aria-selected', 'true')
      expect(onSelectedChange).toHaveBeenCalledExactlyOnceWith([38])
      if (focusStrategy === 'roving') expect(row(38).element()).toHaveFocus()
      else expectDescendant(input.element(), row(38).element())
      expect(row(38).element()).toHaveAttribute('aria-posinset', '39')
      expect(row(38).element()).toHaveAttribute('aria-setsize', '40')
    },
  )

  it('only completes the latest navigation, including queued activation', async () => {
    const onSelectedChange = vi.fn()
    const {rerender} = render(<DelayedPicker onSelectedChange={onSelectedChange} />)
    await userEvent.click(search())
    await userEvent.keyboard('{End}{Enter}{Home}')
    rerender(<DelayedPicker onSelectedChange={onSelectedChange} release />)
    expectDescendant(search().element(), row(0).element())
    expect(onSelectedChange).not.toHaveBeenCalled()
    await userEvent.keyboard('{End}{ArrowUp}{Enter}')
    await expect.element(row(37)).toHaveAttribute('aria-selected', 'true')
    expect(onSelectedChange).toHaveBeenCalledExactlyOnceWith([37])
  })

  it.each(['active-descendant', 'roving'] as const)(
    '%s cancels old tab requests even when both lists reuse the same values',
    async focusStrategy => {
      const onSelectedChange = vi.fn()
      const props = {focusStrategy, onSelectedChange}
      const {rerender} = render(<DelayedPicker {...props} />)
      await userEvent.click(page.getByRole(focusStrategy === 'roving' ? 'textbox' : 'combobox', {name: 'Find'}))
      if (focusStrategy === 'roving') await userEvent.keyboard('{ArrowDown}')
      await userEvent.keyboard('{End}{Enter}')
      await userEvent.click(page.getByRole('button', {name: 'Elsewhere'}))
      rerender(<DelayedPicker {...props} collection="tags" />)
      // Releasing the old window is explicit, rather than a timer or scroll race.
      rerender(<DelayedPicker {...props} collection="tags" release mountedValues={[38]} />)
      expect(page.getByRole('button', {name: 'Elsewhere'}).element()).toHaveFocus()
      expect(onSelectedChange).not.toHaveBeenCalled()
      const input = page.getByRole(focusStrategy === 'roving' ? 'textbox' : 'combobox', {name: 'Find'})
      expect(input.element()).not.toHaveAttribute('aria-activedescendant')
      await userEvent.click(input)
      if (focusStrategy === 'roving') await userEvent.keyboard('{ArrowDown}')
      await userEvent.keyboard('{End}{Enter}')
      await expect.element(row(38, 'tags')).toHaveAttribute('aria-selected', 'true')
      expect(onSelectedChange).toHaveBeenCalledExactlyOnceWith([38])
    },
  )

  it('scopes delayed requests to the replaced list even when shared search keeps focus', async () => {
    const onSelectedChange = vi.fn()
    const {rerender} = render(<DelayedPicker onSelectedChange={onSelectedChange} />)
    await userEvent.click(search())
    await userEvent.keyboard('{End}{Enter}')
    rerender(<DelayedPicker collection="tags" onSelectedChange={onSelectedChange} />)
    expectDescendant(search().element(), row(0, 'tags').element())
    rerender(<DelayedPicker collection="tags" onSelectedChange={onSelectedChange} mountedValues={[38]} />)
    expectDescendant(search().element(), row(0, 'tags').element())
    expect(onSelectedChange).not.toHaveBeenCalled()
  })

  it('retains roving focus when an arrow crosses the mounted window', async () => {
    const {rerender} = render(<DelayedPicker focusStrategy="roving" />)
    await userEvent.click(page.getByRole('textbox', {name: 'Find'}))
    await userEvent.keyboard('{ArrowDown}{ArrowDown}{ArrowDown}')
    expect(row(1).element()).toHaveFocus()
    expect(document.activeElement).not.toBe(document.body)
    rerender(<DelayedPicker focusStrategy="roving" release />)
    await expect.element(row(2)).toHaveFocus()
  })

  it('cancels pending roving activation after explicit blur with changing item refs', async () => {
    const onSelectedChange = vi.fn()
    const onItemRef = vi.fn()
    const props = {focusStrategy: 'roving' as const, onSelectedChange, onItemRef}
    const {rerender} = render(<DelayedPicker {...props} />)
    await userEvent.click(page.getByRole('textbox', {name: 'Find'}))
    await userEvent.keyboard('{ArrowDown}{End}{Enter}')
    expect(row(0).element()).toHaveFocus()
    expect(onSelectedChange).not.toHaveBeenCalled()
    // eslint-disable-next-line github/no-blur -- Ref replacement must not misclassify explicit blur as row removal.
    act(() => row(0).element().blur())
    rerender(<DelayedPicker {...props} release mountedValues={[38]} />)
    await expect.element(row(38)).toBeInTheDocument()
    expect(document.body).toHaveFocus()
    expect(onSelectedChange).not.toHaveBeenCalled()
    expect(row(38).element()).toHaveAttribute('aria-selected', 'false')
  })

  it('keeps the active roving option in the tab order alongside search', async () => {
    render(<DelayedPicker focusStrategy="roving" release />)
    const input = page.getByRole('textbox', {name: 'Find'})
    await userEvent.click(input)
    await userEvent.keyboard('{ArrowDown}{ArrowDown}')
    expect(row(1).element()).toHaveFocus()
    expect(row(1).element()).toHaveAttribute('tabindex', '0')
    expect(row(0).element()).toHaveAttribute('tabindex', '-1')
    await userEvent.click(page.getByRole('button', {name: 'Elsewhere'}))
    await userEvent.tab()
    expect(row(1).element()).toHaveFocus()
    expect(input.element()).not.toHaveAttribute('aria-activedescendant')
  })

  it.each([false, true])('repairs disabled roving focus (all options disabled: %s)', async allDisabled => {
    const {rerender} = render(<DelayedPicker focusStrategy="roving" release />)
    const input = page.getByRole('textbox', {name: 'Find'})
    await userEvent.click(input)
    await userEvent.keyboard('{ArrowDown}{ArrowDown}')
    expect(row(1).element()).toHaveFocus()
    const options = items.map(item => ({...item, disabled: allDisabled || item.value === 1 || item.disabled}))
    rerender(<DelayedPicker focusStrategy="roving" options={options} release />)
    expect(row(1).element()).toHaveAttribute('aria-disabled', 'true')
    expect(row(1).element()).not.toHaveFocus()
    if (allDisabled) expect(input.element()).toHaveFocus()
    else expect(row(0).element()).toHaveFocus()
  })

  it('cancels a queued keyboard activation when a different mounted option is clicked', async () => {
    const onSelectedChange = vi.fn()
    const {rerender} = render(<DelayedPicker onSelectedChange={onSelectedChange} />)
    await userEvent.click(search())
    await userEvent.keyboard('{End}{Enter}')
    await userEvent.click(row(1))
    rerender(<DelayedPicker onSelectedChange={onSelectedChange} mountedValues={[38]} />)
    expectDescendant(search().element(), row(1).element())
    expect(onSelectedChange).toHaveBeenCalledExactlyOnceWith([1])
  })

  it.each(['blur', 'dismiss', 'disable', 'remove'] as const)('cancels a pending activation on %s', async reason => {
    const onSelectedChange = vi.fn()
    const {rerender} = render(<DelayedPicker open onSelectedChange={onSelectedChange} />)
    await userEvent.click(search())
    await userEvent.keyboard('{End}{Enter}')
    // eslint-disable-next-line github/no-blur -- Regression: an explicit blur must cancel deferred focus.
    if (reason === 'blur') act(() => search().element().blur())
    const options =
      reason === 'disable'
        ? items.map(item => (item.value === 38 ? {...item, disabled: true} : item))
        : reason === 'remove'
          ? items.filter(item => item.value !== 38)
          : items
    rerender(
      <DelayedPicker onSelectedChange={onSelectedChange} open={reason !== 'dismiss'} options={options} release />,
    )
    expect(onSelectedChange).not.toHaveBeenCalled()
    if (reason === 'blur' || reason === 'dismiss') {
      expect(search().element()).not.toHaveAttribute('aria-activedescendant')
    } else {
      expectDescendant(search().element(), row(0).element())
    }
  })

  it('keeps numeric and string identities separate across navigation and selection', async () => {
    const onSelectedChange = vi.fn()
    render(
      <DelayedPicker
        selectionMode="multiple"
        options={[{value: 1}, {value: '1'}, {value: 'disabled', disabled: true}]}
        onSelectedChange={onSelectedChange}
        release
      />,
    )
    await userEvent.click(search())
    await userEvent.keyboard('{Home}{Enter}{End}{Enter}')
    expect(onSelectedChange).toHaveBeenCalledTimes(2)
    expect(onSelectedChange).toHaveBeenLastCalledWith([1, '1'])
    expectDescendant(search().element(), row('1').element())
  })

  it('uses the consumer page destination, skips disabled rows and preserves modified editing keys', async () => {
    render(<DelayedPicker release />)
    await userEvent.click(search())
    await userEvent.keyboard('{PageDown}')
    expectDescendant(search().element(), row(38).element())
    await userEvent.keyboard('{PageUp}')
    expectDescendant(search().element(), row(0).element())
    await userEvent.keyboard('{Shift>}{End}{/Shift}')
    expectDescendant(search().element(), row(0).element())
    expect(row(0).element()).toHaveAttribute('aria-selected', 'false')
  })

  it.each(['active-descendant', 'roving'] as const)(
    'repairs removed %s focus without losing selection',
    async focusStrategy => {
      const onSelectedChange = vi.fn()
      const props = {focusStrategy, onSelectedChange, release: true}
      const {rerender} = render(<DelayedPicker {...props} />)
      const input = page.getByRole(focusStrategy === 'roving' ? 'textbox' : 'combobox', {name: 'Find'})
      await userEvent.click(input)
      if (focusStrategy === 'roving') await userEvent.keyboard('{ArrowDown}')
      await userEvent.keyboard('{End}{Enter}')
      rerender(<DelayedPicker options={[items[5], items[7]]} {...props} />)
      await expect.element(row(5)).toHaveAttribute('aria-setsize', '2')
      if (focusStrategy === 'roving') expect(row(5).element()).toHaveFocus()
      else expectDescendant(input.element(), row(5).element())
      expect(row(5).element()).toHaveAttribute('aria-posinset', '1')
      rerender(<DelayedPicker {...props} />)
      await userEvent.keyboard('{End}')
      await expect.element(row(38)).toHaveAttribute('aria-selected', 'true')
      expect(onSelectedChange).toHaveBeenCalledTimes(1)
    },
  )

  it('uses the normal close-on-select path for a distant virtual option', async () => {
    const onSelectedChange = vi.fn()
    render(
      <BaseStyles>
        <RefSelectorExample onSelectedChange={onSelectedChange} closeOnSelect />
      </BaseStyles>,
    )
    await userEvent.click(page.getByRole('button', {name: 'Choose a ref (0)'}))
    await expect.element(page.getByRole('combobox', {name: 'Find a ref'})).toHaveFocus()
    await userEvent.keyboard('{End}{Enter}')
    await expect.element(page.getByRole('dialog')).not.toBeInTheDocument()
    await expect.element(page.getByRole('button', {name: 'Choose a ref (1)'})).toHaveFocus()
    expect(onSelectedChange).toHaveBeenCalledExactlyOnceWith([998])
  })

  it('keeps only the active tab list mounted and exposes valid accessible relationships', async () => {
    render(
      <BaseStyles>
        <RefSelectorExample />
      </BaseStyles>,
    )
    await userEvent.click(page.getByRole('button', {name: 'Choose a ref (0)'}))
    const input = page.getByRole('combobox', {name: 'Find a ref'})
    await expect.element(input).toHaveFocus()
    await userEvent.keyboard('{End}')
    await userEvent.click(page.getByRole('tab', {name: 'Tags', exact: true}))
    await expect.element(page.getByRole('listbox', {name: 'tags', exact: true})).toBeVisible()
    expect(document.querySelectorAll('[role="listbox"]')).toHaveLength(1)
    expect(input.element()).not.toHaveAttribute('aria-activedescendant')
    await userEvent.click(input)
    await userEvent.keyboard('{End}')
    const last = page.getByRole('option', {name: 'v1.0-release-998', exact: true})
    await expect.element(last).toBeInTheDocument()
    expectDescendant(input.element(), last.element())
    const result = await axe.run(page.getByRole('dialog').element(), {
      runOnly: {type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']},
    })
    expect(result.violations).toEqual([])
  })

  it.each(['active-descendant', 'roving'] as const)(
    '%s navigates variable-height refs with bounded mounting and keeps selection in the public example',
    async focusStrategy => {
      const onSelectedChange = vi.fn()
      render(
        <BaseStyles>
          <RefSelectorExample focusStrategy={focusStrategy} onSelectedChange={onSelectedChange} />
        </BaseStyles>,
      )
      await userEvent.click(page.getByRole('button', {name: 'Choose a ref (0)'}))
      const input = page.getByRole(focusStrategy === 'roving' ? 'textbox' : 'combobox', {name: 'Find a ref'})
      await expect.element(input).toHaveFocus()
      if (focusStrategy === 'roving') await userEvent.keyboard('{ArrowDown}')
      await userEvent.keyboard('{End}{Enter}')
      const last = page.getByRole('option', {name: 'release-998', exact: true})
      await expect.element(last).toHaveAttribute('aria-selected', 'true')
      await expect
        .poll(() => {
          const bounds = last.element().getBoundingClientRect()
          const viewport = last.element().closest('ul')?.parentElement?.getBoundingClientRect()
          return viewport && bounds.top >= viewport.top && bounds.bottom <= viewport.bottom + 1
        })
        .toBe(true)
      expect(onSelectedChange).toHaveBeenCalledExactlyOnceWith([998])
      if (focusStrategy === 'roving') expect(last.element()).toHaveFocus()
      else expectDescendant(input.element(), last.element())
      expect(document.querySelectorAll('[role="option"]').length).toBeLessThan(30)
      await userEvent.fill(input, 'release-998')
      await expect.element(last).toHaveAttribute('aria-setsize', '1')
      expect(last.element()).toHaveAttribute('aria-posinset', '1')
      expect(last.element()).toHaveAttribute('aria-selected', 'true')
    },
  )

  it('remeasures wrapping rows on resize deep in the collection without overlap', async () => {
    const options = Array.from({length: 100}, (_, value) => ({
      value,
      label: value % 2 ? `feature/${value}/${'a-long-wrapping-reference-name-'.repeat(4)}` : `release-${value}`,
      disabled: false,
    }))
    const fixture = (width: number) => (
      <BaseStyles>
        <div style={{width}}>
          <SelectPanel.Root defaultOpen>
            <SelectPanel.SearchInput aria-label="Find" />
            <MeasuredRefList items={options} />
          </SelectPanel.Root>
        </div>
      </BaseStyles>
    )
    const {rerender} = render(fixture(480))
    await userEvent.click(search())
    await userEvent.keyboard('{End}')
    const last = page.getByRole('option', {name: options[99].label, exact: true})
    await expect.element(last).toBeInTheDocument()
    const height = last.element().getBoundingClientRect().height
    rerender(fixture(220))
    await expect.poll(() => last.element().getBoundingClientRect().height).toBeGreaterThan(height)
    await expect
      .poll(() => {
        const rows = [...document.querySelectorAll<HTMLElement>('[role="option"]')]
          .sort((a, b) => Number(a.getAttribute('aria-posinset')) - Number(b.getAttribute('aria-posinset')))
          .map(element => element.getBoundingClientRect())
        return rows.every((bounds, index) => index === 0 || bounds.top >= rows[index - 1].bottom - 1)
      })
      .toBe(true)
    expectDescendant(search().element(), last.element())
    expect(document.querySelectorAll('[role="option"]').length).toBeLessThan(30)
  })
})
