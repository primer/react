import React from 'react'
import {act, fireEvent, render} from '@testing-library/react'
import {describe, expect, it, vi} from 'vitest'
import {page, userEvent} from 'vitest/browser'
import {SelectPanel} from './SelectPanel'

function Picker({
  searchable = true,
  onSelectedChange = () => {},
}: {
  searchable?: boolean
  onSelectedChange?: (selected: (string | number)[]) => void
}) {
  return (
    <SelectPanel.Root onSelectedChange={onSelectedChange} selectionMode="multiple">
      <SelectPanel.Trigger>Choose fruit</SelectPanel.Trigger>
      <SelectPanel.Overlay>
        <SelectPanel.Content data-testid="content">
          <SelectPanel.Header>
            <SelectPanel.Title as="h3">Fruit</SelectPanel.Title>
            <SelectPanel.CloseButton />
          </SelectPanel.Header>
          <SelectPanel.Description>Choose your favorites.</SelectPanel.Description>
          {searchable ? <SelectPanel.SearchInput aria-label="Filter fruit" /> : null}
          <SelectPanel.List>
            <SelectPanel.Item value="apple">Apple</SelectPanel.Item>
            <SelectPanel.Item value="unavailable" disabled>
              Unavailable
            </SelectPanel.Item>
            <SelectPanel.Group label="Citrus">
              <SelectPanel.Item value="orange">Orange</SelectPanel.Item>
            </SelectPanel.Group>
          </SelectPanel.List>
          <SelectPanel.Footer data-testid="footer">Selection stays open</SelectPanel.Footer>
        </SelectPanel.Content>
      </SelectPanel.Overlay>
    </SelectPanel.Root>
  )
}

describe('SelectPanel core composition', () => {
  it('wires title, description, trigger and native heading semantics', async () => {
    render(<Picker />)
    const trigger = page.getByRole('button', {name: 'Choose fruit', exact: true})
    await userEvent.click(trigger)
    const dialog = page.getByRole('dialog', {name: 'Fruit', exact: true})
    await expect.element(dialog).toBeVisible()
    const title = page.getByRole('heading', {name: 'Fruit', exact: true, level: 3}).element()
    expect(dialog.element().getAttribute('aria-labelledby')).toBe(title.id)
    const descriptionId = dialog.element().getAttribute('aria-describedby')
    expect(document.getElementById(descriptionId!)?.textContent).toBe('Choose your favorites.')
    expect(trigger.element().getAttribute('aria-controls')).toBe(dialog.element().id)
    expect(page.getByTestId('content').element()).toHaveAttribute('data-component', 'SelectPanel.Content')
    expect(page.getByTestId('footer').element()).toHaveAttribute('data-component', 'SelectPanel.Footer')
    await userEvent.click(page.getByRole('button', {name: 'Close', exact: true}))
    await expect.element(trigger).toHaveFocus()
    await expect.element(trigger).toHaveAttribute('aria-expanded', 'false')
  })

  it.each([true, false])('navigates with active descendants when searchable is %s', async searchable => {
    const onSelectedChange = vi.fn()
    render(<Picker searchable={searchable} onSelectedChange={onSelectedChange} />)
    await userEvent.click(page.getByRole('button', {name: 'Choose fruit', exact: true}))
    const controller = searchable
      ? page.getByRole('combobox', {name: 'Filter fruit', exact: true})
      : page.getByRole('listbox', {name: 'Fruit', exact: true})
    await expect.element(controller).toHaveFocus()
    await expect
      .element(controller)
      .toHaveAttribute('aria-activedescendant', page.getByRole('option', {name: 'Apple', exact: true}).element().id)
    await userEvent.keyboard('{Enter}')
    expect(onSelectedChange).toHaveBeenCalledWith(['apple'])
    await expect
      .element(page.getByRole('option', {name: 'Apple', exact: true}))
      .toHaveAttribute('aria-selected', 'true')
    await userEvent.keyboard('{ArrowDown}')
    const orange = page.getByRole('option', {name: 'Orange', exact: true})
    await expect.element(controller).toHaveAttribute('aria-activedescendant', orange.element().id)
    await expect.element(controller).toHaveFocus()
    if (!searchable) {
      await userEvent.keyboard(' ')
      expect(onSelectedChange).toHaveBeenLastCalledWith(['apple', 'orange'])
    } else {
      await userEvent.keyboard(' ')
      await expect.element(controller).toHaveValue(' ')
      expect(onSelectedChange).toHaveBeenCalledTimes(1)
    }
    await userEvent.keyboard('{Escape}')
    await expect.element(page.getByRole('button', {name: 'Choose fruit', exact: true})).toHaveFocus()
  })

  it('preserves an explicit name when no title or description rendered', async () => {
    render(
      <SelectPanel.Root>
        <SelectPanel.Trigger>Open named panel</SelectPanel.Trigger>
        <SelectPanel.Overlay overlayProps={{'aria-label': 'Named panel'}}>
          <SelectPanel.CloseButton />
          <SelectPanel.List aria-label="Options">
            <SelectPanel.Item value={1}>One</SelectPanel.Item>
          </SelectPanel.List>
        </SelectPanel.Overlay>
      </SelectPanel.Root>,
    )
    await userEvent.click(page.getByRole('button', {name: 'Open named panel', exact: true}))
    const dialog = page.getByRole('dialog', {name: 'Named panel', exact: true})
    await expect.element(dialog).toBeVisible()
    expect(dialog.element()).not.toHaveAttribute('aria-labelledby')
    expect(dialog.element()).not.toHaveAttribute('aria-describedby')
    expect(page.getByRole('listbox', {name: 'Options', exact: true}).element()).not.toHaveAttribute('role', 'region')
  })

  it.each([true, false])('keeps disabled option clicks on the controller when searchable is %s', async searchable => {
    const onSelectedChange = vi.fn()
    render(<Picker searchable={searchable} onSelectedChange={onSelectedChange} />)
    await userEvent.click(page.getByRole('button', {name: 'Choose fruit', exact: true}))
    const controller = searchable
      ? page.getByRole('combobox', {name: 'Filter fruit', exact: true})
      : page.getByRole('listbox', {name: 'Fruit', exact: true})
    await userEvent.click(page.getByRole('option', {name: 'Unavailable', exact: true}), {force: true})
    await expect.element(controller).toHaveFocus()
    expect(onSelectedChange).not.toHaveBeenCalled()
    await userEvent.keyboard('{ArrowDown}')
    await expect
      .element(controller)
      .toHaveAttribute('aria-activedescendant', page.getByRole('option', {name: 'Orange', exact: true}).element().id)
  })

  it('keeps focus on the listbox through option removal and does not steal focus after leaving', async () => {
    function DynamicList({values}: {values: string[]}) {
      return (
        <SelectPanel.Root>
          <SelectPanel.List aria-label="Results">
            {values.map(value => (
              <SelectPanel.Item key={value} value={value}>
                {value}
              </SelectPanel.Item>
            ))}
          </SelectPanel.List>
          <button type="button">After collection</button>
        </SelectPanel.Root>
      )
    }
    const {rerender} = render(<DynamicList values={['Apple', 'Banana']} />)
    const listbox = page.getByRole('listbox', {name: 'Results', exact: true})
    await userEvent.click(page.getByRole('option', {name: 'Banana', exact: true}))
    await expect.element(listbox).toHaveFocus()
    rerender(<DynamicList values={['Apple']} />)
    await expect
      .element(listbox)
      .toHaveAttribute('aria-activedescendant', page.getByRole('option', {name: 'Apple', exact: true}).element().id)
    rerender(<DynamicList values={[]} />)
    await expect.element(listbox).toHaveFocus()
    await expect.element(listbox).not.toHaveAttribute('aria-activedescendant')

    rerender(<DynamicList values={['Apple']} />)
    await userEvent.click(page.getByRole('option', {name: 'Apple', exact: true}))
    await userEvent.tab()
    await expect.element(page.getByRole('button', {name: 'After collection', exact: true})).toHaveFocus()
    rerender(<DynamicList values={[]} />)
    await expect.element(page.getByRole('button', {name: 'After collection', exact: true})).toHaveFocus()
  })

  it('honors consumer keyboard cancellation, IME composition, and modifier keys', async () => {
    const onSelectedChange = vi.fn()
    render(
      <SelectPanel.Root onSelectedChange={onSelectedChange}>
        <SelectPanel.SearchInput
          aria-label="Filter"
          onKeyDown={event => {
            if (event.key === 'ArrowDown') event.preventDefault()
          }}
        />
        <SelectPanel.List aria-label="Results">
          <SelectPanel.Item value="apple">Apple</SelectPanel.Item>
          <SelectPanel.Item value="banana">Banana</SelectPanel.Item>
        </SelectPanel.List>
      </SelectPanel.Root>,
    )
    const input = page.getByRole('combobox', {name: 'Filter', exact: true})
    await userEvent.click(input)
    const apple = page.getByRole('option', {name: 'Apple', exact: true}).element()
    await userEvent.keyboard('{ArrowDown}')
    expect(input.element()).toHaveAttribute('aria-activedescendant', apple.id)
    fireEvent.keyDown(input.element(), {key: 'Enter', isComposing: true})
    fireEvent.keyDown(input.element(), {key: 'End', isComposing: true})
    fireEvent.keyDown(input.element(), {key: 'PageDown', ctrlKey: true})
    expect(input.element()).toHaveAttribute('aria-activedescendant', apple.id)
    expect(onSelectedChange).not.toHaveBeenCalled()
  })

  it('updates eligible options when disabled state and group visibility change', async () => {
    function Options({disabled = false, hidden = false}) {
      return (
        <SelectPanel.Root>
          <SelectPanel.List aria-label="Results">
            <SelectPanel.Item value="apple" aria-disabled={disabled}>
              Apple
            </SelectPanel.Item>
            <SelectPanel.Group label="More" hidden={hidden}>
              <SelectPanel.Item value="banana">Banana</SelectPanel.Item>
            </SelectPanel.Group>
          </SelectPanel.List>
        </SelectPanel.Root>
      )
    }
    const {rerender} = render(<Options />)
    const listbox = page.getByRole('listbox', {name: 'Results', exact: true})
    act(() => listbox.element().focus())
    rerender(<Options disabled />)
    await expect
      .element(listbox)
      .toHaveAttribute('aria-activedescendant', page.getByRole('option', {name: 'Banana', exact: true}).element().id)
    rerender(<Options disabled hidden />)
    await expect.element(listbox).not.toHaveAttribute('aria-activedescendant')
    await expect.element(listbox).toHaveFocus()
    rerender(<Options />)
    await expect
      .element(listbox)
      .toHaveAttribute('aria-activedescendant', page.getByRole('option', {name: 'Apple', exact: true}).element().id)
  })

  it('switches controllers when search becomes unavailable and restores input focus when available', async () => {
    function Options({disabled = false, showInput = true}) {
      return (
        <SelectPanel.Root>
          {showInput ? <SelectPanel.SearchInput disabled={disabled} aria-label="Filter" /> : null}
          <SelectPanel.List aria-label="Results">
            <SelectPanel.Item value="apple">Apple</SelectPanel.Item>
          </SelectPanel.List>
          <button type="button">Outside</button>
        </SelectPanel.Root>
      )
    }
    const {rerender} = render(<Options />)
    const input = page.getByRole('combobox', {name: 'Filter', exact: true})
    const listbox = page.getByRole('listbox', {name: 'Results', exact: true})
    await userEvent.click(input)
    rerender(<Options disabled />)
    await expect.element(listbox).toHaveFocus()
    expect(input.element()).not.toHaveAttribute('aria-activedescendant')
    expect(listbox.element()).toHaveAttribute('tabindex', '0')
    rerender(<Options />)
    await expect.element(input).toHaveFocus()
    expect(listbox.element()).toHaveAttribute('tabindex', '-1')
    expect(listbox.element()).not.toHaveAttribute('aria-activedescendant')
    rerender(<Options showInput={false} />)
    await expect.element(listbox).toHaveFocus()
    await userEvent.click(page.getByRole('button', {name: 'Outside', exact: true}))
    rerender(<Options />)
    await expect.element(page.getByRole('button', {name: 'Outside', exact: true})).toHaveFocus()
  })

  it('handles hidden search ancestors without reclaiming focus after an intentional blur', async () => {
    function Options({hidden = false}) {
      return (
        <SelectPanel.Root>
          <div hidden={hidden}>
            <SelectPanel.SearchInput aria-label="Filter" />
          </div>
          <SelectPanel.List aria-label="Results">
            <SelectPanel.Item value="apple">Apple</SelectPanel.Item>
          </SelectPanel.List>
          <div data-testid="outside">Outside the collection</div>
        </SelectPanel.Root>
      )
    }
    const {rerender} = render(<Options />)
    const input = page.getByRole('combobox', {name: 'Filter', exact: true})
    const listbox = page.getByRole('listbox', {name: 'Results', exact: true})
    await userEvent.click(page.getByRole('option', {name: 'Apple', exact: true}))
    await expect.element(input).toHaveFocus()
    rerender(<Options hidden />)
    await expect.element(listbox).toHaveFocus()
    rerender(<Options />)
    await expect.element(input).toHaveFocus()
    await userEvent.click(page.getByTestId('outside'))
    rerender(<Options hidden />)
    await expect.element(listbox).toHaveAttribute('tabindex', '0')
    expect(document.activeElement).toBe(document.body)
  })

  it('lets listbox consumers cancel navigation and restores focus after closing and reopening', async () => {
    render(
      <SelectPanel.Root>
        <SelectPanel.Trigger>Choose</SelectPanel.Trigger>
        <SelectPanel.Overlay overlayProps={{'aria-label': 'Options'}}>
          <SelectPanel.List aria-label="Results" onKeyDown={event => event.preventDefault()}>
            <SelectPanel.Item value="apple">Apple</SelectPanel.Item>
            <SelectPanel.Item value="banana">Banana</SelectPanel.Item>
          </SelectPanel.List>
          <SelectPanel.CloseButton />
        </SelectPanel.Overlay>
      </SelectPanel.Root>,
    )
    const trigger = page.getByRole('button', {name: 'Choose', exact: true})
    const listbox = page.getByRole('listbox', {name: 'Results', exact: true})
    await userEvent.click(trigger)
    await expect.element(listbox).toHaveFocus()
    await userEvent.keyboard('{ArrowDown}')
    await expect
      .element(listbox)
      .toHaveAttribute('aria-activedescendant', page.getByRole('option', {name: 'Apple', exact: true}).element().id)
    await userEvent.click(page.getByRole('button', {name: 'Close', exact: true}))
    await expect.element(trigger).toHaveFocus()
    await userEvent.click(trigger)
    await expect.element(listbox).toHaveFocus()
  })
})
