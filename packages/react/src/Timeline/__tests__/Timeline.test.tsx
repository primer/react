import {page} from 'vitest/browser'
import {render} from '@testing-library/react'
import {createRef} from 'react'
import {describe, expect, it, vi} from 'vitest'
import Timeline from '..'
import {implementsClassName} from '../../utils/testing'
import classes from '../Timeline.module.css'

describe('Timeline', () => {
  implementsClassName(Timeline, classes.Timeline)

  it('renders an ordered list with event items and a decorative break without a provider', async () => {
    render(
      <Timeline aria-label="Activity" start={3}>
        <Timeline.Item value={3}>First event</Timeline.Item>
        <Timeline.Break data-testid="break" />
        <Timeline.Item>Second event</Timeline.Item>
      </Timeline>,
    )

    const list = page.getByRole('list', {name: 'Activity'})
    await expect.element(list).toHaveAttribute('role', 'list')
    expect(list.element().tagName).toBe('OL')
    expect(list.element()).toHaveAttribute('start', '3')
    expect(Array.from(list.element().children, child => child.tagName)).toEqual(['LI', 'LI', 'LI'])
    expect(page.getByRole('listitem').elements()).toHaveLength(2)
    expect(page.getByText('First event').element()).toHaveAttribute('value', '3')
    await expect.element(page.getByTestId('break')).toHaveAttribute('role', 'presentation')
  })

  it('forwards object refs to the list and list items', () => {
    const listRef = createRef<HTMLOListElement>()
    const itemRef = createRef<HTMLLIElement>()
    const breakRef = createRef<HTMLLIElement>()
    const {unmount} = render(
      <Timeline ref={listRef}>
        <Timeline.Item ref={itemRef}>Event</Timeline.Item>
        <Timeline.Break ref={breakRef} data-testid="break" />
      </Timeline>,
    )

    expect(listRef.current).toBe(page.getByRole('list').element())
    expect(itemRef.current).toBe(page.getByRole('listitem').element())
    expect(breakRef.current).toBe(page.getByTestId('break').element())
    expect(listRef.current).toBeInstanceOf(HTMLOListElement)
    expect(itemRef.current).toBeInstanceOf(HTMLLIElement)
    expect(breakRef.current).toBeInstanceOf(HTMLLIElement)

    unmount()
    expect(listRef.current).toBeNull()
    expect(itemRef.current).toBeNull()
    expect(breakRef.current).toBeNull()
  })

  it('forwards callback refs to the list and list items', () => {
    const listRef = vi.fn<(node: HTMLOListElement | null) => void>()
    const itemRef = vi.fn<(node: HTMLLIElement | null) => void>()
    const breakRef = vi.fn<(node: HTMLLIElement | null) => void>()
    const {unmount} = render(
      <Timeline ref={listRef}>
        <Timeline.Item ref={itemRef}>Event</Timeline.Item>
        <Timeline.Break ref={breakRef} data-testid="break" />
      </Timeline>,
    )

    expect(listRef).toHaveBeenLastCalledWith(page.getByRole('list').element())
    expect(itemRef).toHaveBeenLastCalledWith(page.getByRole('listitem').element())
    expect(breakRef).toHaveBeenLastCalledWith(page.getByTestId('break').element())

    unmount()
    // React 19's development ref cleanup passes additional internal arguments.
    expect(listRef.mock.lastCall?.[0]).toBeNull()
    expect(itemRef.mock.lastCall?.[0]).toBeNull()
    expect(breakRef.mock.lastCall?.[0]).toBeNull()
  })

  it('renders with clipSidebar prop (boolean)', () => {
    const {container} = render(<Timeline clipSidebar />)
    expect(container.firstChild).toHaveAttribute('data-clip-sidebar', 'both')
  })

  it('renders with clipSidebar="both"', () => {
    const {container} = render(<Timeline clipSidebar="both" />)
    expect(container.firstChild).toHaveAttribute('data-clip-sidebar', 'both')
  })

  it('renders with clipSidebar="start"', () => {
    const {container} = render(<Timeline clipSidebar="start" />)
    expect(container.firstChild).toHaveAttribute('data-clip-sidebar', 'start')
  })

  it('renders with clipSidebar="end"', () => {
    const {container} = render(<Timeline clipSidebar="end" />)
    expect(container.firstChild).toHaveAttribute('data-clip-sidebar', 'end')
  })

  it('does not render data-clip-sidebar when clipSidebar is false', () => {
    const {container} = render(<Timeline clipSidebar={false} />)
    expect(container.firstChild).not.toHaveAttribute('data-clip-sidebar')
  })

  it('does not render data-clip-sidebar when clipSidebar is not provided', () => {
    const {container} = render(<Timeline />)
    expect(container.firstChild).not.toHaveAttribute('data-clip-sidebar')
  })

  it('adds a leading connector without adding a list item and respects clipping at both ends', () => {
    const timeline = (clipSidebar: boolean | 'start' | 'end') => (
      <Timeline connectorMode="item" showLeadingConnector clipSidebar={clipSidebar}>
        <Timeline.Item condensed showConnectorLine>
          <Timeline.Badge data-testid="badge" />
          <Timeline.Body>Event</Timeline.Body>
        </Timeline.Item>
      </Timeline>
    )
    const {rerender} = render(timeline(false))
    const list = page.getByRole('list').element()
    const item = page.getByRole('listitem').element()
    const badge = page.getByTestId('badge').element().getBoundingClientRect()
    const leading = getComputedStyle(list, '::before')
    expect(list.children).toHaveLength(1)
    expect(leading.content).not.toBe('none')
    expect(item.getBoundingClientRect().top).toBeGreaterThan(list.getBoundingClientRect().top)
    expect(list.getBoundingClientRect().top + Number.parseFloat(leading.height)).toBeCloseTo(
      badge.top + badge.height / 2,
    )

    rerender(timeline('start'))
    expect(getComputedStyle(list, '::before').content).toBe('none')
    expect(item.getBoundingClientRect().top).toBe(list.getBoundingClientRect().top)
    expect(getComputedStyle(item, '::before').content).not.toBe('none')

    rerender(timeline('end'))
    expect(getComputedStyle(list, '::before').content).not.toBe('none')
    expect(getComputedStyle(item, '::before').content).toBe('none')
    expect(getComputedStyle(item).paddingBottom).toBe('0px')

    rerender(timeline(true))
    expect(getComputedStyle(list, '::before').content).toBe('none')
    expect(getComputedStyle(item, '::before').content).toBe('none')
  })

  it('runs a connector under a break to the next badge center', () => {
    const timeline = (showLine?: boolean) => (
      <Timeline connectorMode="item">
        <Timeline.Item showConnectorLine={showLine}>
          <Timeline.Badge data-testid="before" />
          <Timeline.Body>Closed</Timeline.Body>
        </Timeline.Item>
        <Timeline.Break data-testid="break" />
        <Timeline.Item condensed>
          <Timeline.Badge data-testid="after" />
          <Timeline.Body>Reopened</Timeline.Body>
        </Timeline.Item>
      </Timeline>
    )
    const {rerender} = render(timeline())
    const [item, next] = page.getByRole('listitem').elements()
    const separator = page.getByTestId('break').element().getBoundingClientRect()
    const center = (id: string) => {
      const rect = page.getByTestId(id).element().getBoundingClientRect()
      return rect.top + rect.height / 2
    }

    expect(separator.height).toBeGreaterThan(0)
    expect(next.getBoundingClientRect().top).toBe(separator.bottom)
    const connector = getComputedStyle(item, '::before')
    const start = item.getBoundingClientRect().top + Number.parseFloat(connector.top)
    expect(start).toBeCloseTo(center('before'))
    expect(start + Number.parseFloat(connector.height)).toBeCloseTo(center('after'))

    rerender(timeline(false))
    expect(getComputedStyle(item, '::before').content).toBe('none')
    expect(next.getBoundingClientRect().top).toBe(separator.bottom)
  })
})

describe('Timeline.Item', () => {
  implementsClassName(Timeline.Item, classes.TimelineItem)

  it('renders with condensed prop', () => {
    const {container} = render(<Timeline.Item condensed />)
    expect(container).toMatchSnapshot()
  })

  it('connects badge centers across a comment and mixed densities, with a tail only when requested', () => {
    const timeline = ({tail, clipSidebar}: {tail?: boolean; clipSidebar?: 'end'} = {}) => (
      <Timeline connectorMode="item" clipSidebar={clipSidebar}>
        <Timeline.Item>
          <Timeline.Badge data-testid="first" />
          <Timeline.Body>
            Closed
            <p>Closing comment</p>
          </Timeline.Body>
        </Timeline.Item>
        <Timeline.Item condensed>
          <Timeline.Badge data-testid="middle" />
          <Timeline.Body>Reopened</Timeline.Body>
        </Timeline.Item>
        <Timeline.Item showConnectorLine={tail}>
          <Timeline.Badge data-testid="last" />
          <Timeline.Body>Active</Timeline.Body>
        </Timeline.Item>
      </Timeline>
    )
    const {rerender} = render(timeline())

    const centers = ['first', 'middle', 'last'].map(id => {
      const rect = page.getByTestId(id).element().getBoundingClientRect()
      return rect.top + rect.height / 2
    })
    const [first, middle, last] = page.getByRole('listitem').elements()

    for (const [index, item] of [first, middle].entries()) {
      const connector = getComputedStyle(item, '::before')
      const start = item.getBoundingClientRect().top + Number.parseFloat(connector.top)
      expect(start).toBeCloseTo(centers[index])
      expect(start + Number.parseFloat(connector.height)).toBeCloseTo(centers[index + 1])
    }
    expect(getComputedStyle(last, '::before').content).toBe('none')

    rerender(timeline({tail: true}))
    const tail = getComputedStyle(last, '::before')
    const tailStart = last.getBoundingClientRect().top + Number.parseFloat(tail.top)
    expect(tailStart).toBeCloseTo(centers[2])
    expect(tailStart + Number.parseFloat(tail.height)).toBeCloseTo(
      page.getByRole('list').element().getBoundingClientRect().bottom,
    )

    rerender(timeline({tail: true, clipSidebar: 'end'}))
    expect(getComputedStyle(last, '::before').content).toBe('none')
    expect(getComputedStyle(last).paddingBottom).toBe('0px')
  })

  it('hides consecutive connectors independently without moving comments or the next badge', () => {
    const timeline = (showLine: boolean) => (
      <Timeline connectorMode="item">
        <Timeline.Item showConnectorLine={false}>
          <Timeline.Badge />
          <Timeline.Body>First</Timeline.Body>
        </Timeline.Item>
        <Timeline.Item showConnectorLine={showLine}>
          <Timeline.Badge />
          <Timeline.Body>
            Second
            <p>Closing comment</p>
          </Timeline.Body>
        </Timeline.Item>
        <Timeline.Item showConnectorLine>
          <Timeline.Badge data-testid="next" />
          <Timeline.Body>Next event</Timeline.Body>
        </Timeline.Item>
      </Timeline>
    )
    const {rerender} = render(timeline(false))
    const [first, second, next] = page.getByRole('listitem').elements()
    const comment = page.getByText('Closing comment').element()
    const badge = page.getByTestId('next').element()
    const {bottom} = comment.getBoundingClientRect()
    const {top} = badge.getBoundingClientRect()
    expect(top).toBeGreaterThan(bottom)
    expect(getComputedStyle(first, '::before').content).toBe('none')
    expect(getComputedStyle(second, '::before').content).toBe('none')
    expect(getComputedStyle(next, '::before').content).not.toBe('none')

    rerender(timeline(true))
    expect(getComputedStyle(first, '::before').content).toBe('none')
    expect(getComputedStyle(second, '::before').content).not.toBe('none')
    expect(comment.getBoundingClientRect().bottom).toBe(bottom)
    expect(badge.getBoundingClientRect().top).toBe(top)
  })

  it('adds the Timeline-Item class', () => {
    const {container} = render(<Timeline.Item />)
    expect(container.firstChild).toHaveClass('Timeline-Item')
  })
})

describe('Timeline.Badge', () => {
  implementsClassName(Timeline.Badge, classes.TimelineBadge)

  it('renders with variant prop', () => {
    const {container} = render(<Timeline.Badge variant="done" />)
    expect(container.querySelector(`.${classes.TimelineBadge}`)).toHaveAttribute('data-variant', 'done')
  })

  it('does not render data-variant when variant is omitted', () => {
    const {container} = render(<Timeline.Badge />)
    expect(container.querySelector(`.${classes.TimelineBadge}`)).not.toHaveAttribute('data-variant')
  })
})

describe('Timeline.Body', () => {
  implementsClassName(Timeline.Body, classes.TimelineBody)
})

describe('Timeline.Break', () => {
  implementsClassName(Timeline.Break, classes.TimelineBreak)
})

describe('Timeline.Actions', () => {
  implementsClassName(Timeline.Actions, classes.TimelineItemActions)

  it('renders children', async () => {
    render(
      <Timeline.Actions>
        <button type="button" data-testid="actions-child">
          Revert
        </button>
      </Timeline.Actions>,
    )
    await expect.element(page.getByTestId('actions-child')).toBeInTheDocument()
  })

  it('forwards additional props to the underlying element', () => {
    const {container} = render(<Timeline.Actions data-foo="bar" />)
    expect(container.firstChild).toHaveAttribute('data-foo', 'bar')
  })
})

describe('Timeline.Avatar', () => {
  implementsClassName(Timeline.Avatar, classes.TimelineItemAvatar)

  it('renders children', async () => {
    render(
      <Timeline.Avatar>
        <span data-testid="avatar-child">avatar</span>
      </Timeline.Avatar>,
    )
    await expect.element(page.getByTestId('avatar-child')).toBeInTheDocument()
  })

  it('forwards additional props to the underlying element', () => {
    const {container} = render(<Timeline.Avatar data-foo="bar" />)
    expect(container.firstChild).toHaveAttribute('data-foo', 'bar')
  })
})
