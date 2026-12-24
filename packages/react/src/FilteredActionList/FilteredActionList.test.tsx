import {render} from '@testing-library/react'
import {page, userEvent} from 'vitest/browser'
import {describe, expect, it, vi} from 'vitest'
import React from 'react'
import {renderToString} from 'react-dom/server'
import {FilteredActionList} from '../FilteredActionList'
import {FilteredActionListBodyLoader, FilteredActionListLoadingTypes} from './FilteredActionListLoaders'
import {implementsClassName} from '../utils/testing'
import classes from './FilteredActionList.module.css'

const items = [
  {text: 'Item 1', id: 1},
  {text: 'Item 2', id: 2},
  {text: 'Item 3', id: 3},
]

/** Rows that don't fit the skeleton wrap into a second column, which is clipped. */
function visibleSkeletonRows(skeleton: Element) {
  const rows = Array.from(skeleton.children) as HTMLElement[]
  return rows.filter(row => row.offsetLeft === rows[0].offsetLeft)
}

describe('FilteredActionList', () => {
  implementsClassName(props => <FilteredActionList items={items} onFilterChange={vi.fn()} {...props} />, classes.Root)

  it('calls the provided input focus handler', async () => {
    const onFocus = vi.fn()
    render(<FilteredActionList items={items} onFilterChange={vi.fn()} textInputProps={{onFocus}} />)

    await userEvent.click(page.getByRole('combobox'))

    expect(onFocus).toHaveBeenCalledOnce()
  })

  it.each([
    {name: 'an element to an array', initiallyArray: false},
    {name: 'an array to an element', initiallyArray: true},
  ])('preserves keyed child state when changing children from $name', ({initiallyArray}) => {
    const initializeState = vi.fn<() => number>().mockReturnValueOnce(1).mockReturnValue(2)

    function StatefulContent() {
      const [value] = React.useState(initializeState)
      return <span>State {value}</span>
    }

    const child = <StatefulContent key="content" />
    const item = {id: 'item', text: 'Label'}
    const onFilterChange = vi.fn()
    const {rerender} = render(
      <FilteredActionList
        items={[{...item, children: initiallyArray ? [child] : child}]}
        onFilterChange={onFilterChange}
      />,
    )

    expect(page.getByRole('option').element()).toHaveTextContent('State 1')

    rerender(
      <FilteredActionList
        items={[{...item, children: initiallyArray ? child : [child]}]}
        onFilterChange={onFilterChange}
      />,
    )

    expect(page.getByRole('option').element()).toHaveTextContent('State 1')
  })

  describe('combobox list reference', () => {
    it('references the rendered list when items are shown', async () => {
      render(<FilteredActionList items={items} onFilterChange={vi.fn()} />)

      const combobox = page.getByRole('combobox')
      const listId = combobox.element().getAttribute('aria-controls')

      await expect.element(combobox).toHaveAttribute('aria-expanded', 'true')
      expect(listId).toBeTruthy()
      expect(document.getElementById(listId!)).toBeInTheDocument()
    })

    it('does not reference a list while a message is shown', async () => {
      render(<FilteredActionList items={[]} onFilterChange={vi.fn()} message={<div>No matching items</div>} />)

      const combobox = page.getByRole('combobox')

      await expect.element(combobox).toHaveAttribute('aria-expanded', 'false')
      await expect.element(combobox).not.toHaveAttribute('aria-controls')
    })

    it('does not reference a list while the body shows a loader', async () => {
      const props = {
        items,
        onFilterChange: vi.fn(),
        loading: true,
        loadingType: FilteredActionListLoadingTypes.bodySpinner,
      }
      const {container} = render(<FilteredActionList {...props} />)

      const combobox = page.getByRole('combobox')

      expect(container.querySelector('[data-component="FilteredActionList.Spinner"]')).toBeInTheDocument()
      await expect.element(combobox).toHaveAttribute('aria-expanded', 'false')
      await expect.element(combobox).not.toHaveAttribute('aria-controls')
    })
  })

  it.each([
    {count: 1, listHeight: 48, rows: 1},
    {count: 12, listHeight: 400, rows: 16},
  ])('keeps the height of the $count items a skeleton replaces', ({count, listHeight, rows}) => {
    const manyItems = Array.from({length: count}, (_, i) => ({text: `Item ${i}`, id: i}))
    const props = {items: manyItems, onFilterChange: vi.fn()}
    const {container, rerender} = render(<FilteredActionList {...props} />)
    const body = container.querySelector<HTMLElement>(`.${classes.Container}`)!
    expect(body.clientHeight).toBe(listHeight)

    rerender(<FilteredActionList {...props} loading loadingType={FilteredActionListLoadingTypes.bodySkeleton} />)
    // Remeasuring a body that fits its content must not resize it.
    rerender(<FilteredActionList {...props} loading loadingType={FilteredActionListLoadingTypes.bodySkeleton} />)
    const skeleton = page.getByTestId('filtered-action-list-skeleton').element()
    expect(visibleSkeletonRows(skeleton)).toHaveLength(rows)
    expect(body.clientHeight).toBe(listHeight)
    expect([body.scrollWidth, body.scrollHeight]).toEqual([body.clientWidth, body.clientHeight])
  })

  it.each([
    ['unscaled', {}],
    ['scaled', {transform: 'scale(0.9)'}],
    ['scaled to almost nothing', {transform: 'scale(0.005)'}],
    ['zoomed and scaled', {zoom: 0.6, transform: 'scale(0.05)'}],
    ['with a maximum height', {display: 'flex', maxHeight: 400}],
  ])('keeps the skeleton at its starting size when larger text fills a content-sized list (%s)', (_, style) => {
    const root = document.documentElement
    const fontSize = root.style.fontSize
    // Rows grow with the root font size, so each one takes more height than the skeleton divides by.
    root.style.fontSize = '24px'
    try {
      const props = {
        items: [],
        onFilterChange: vi.fn(),
        loading: true,
        loadingType: FilteredActionListLoadingTypes.bodySkeleton,
      }
      const ui = () => (
        <div style={style}>
          <FilteredActionList {...props} />
        </div>
      )
      const {container, rerender} = render(ui())
      const body = container.querySelector<HTMLElement>(`.${classes.Container}`)!
      const height = body.clientHeight
      rerender(ui())
      rerender(ui())
      expect(body.clientHeight).toBe(height)
      // Three rows and their spacing.
      expect(height).toBe(3 * 16 + 4 * 12)
    } finally {
      root.style.fontSize = fontSize
    }
  })

  it.each([
    ['* { transition: all 0.2s; }'],
    ['[data-component="FilteredActionList.Skeleton"] { transition: margin 0.2s !important; }'],
    ['* { margin: 0 !important; }'],
  ])('keeps the skeleton at its starting size with the page style %s', async css => {
    const root = document.documentElement
    const fontSize = root.style.fontSize
    root.style.fontSize = '24px'
    const style = document.createElement('style')
    style.textContent = css
    document.head.append(style)
    const windowErrors = vi.fn()
    window.addEventListener('error', windowErrors)
    try {
      const {container} = render(
        <FilteredActionList
          items={[]}
          onFilterChange={() => {}}
          loading
          loadingType={FilteredActionListLoadingTypes.bodySkeleton}
        />,
      )
      const body = container.querySelector<HTMLElement>(`.${classes.Container}`)!
      // Longer than the page's transition, which would grow the skeleton as it runs.
      await new Promise(resolve => setTimeout(resolve, 400))
      expect(body.clientHeight).toBe(3 * 16 + 4 * 12)
      expect(windowErrors).not.toHaveBeenCalled()
    } finally {
      window.removeEventListener('error', windowErrors)
      style.remove()
      root.style.fontSize = fontSize
    }
  })

  it.each([['none'], ['scale(0.9)'], ['scale(0)']])(
    'fills a fixed height that mounts with transform: %s',
    transform => {
      render(
        <div style={{display: 'flex', height: 400, transform}}>
          <FilteredActionList
            items={[]}
            onFilterChange={() => {}}
            loading
            loadingType={FilteredActionListLoadingTypes.bodySkeleton}
          />
        </div>,
      )
      const skeleton = document.querySelector('[data-testid="filtered-action-list-skeleton"]')!
      expect(visibleSkeletonRows(skeleton).length).toBeGreaterThan(10)
    },
  )

  it.each([400, 1200, 2400])('fills a body that is %ipx tall on the first render', height => {
    render(
      <div style={{display: 'flex', height}}>
        <FilteredActionList
          items={[]}
          placeholderText="Filter"
          onFilterChange={() => {}}
          loading
          loadingType={FilteredActionListLoadingTypes.bodySkeleton}
        />
      </div>,
    )
    const skeleton = document.querySelector('[data-testid="filtered-action-list-skeleton"]')!
    // Padding around the rows, plus the gap after the last one, takes 8px.
    const rowsThatFit = Math.floor((skeleton.parentElement!.clientHeight - 8) / 24)
    expect(visibleSkeletonRows(skeleton)).toHaveLength(rowsThatFit)
  })

  it.each([
    ['spinner', FilteredActionListLoadingTypes.bodySpinner, 'FilteredActionList.Spinner'],
    ['skeleton', FilteredActionListLoadingTypes.bodySkeleton, 'FilteredActionList.Skeleton'],
  ])('shows the %s in the first commit', (_, loadingType, component) => {
    const loaderInCommit: boolean[] = []
    function RecordCommit() {
      const ref = React.useRef<HTMLDivElement>(null)
      React.useLayoutEffect(() => {
        loaderInCommit.push(ref.current!.querySelector(`[data-component="${component}"]`) !== null)
      })
      return (
        <div ref={ref}>
          <FilteredActionList items={[]} onFilterChange={() => {}} loading loadingType={loadingType} />
        </div>
      )
    }
    render(<RecordCommit />)
    expect(loaderInCommit[0]).toBe(true)
  })

  it.each([
    ['spinner', FilteredActionListLoadingTypes.bodySpinner, 'FilteredActionList.Spinner'],
    ['skeleton', FilteredActionListLoadingTypes.bodySkeleton, 'FilteredActionList.Skeleton'],
  ])('renders the %s on the server and hydrates it', (_, loadingType, component) => {
    const ui = <FilteredActionList items={items} onFilterChange={() => {}} loading loadingType={loadingType} />
    const container = document.createElement('div')
    // The browser build of the server renderer warns about layout effects in React 18.
    const serverErrors = vi.spyOn(console, 'error').mockImplementation(() => {})
    try {
      container.innerHTML = renderToString(ui)
      expect(
        serverErrors.mock.calls.every(([message]) =>
          String(message).includes('useLayoutEffect does nothing on the server'),
        ),
      ).toBe(true)
    } finally {
      serverErrors.mockRestore()
    }
    const loader = container.querySelector(`[data-component="${component}"]`)
    expect(loader).not.toBeNull()
    document.body.appendChild(container)
    const errors = vi.spyOn(console, 'error').mockImplementation(() => {})
    try {
      render(ui, {container, hydrate: true})
      expect(container.querySelector(`[data-component="${component}"]`)).toBe(loader)
      expect(errors).not.toHaveBeenCalled()
    } finally {
      errors.mockRestore()
      container.remove()
    }
  })

  describe('data-component attributes', () => {
    it('renders FilteredActionList with data-component attribute', () => {
      const {container} = render(<FilteredActionList items={items} onFilterChange={vi.fn()} />)

      expect(container.querySelector('[data-component="FilteredActionList"]')).toBeInTheDocument()
    })

    it('renders FilteredActionList.Header with data-component attribute', () => {
      const {container} = render(<FilteredActionList items={items} onFilterChange={vi.fn()} />)

      expect(container.querySelector('[data-component="FilteredActionList.Header"]')).toBeInTheDocument()
    })

    it('renders FilteredActionList.SelectAll with data-component attribute when onSelectAllChange is provided', () => {
      const {container} = render(
        <FilteredActionList items={items} onFilterChange={vi.fn()} onSelectAllChange={vi.fn()} />,
      )

      expect(container.querySelector('[data-component="FilteredActionList.SelectAll"]')).toBeInTheDocument()
    })

    it('renders FilteredActionList.SelectAllCheckbox with data-component attribute when onSelectAllChange is provided', () => {
      const {container} = render(
        <FilteredActionList items={items} onFilterChange={vi.fn()} onSelectAllChange={vi.fn()} />,
      )

      expect(container.querySelector('[data-component="FilteredActionList.SelectAllCheckbox"]')).toBeInTheDocument()
    })

    it('renders FilteredActionList.SelectAllLabel with data-component attribute when onSelectAllChange is provided', () => {
      const {container} = render(
        <FilteredActionList items={items} onFilterChange={vi.fn()} onSelectAllChange={vi.fn()} />,
      )

      expect(container.querySelector('[data-component="FilteredActionList.SelectAllLabel"]')).toBeInTheDocument()
    })

    it('does not render FilteredActionList.SelectAll when onSelectAllChange is not provided', () => {
      const {container} = render(<FilteredActionList items={items} onFilterChange={vi.fn()} />)

      expect(container.querySelector('[data-component="FilteredActionList.SelectAll"]')).not.toBeInTheDocument()
    })

    it('does not render FilteredActionList.SelectAllCheckbox when onSelectAllChange is not provided', () => {
      const {container} = render(<FilteredActionList items={items} onFilterChange={vi.fn()} />)

      expect(container.querySelector('[data-component="FilteredActionList.SelectAllCheckbox"]')).not.toBeInTheDocument()
    })

    it('does not render FilteredActionList.SelectAllLabel when onSelectAllChange is not provided', () => {
      const {container} = render(<FilteredActionList items={items} onFilterChange={vi.fn()} />)

      expect(container.querySelector('[data-component="FilteredActionList.SelectAllLabel"]')).not.toBeInTheDocument()
    })

    it('allows accessing nested ActionList data-component attributes from FilteredActionList', () => {
      const itemsWithLeadingVisual = [
        {text: 'Item 1', id: 1, leadingVisual: () => <span>Icon</span>},
        {text: 'Item 2', id: 2, leadingVisual: () => <span>Icon</span>},
      ]

      const {container} = render(<FilteredActionList items={itemsWithLeadingVisual} onFilterChange={vi.fn()} />)

      // Test that you can query for ActionList primitives nested within FilteredActionList
      expect(
        container.querySelector('[data-component="FilteredActionList"] [data-component="ActionList.Item"]'),
      ).toBeInTheDocument()

      expect(
        container.querySelector('[data-component="FilteredActionList"] [data-component="ActionList.LeadingVisual"]'),
      ).toBeInTheDocument()

      expect(
        container.querySelector('[data-component="FilteredActionList"] [data-component="ActionList.Item.Label"]'),
      ).toBeInTheDocument()

      // Test that you can query for the TextInput nested within FilteredActionList
      expect(
        container.querySelector(
          '[data-component="FilteredActionList"] [data-component="TextInput"] [data-component="input"]',
        ),
      ).toBeInTheDocument()
    })
  })
})

describe('FilteredActionListBodyLoader', () => {
  it.each([
    {height: 0, rows: 3, expected: 80},
    {height: 200, rows: 8, expected: 200},
    {height: 400, rows: 16, expected: 400},
    {height: 2000, rows: 83, expected: 2000},
  ])('sizes the skeleton from a height of $height when used on its own', ({height, rows, expected}) => {
    const {container} = render(
      <FilteredActionList.BodyLoader loadingType={FilteredActionListLoadingTypes.bodySkeleton} height={height} />,
    )

    const skeleton = container.querySelector<HTMLElement>('[data-component="FilteredActionList.Skeleton"]')!
    expect(skeleton.getBoundingClientRect().height).toBe(expected)
    expect(visibleSkeletonRows(page.getByTestId('filtered-action-list-skeleton').element())).toHaveLength(rows)
  })

  it('fills a tall skeleton in the server markup', () => {
    // The browser build of the server renderer warns about layout effects in React 18.
    const serverErrors = vi.spyOn(console, 'error').mockImplementation(() => {})
    const container = document.createElement('div')
    try {
      container.innerHTML = renderToString(
        <FilteredActionList.BodyLoader loadingType={FilteredActionListLoadingTypes.bodySkeleton} height={2000} />,
      )
    } finally {
      serverErrors.mockRestore()
    }

    expect(container.querySelector('[data-testid="filtered-action-list-skeleton"]')!.children).toHaveLength(83)
  })

  describe('data-component attributes', () => {
    it('renders FilteredActionList.Spinner with data-component attribute for bodySpinner loading type', () => {
      const {container} = render(
        <FilteredActionListBodyLoader loadingType={FilteredActionListLoadingTypes.bodySpinner} height={200} />,
      )

      expect(container.querySelector('[data-component="FilteredActionList.Spinner"]')).toBeInTheDocument()
    })

    it('renders FilteredActionList.Skeleton with data-component attribute for bodySkeleton loading type', () => {
      const {container} = render(
        <FilteredActionListBodyLoader loadingType={FilteredActionListLoadingTypes.bodySkeleton} height={200} />,
      )

      expect(container.querySelector('[data-component="FilteredActionList.Skeleton"]')).toBeInTheDocument()
    })
  })
})

describe('FilteredActionList forwarded refs', () => {
  it('forwards the input ref object', () => {
    const ref = React.createRef<HTMLInputElement>()
    render(<FilteredActionList items={items} onFilterChange={vi.fn()} inputRef={ref} />)
    expect(ref.current).toBeInstanceOf(HTMLInputElement)
  })

  it('forwards the scroll container ref object', () => {
    const ref = React.createRef<HTMLDivElement>()
    render(<FilteredActionList items={items} onFilterChange={vi.fn()} scrollContainerRef={ref} />)
    expect(ref.current).toBeInstanceOf(HTMLDivElement)
  })

  it('calls a scroll container callback ref', () => {
    const refCallback = vi.fn()
    render(<FilteredActionList items={items} onFilterChange={vi.fn()} scrollContainerRef={refCallback} />)
    expect(refCallback.mock.calls.some(([el]) => el instanceof HTMLDivElement)).toBe(true)
  })

  it('handles a scroll container callback ref while loading', () => {
    const ui = (
      <FilteredActionList
        items={items}
        onFilterChange={vi.fn()}
        scrollContainerRef={() => {}}
        loading
        loadingType={FilteredActionListLoadingTypes.bodySpinner}
      />
    )
    const {rerender, container} = render(ui)

    expect(() => rerender(ui)).not.toThrow()
    expect(container.querySelector('[data-component="FilteredActionList.Spinner"]')).toBeInTheDocument()

    const listId = page.getByRole('combobox').element().getAttribute('aria-controls')
    if (listId) {
      expect(document.getElementById(listId)).not.toBeNull()
    }
  })
})
