import {createRef, forwardRef, useState} from 'react'
import {renderToString} from 'react-dom/server'
import {EyeIcon, PlusIcon} from '@primer/octicons-react'
import {fireEvent, render} from '@testing-library/react'
import {expect, it, vi} from 'vitest'
import {page, userEvent} from 'vitest/browser'
import {Tooltip} from '../TooltipV2'
import {withExpectedConsoleError} from '../utils/testing'
import {SegmentedControl} from './SegmentedControl'

function PreviewSegment() {
  return (
    <SegmentedControl.Button value="preview" defaultSelected leadingVisual={EyeIcon}>
      Preview
    </SegmentedControl.Button>
  )
}

function RawSegment({disabled}: {disabled?: boolean}) {
  return (
    <SegmentedControl.Button
      value="raw"
      disabled={disabled}
      render={props => (
        <Tooltip text="Shows unformatted content">
          <button type="button" {...props} />
        </Tooltip>
      )}
    >
      Raw
    </SegmentedControl.Button>
  )
}

it('registers wrapped parts in list order and reuses their metadata in the dropdown', async () => {
  const onChange = vi.fn()
  const onAction = vi.fn()

  function WrappedAction() {
    return <SegmentedControl.Action label="Add view" icon={PlusIcon} onClick={onAction} />
  }

  await page.viewport(1200, 800)
  render(
    <SegmentedControl aria-label="File view" variant={{narrow: 'dropdown'}} onChange={onChange}>
      <PreviewSegment />
      <>
        <SegmentedControl.Divider />
        <RawSegment />
      </>
      <WrappedAction />
    </SegmentedControl>,
  )
  const list = page.getByRole('list', {name: 'File view'})
  const raw = page.getByRole('button', {name: 'Raw'})
  await expect.element(raw).toHaveAccessibleDescription('Shows unformatted content')
  expect(Array.from(list.element().children, item => item.tagName)).toEqual(['LI', 'LI', 'LI'])
  await userEvent.tab()
  await userEvent.tab()
  await expect.element(raw).toHaveFocus()
  await userEvent.keyboard('{Enter}')
  await expect.element(raw).toHaveAttribute('aria-pressed', 'true')

  await page.viewport(420, 800)
  await userEvent.click(page.getByRole('button', {name: 'Raw, File view'}))
  await expect.element(page.getByRole('menuitemradio', {name: 'Raw'})).toHaveAttribute('aria-checked', 'true')
  await userEvent.click(page.getByRole('menuitemradio', {name: 'Preview'}))
  expect(onChange.mock.calls).toEqual([[1], [0]])

  await userEvent.click(page.getByRole('button', {name: 'Preview, File view'}))
  await userEvent.click(page.getByRole('menuitem', {name: 'Add view'}))
  expect(onAction).toHaveBeenCalledOnce()
})

it('keeps selection by value and reports the current DOM index after reordering', async () => {
  const onChange = vi.fn()
  const onValueChange = vi.fn()

  function Example() {
    const [order, setOrder] = useState(['Preview', 'Raw'])
    return (
      <>
        <button type="button" onClick={() => setOrder(previous => [...previous].reverse())}>
          Reverse
        </button>
        <SegmentedControl aria-label="File view" defaultValue="Raw" onChange={onChange} onValueChange={onValueChange}>
          {order.map(label => (
            <SegmentedControl.Button key={label} value={label}>
              {label}
            </SegmentedControl.Button>
          ))}
        </SegmentedControl>
      </>
    )
  }

  render(<Example />)
  const raw = page.getByRole('button', {name: 'Raw'})
  await userEvent.click(page.getByRole('button', {name: 'Reverse'}))
  await expect.element(raw).toHaveAttribute('aria-pressed', 'true')
  await userEvent.click(page.getByRole('button', {name: 'Preview'}))
  expect(onChange).toHaveBeenCalledWith(1)
  expect(onValueChange).toHaveBeenCalledWith(
    expect.objectContaining({value: 'Preview', index: 1, reason: 'item-press', event: expect.anything()}),
  )
  await expect.element(raw).toHaveAttribute('aria-pressed', 'false')
})

it('can cancel value selection and does not activate disabled dropdown segments', async () => {
  const onChange = vi.fn()
  const onValueChange = vi.fn<NonNullable<React.ComponentProps<typeof SegmentedControl>['onValueChange']>>(details =>
    details.cancel(),
  )
  await page.viewport(420, 800)
  render(
    <SegmentedControl
      aria-label="File view"
      value="preview"
      render={(props, state) => <ul {...props} data-index={state.selectedIndex} />}
      variant={{narrow: 'dropdown'}}
      onChange={onChange}
      onValueChange={onValueChange}
    >
      <PreviewSegment />
      <RawSegment disabled />
      <SegmentedControl.Button value="blame">Blame</SegmentedControl.Button>
    </SegmentedControl>,
  )
  await userEvent.click(page.getByRole('button', {name: 'Preview, File view'}))
  const raw = page.getByRole('menuitemradio', {name: 'Raw'})
  await expect.element(raw).toHaveAttribute('aria-disabled', 'true')
  fireEvent.click(raw.element())
  expect(onValueChange).not.toHaveBeenCalled()
  await userEvent.click(page.getByRole('menuitemradio', {name: 'Blame'}))
  expect(onValueChange).toHaveBeenCalledOnce()
  expect(onChange).not.toHaveBeenCalled()
  await expect.element(page.getByRole('list', {includeHidden: true})).toHaveAttribute('data-index', '0')
  await expect.element(page.getByRole('button', {name: 'Preview, File view'})).toBeVisible()
})

it('merges element refs, styles, classes, and handlers in Primer-first order', async () => {
  const listRef = createRef<HTMLUListElement>()
  const targetListRef = createRef<HTMLUListElement>()
  const buttonRef = createRef<HTMLButtonElement>()
  const targetButtonRef = createRef<HTMLButtonElement>()
  const calls: string[] = []
  render(
    <SegmentedControl
      aria-label="File view"
      ref={listRef}
      className="list-part"
      render={<ul ref={targetListRef} className="list-target" aria-label="Display mode" />}
      onChange={() => calls.push('change')}
    >
      <PreviewSegment />
      <SegmentedControl.Button
        ref={buttonRef}
        className="button-part"
        style={{color: 'blue', fontWeight: 600}}
        onClick={event => {
          calls.push('part')
          event.preventDefault()
        }}
        render={
          <button
            type="button"
            ref={targetButtonRef}
            className="button-target"
            style={{color: 'red'}}
            onClick={() => calls.push('target')}
          />
        }
      >
        Raw
      </SegmentedControl.Button>
    </SegmentedControl>,
  )
  const list = page.getByRole('list', {name: 'Display mode'})
  const raw = page.getByRole('button', {name: 'Raw'})
  expect(listRef.current).toBe(list.element())
  expect(targetListRef.current).toBe(list.element())
  expect(buttonRef.current).toBe(raw.element())
  expect(targetButtonRef.current).toBe(raw.element())
  await expect.element(list).toHaveAttribute('data-component', 'SegmentedControl')
  expect(list.element().className).toMatch(/list-part list-target$/)
  expect(raw.element().className).toMatch(/button-part button-target$/)
  expect(buttonRef.current?.style.color).toBe('red')
  expect(buttonRef.current?.style.fontWeight).toBe('600')
  await userEvent.click(raw)
  expect(calls).toEqual(['change', 'part'])
  await expect.element(raw).toHaveAttribute('aria-pressed', 'true')
})

it('preserves list items when composing links, icon buttons, dividers, and actions', async () => {
  const rootRef = createRef<HTMLOListElement>()
  const linkRef = createRef<HTMLAnchorElement>()
  const iconRef = createRef<HTMLButtonElement>()
  const dividerRef = createRef<HTMLLIElement>()
  const actionRef = createRef<HTMLButtonElement>()
  const TargetLink = forwardRef<HTMLAnchorElement, React.ComponentPropsWithoutRef<'a'>>(({children, ...props}, ref) => (
    <a {...props} ref={ref}>
      {children}
    </a>
  ))
  render(
    <SegmentedControl as="ol" ref={rootRef} aria-label="File view" defaultValue="preview">
      <SegmentedControl.Button as="a" href="#preview" value="preview" ref={linkRef}>
        Preview
      </SegmentedControl.Button>
      <SegmentedControl.Button as={TargetLink} href="#raw" value="raw" aria-current="page">
        Raw
      </SegmentedControl.Button>
      <SegmentedControl.Divider render={<li ref={dividerRef} />} />
      <SegmentedControl.IconButton
        aria-label="Blame"
        icon={EyeIcon}
        value="blame"
        render={(props, {selected}) => <button type="button" {...props} data-active={selected} />}
        ref={iconRef}
      />
      <SegmentedControl.Action label="Add view" icon={PlusIcon} render={<button type="button" ref={actionRef} />} />
    </SegmentedControl>,
  )
  const preview = page.getByRole('link', {name: 'Preview'})
  const blame = page.getByRole('button', {name: 'Blame'})
  await expect.element(preview).toHaveAttribute('aria-current', 'true')
  await expect.element(preview).not.toHaveAttribute('aria-pressed')
  expect(linkRef.current).toBe(preview.element())
  expect(iconRef.current).toBe(blame.element())
  expect(dividerRef.current?.parentElement).toBe(rootRef.current)
  expect(actionRef.current).toBe(page.getByRole('button', {name: 'Add view'}).element())
  expect(Array.from(rootRef.current?.children ?? [], item => item.tagName)).toEqual(['LI', 'LI', 'LI', 'LI'])
  await userEvent.click(blame)
  await expect.element(blame).toHaveAttribute('data-active', 'true')
  await expect.element(preview).not.toHaveAttribute('aria-current')
})

it('rejects simultaneous as and render at runtime', () => {
  withExpectedConsoleError(() => {
    expect(() =>
      // @ts-expect-error as and render are mutually exclusive
      render(<SegmentedControl aria-label="File view" as="ul" render={<ul />} />),
    ).toThrow('SegmentedControl parts cannot accept both `as` and `render`.')
  })
})

it('renders selected composed segments during SSR before dropdown enhancement', () => {
  const error = vi.spyOn(console, 'error').mockImplementation(() => {})
  let html: string
  try {
    html = renderToString(
      <SegmentedControl aria-label="File view" defaultValue="raw" variant={{narrow: 'dropdown'}}>
        <SegmentedControl.Button as="a" href="#raw" value="raw">
          Raw
        </SegmentedControl.Button>
      </SegmentedControl>,
    )
  } finally {
    error.mockRestore()
  }
  expect(html).toMatch(/<a\b(?=[^>]*aria-current="true")(?=[^>]*href="#raw")[^>]*>/)
  expect(html).not.toContain('data-dropdown-ready')
})
