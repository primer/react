import React from 'react'
import {render, fireEvent} from '@testing-library/react'
import {describe, expect, it, vi} from 'vitest'
import {page, userEvent} from 'vitest/browser'
import {SelectPanel} from './SelectPanel'
import {implementsClassName, withExpectedConsoleError} from '../utils/testing'
import type {SelectPanelRootProps} from './SelectPanelParts'

const CustomTrigger = React.forwardRef<HTMLButtonElement, React.ComponentPropsWithoutRef<'button'>>((props, ref) => (
  <button type="button" {...props} ref={ref} />
))

function ExtractedTrigger() {
  return <SelectPanel.Trigger render={<CustomTrigger />}>Choose fruit</SelectPanel.Trigger>
}

function Picker({
  focusStrategy = 'active-descendant',
  onSelectedChange = () => {},
}: {
  focusStrategy?: 'active-descendant' | 'roving'
  onSelectedChange?: SelectPanelRootProps['onSelectedChange']
}) {
  return (
    <SelectPanel.Root focusStrategy={focusStrategy} onSelectedChange={onSelectedChange} selectionMode="multiple">
      <SelectPanel.Trigger>Choose fruit</SelectPanel.Trigger>
      <SelectPanel.Overlay>
        <SelectPanel.Content data-testid="content">
          <SelectPanel.Header>
            <SelectPanel.Title as="h3">Fruit</SelectPanel.Title>
            <SelectPanel.CloseButton />
          </SelectPanel.Header>
          <SelectPanel.Description>Choose your favorites.</SelectPanel.Description>
          <SelectPanel.SearchInput aria-label="Filter fruit" />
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
  it('merges target props and refs, and runs component handlers first', async () => {
    const order: string[] = []
    const partRef = React.createRef<HTMLButtonElement>()
    const targetRef = React.createRef<HTMLButtonElement>()
    const {unmount} = render(
      <SelectPanel.Root onOpenChange={() => order.push('state')}>
        <SelectPanel.Trigger
          ref={partRef}
          className="part"
          style={{color: 'red', marginTop: 3}}
          onClick={() => order.push('part')}
          render={
            <button
              type="button"
              ref={targetRef}
              className="target"
              style={{color: 'blue'}}
              aria-label="Custom trigger"
              onClick={() => order.push('target')}
            />
          }
        >
          Choose fruit
        </SelectPanel.Trigger>
      </SelectPanel.Root>,
    )
    const trigger = page.getByRole('button', {name: 'Custom trigger', exact: true})
    await userEvent.click(trigger)
    expect(order).toEqual(['state', 'part', 'target'])
    expect(partRef.current).toBe(trigger.element())
    expect(targetRef.current).toBe(trigger.element())
    expect(trigger.element()).toHaveClass('part', 'target')
    expect(trigger.element()).toHaveStyle({color: 'rgb(0, 0, 255)', marginTop: '3px'})
    await expect.element(trigger).toHaveAttribute('aria-expanded', 'true')
    unmount()
    expect(partRef.current).toBeNull()
    expect(targetRef.current).toBeNull()
  })

  it('passes current state and a working ref to render functions without remounting', async () => {
    render(
      <SelectPanel.Root>
        <SelectPanel.Trigger
          render={(props, {open}) => (
            <button type="button" {...props}>
              {open ? 'Close fruit' : 'Choose fruit'}
            </button>
          )}
        />
      </SelectPanel.Root>,
    )
    const original = page.getByRole('button', {name: 'Choose fruit', exact: true}).element()
    await userEvent.click(page.getByRole('button', {name: 'Choose fruit', exact: true}))
    expect(page.getByRole('button', {name: 'Close fruit', exact: true}).element()).toBe(original)
  })

  it('skips consumer handlers after a handled key and preserves disabled behavior', async () => {
    const onKeyDown = vi.fn()
    const onOpenChange = vi.fn()
    const {rerender} = render(
      <SelectPanel.Root onOpenChange={onOpenChange}>
        <SelectPanel.Trigger render={<button type="button" onKeyDown={onKeyDown} />}>Choose fruit</SelectPanel.Trigger>
      </SelectPanel.Root>,
    )
    fireEvent.keyDown(page.getByRole('button', {name: 'Choose fruit', exact: true}).element(), {key: 'ArrowDown'})
    expect(onOpenChange).toHaveBeenCalledWith(
      expect.objectContaining({open: true, reason: 'trigger-keydown', event: expect.anything()}),
    )
    expect(onKeyDown).not.toHaveBeenCalled()
    onOpenChange.mockClear()
    rerender(
      <SelectPanel.Root onOpenChange={onOpenChange}>
        <SelectPanel.Trigger disabled render={<button type="button" />}>
          Choose fruit
        </SelectPanel.Trigger>
      </SelectPanel.Root>,
    )
    fireEvent.click(page.getByRole('button', {name: 'Choose fruit', exact: true}).element())
    expect(onOpenChange).not.toHaveBeenCalled()
  })

  it('supports extracted parts, custom panel elements, and custom accessible IDs', async () => {
    const panelRef = React.createRef<HTMLElement>()
    const inputRef = React.createRef<HTMLInputElement>()
    const targetRef = React.createRef<HTMLInputElement>()
    const groupRef = React.createRef<HTMLLIElement>()
    render(
      <SelectPanel.Root>
        <ExtractedTrigger />
        <SelectPanel.Overlay as="section" ref={panelRef} data-testid="custom-panel">
          <SelectPanel.Content as="article">
            <SelectPanel.Header as="header">
              <SelectPanel.Title render={<h3 id="fruit-title">Fruit</h3>} />
              <SelectPanel.Description render={<p id="fruit-description" />}>Choose favorites</SelectPanel.Description>
              <SelectPanel.CloseButton aria-label="Done" render={<button type="button" />} />
            </SelectPanel.Header>
            <SelectPanel.SearchInput ref={inputRef} render={<input ref={targetRef} />} aria-label="Filter fruit" />
            <SelectPanel.List as="ol">
              <SelectPanel.Group label="Fruit" ref={groupRef} render={<li data-testid="group" />}>
                <SelectPanel.Item
                  value="apple"
                  render={(props, {selected}) => <li {...props} data-selected={selected} />}
                >
                  Apple
                </SelectPanel.Item>
              </SelectPanel.Group>
            </SelectPanel.List>
            <SelectPanel.Footer as="footer">Choose any fruit</SelectPanel.Footer>
          </SelectPanel.Content>
        </SelectPanel.Overlay>
      </SelectPanel.Root>,
    )
    await userEvent.click(page.getByRole('button', {name: 'Choose fruit', exact: true}))
    const dialog = page.getByRole('dialog', {name: 'Fruit', exact: true})
    expect(dialog.element().tagName).toBe('SECTION')
    expect(panelRef.current).toBe(dialog.element())
    expect(dialog.element()).toHaveAttribute('aria-labelledby', 'fruit-title')
    expect(dialog.element()).toHaveAttribute('aria-describedby', 'fruit-description')
    expect(inputRef.current).toBe(targetRef.current)
    expect(inputRef.current).toBe(page.getByRole('combobox', {name: 'Filter fruit', exact: true}).element())
    expect(groupRef.current).toBe(page.getByTestId('group').element())
    expect(page.getByRole('listbox').element().tagName).toBe('OL')
    await userEvent.keyboard('{Enter}')
    await expect
      .element(page.getByRole('option', {name: 'Apple', exact: true}))
      .toHaveAttribute('data-selected', 'true')
    await userEvent.click(page.getByRole('button', {name: 'Done', exact: true}))
    await expect.element(page.getByRole('button', {name: 'Choose fruit', exact: true})).toHaveFocus()
  })

  it('keeps filtering and selection controlled by callback objects', async () => {
    function ControlledPicker() {
      const [query, setQuery] = React.useState('')
      const [selected, setSelected] = React.useState<(string | number)[]>([])
      return (
        <SelectPanel.Root
          filterValue={query}
          onFilterChange={({value}) => setQuery(value)}
          selected={selected}
          onSelectedChange={({selected: values}) => setSelected(values)}
        >
          <SelectPanel.SearchInput aria-label="Filter fruit" />
          <SelectPanel.List aria-label="Fruit">
            {['Apple', 'Orange']
              .filter(fruit => fruit.includes(query))
              .map(fruit => (
                <SelectPanel.Item key={fruit} value={fruit}>
                  {fruit}
                </SelectPanel.Item>
              ))}
          </SelectPanel.List>
          <output>{selected.join(', ')}</output>
        </SelectPanel.Root>
      )
    }
    render(<ControlledPicker />)
    await userEvent.fill(page.getByRole('combobox', {name: 'Filter fruit', exact: true}), 'Orange')
    await expect.element(page.getByRole('option', {name: 'Apple', exact: true})).not.toBeInTheDocument()
    await userEvent.keyboard('{Enter}')
    await expect.element(page.getByRole('status')).toHaveTextContent('Orange')
  })

  it('updates accessible relationships when render target IDs change', async () => {
    const picker = (suffix: string) => (
      <SelectPanel.Root defaultOpen>
        <SelectPanel.Trigger>Choose fruit</SelectPanel.Trigger>
        <SelectPanel.Overlay render={<section id={`panel-${suffix}`} />}>
          <SelectPanel.Title render={<h2 id={`title-${suffix}`}>Fruit</h2>} />
          <SelectPanel.Description render={<p id={`description-${suffix}`} />}>
            Choose favorites
          </SelectPanel.Description>
          <SelectPanel.SearchInput />
        </SelectPanel.Overlay>
      </SelectPanel.Root>
    )
    const {rerender} = render(picker('first'))
    rerender(picker('second'))
    const dialog = page.getByRole('dialog', {name: 'Fruit', exact: true})
    await expect.element(dialog).toHaveAttribute('aria-labelledby', 'title-second')
    await expect.element(dialog).toHaveAttribute('aria-describedby', 'description-second')
    await expect
      .element(page.getByRole('button', {name: 'Choose fruit', exact: true}))
      .toHaveAttribute('aria-controls', 'panel-second')
  })

  it('supports custom message and loading containers without changing their contents', () => {
    render(
      <>
        <SelectPanel.Loading as="section" data-testid="loading">
          Fetching fruit
        </SelectPanel.Loading>
        <SelectPanel.Message variant="empty" title="No fruit" render={<section data-testid="empty" />}>
          Try another query
        </SelectPanel.Message>
      </>,
    )
    expect(page.getByTestId('loading').element().tagName).toBe('SECTION')
    expect(page.getByTestId('loading').element()).toHaveTextContent('Fetching fruit')
    expect(page.getByTestId('empty').element().tagName).toBe('SECTION')
    expect(page.getByTestId('empty').element()).toHaveTextContent('Try another query')
  })

  it('rejects competing rendering options at runtime', () => {
    withExpectedConsoleError(() => {
      expect(() =>
        render(
          // @ts-expect-error Exercise invalid input from JavaScript callers.
          <SelectPanel.Content as="div" render={<div />} />,
        ),
      ).toThrow('A part accepts either as or render, not both.')
    })
  })

  implementsClassName(({className}) => (
    <SelectPanel.Root>
      <SelectPanel.Content className={className} />
    </SelectPanel.Root>
  ))

  it('forwards group heading variants and preserves the subtle default', async () => {
    const picker = (variant?: 'filled' | 'subtle') => (
      <SelectPanel.Root>
        <SelectPanel.List aria-label="Fruit">
          <SelectPanel.Group label="Citrus" variant={variant}>
            <SelectPanel.Item value="orange">Orange</SelectPanel.Item>
          </SelectPanel.Group>
        </SelectPanel.List>
      </SelectPanel.Root>
    )
    const {rerender} = render(picker('filled'))
    const heading = page.getByText('Citrus', {exact: true})
    await expect.element(heading).toBeVisible()
    expect(heading.element().closest('[data-component="GroupHeadingWrap"]')).toHaveAttribute('data-variant', 'filled')

    rerender(picker())
    expect(heading.element().closest('[data-component="GroupHeadingWrap"]')).toHaveAttribute('data-variant', 'subtle')
  })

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

  it.each(['active-descendant', 'roving'] as const)('navigates and selects with %s focus', async focusStrategy => {
    const onSelectedChange = vi.fn()
    render(<Picker focusStrategy={focusStrategy} onSelectedChange={onSelectedChange} />)
    await userEvent.click(page.getByRole('button', {name: 'Choose fruit', exact: true}))
    const input = page.getByRole(focusStrategy === 'roving' ? 'textbox' : 'combobox', {
      name: 'Filter fruit',
      exact: true,
    })
    await expect.element(input).toHaveFocus()
    if (focusStrategy === 'roving') await userEvent.keyboard('{ArrowDown}')
    if (focusStrategy === 'active-descendant') await expect.element(input).toHaveFocus()
    else await expect.element(page.getByRole('option', {name: 'Apple', exact: true})).toHaveFocus()
    await userEvent.keyboard('{Enter}')
    expect(onSelectedChange).toHaveBeenCalledWith(expect.objectContaining({selected: ['apple'], reason: 'selection'}))
    await expect
      .element(page.getByRole('option', {name: 'Apple', exact: true}))
      .toHaveAttribute('aria-selected', 'true')
    await userEvent.keyboard('{ArrowDown}')
    const orange = page.getByRole('option', {name: 'Orange', exact: true})
    if (focusStrategy === 'roving') await expect.element(orange).toHaveFocus()
    else await expect.element(input).toHaveAttribute('aria-activedescendant', orange.element().id)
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

  it('repairs removed option focus without stealing it after leaving the collection', async () => {
    function DynamicList({values}: {values: string[]}) {
      return (
        <SelectPanel.Root focusStrategy="roving">
          <SelectPanel.SearchInput aria-label="Filter" />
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
    await userEvent.click(page.getByRole('option', {name: 'Banana', exact: true}))
    rerender(<DynamicList values={['Apple']} />)
    await expect.element(page.getByRole('option', {name: 'Apple', exact: true})).toHaveFocus()
    rerender(<DynamicList values={[]} />)
    await expect.element(page.getByRole('textbox', {name: 'Filter', exact: true})).toHaveFocus()

    rerender(<DynamicList values={['Apple']} />)
    await userEvent.click(page.getByRole('option', {name: 'Apple', exact: true}))
    await userEvent.tab()
    await expect.element(page.getByRole('button', {name: 'After collection', exact: true})).toHaveFocus()
    rerender(<DynamicList values={[]} />)
    await expect.element(page.getByRole('button', {name: 'After collection', exact: true})).toHaveFocus()
  })
})
