import {cdp, page} from 'vitest/browser'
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

  it.each([undefined, true, false])(
    'shows the connector in forced-colors mode (showTrailingConnector: %s)',
    async showTrailingConnector => {
      render(
        <>
          <Timeline showTrailingConnector={showTrailingConnector}>
            <Timeline.Item>
              <Timeline.Badge />
              <Timeline.Body>First event</Timeline.Body>
            </Timeline.Item>
            <Timeline.Item condensed>
              <Timeline.Badge />
              <Timeline.Body>Second event</Timeline.Body>
            </Timeline.Item>
            <Timeline.Item>
              <Timeline.Body>Third event</Timeline.Body>
            </Timeline.Item>
          </Timeline>
          <div data-testid="system-colors" style={{color: 'CanvasText', backgroundColor: 'Canvas'}} />
        </>,
      )
      const items = page.getByRole('listitem').elements()
      const probe = page.getByTestId('system-colors').element()
      const original = items.map(item => getComputedStyle(item, '::before').backgroundColor)
      const session = cdp()

      try {
        await session.send('Emulation.setEmulatedMedia', {
          features: [{name: 'forced-colors', value: 'active'}],
        })
        await expect.poll(() => window.matchMedia('(forced-colors: active)').matches).toBe(true)

        const systemText = getComputedStyle(probe).color
        const systemBackground = getComputedStyle(probe).backgroundColor
        expect(systemText).not.toBe(systemBackground)

        for (const [index, item] of items.entries()) {
          const connector = getComputedStyle(item, '::before')
          if (showTrailingConnector === false && index === items.length - 1) {
            expect(connector.content).toBe('none')
          } else {
            expect(connector.content).not.toBe('none')
            expect(connector.backgroundColor).toBe(systemText)
            expect(connector.backgroundColor).not.toBe(systemBackground)
            expect(connector.width).toBe('2px')
          }
        }
        expect(getComputedStyle(items[1], '::before').maskImage).toContain('linear-gradient')
      } finally {
        await session.send('Emulation.setEmulatedMedia', {features: []})
      }

      await expect.poll(() => window.matchMedia('(forced-colors: active)').matches).toBe(false)
      expect(items.map(item => getComputedStyle(item, '::before').backgroundColor)).toEqual(original)
    },
  )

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

  it('opts into badge-to-badge connectors only when showTrailingConnector is set', () => {
    const timeline = (showTrailingConnector?: boolean, clipSidebar?: 'start') => (
      <Timeline showTrailingConnector={showTrailingConnector} clipSidebar={clipSidebar}>
        <Timeline.Item>
          <Timeline.Badge data-testid="badge" />
          <Timeline.Body>Event</Timeline.Body>
        </Timeline.Item>
      </Timeline>
    )
    const {rerender} = render(timeline())
    const list = page.getByRole('list').element()
    const item = page.getByRole('listitem').element()
    const lineStart = () => item.getBoundingClientRect().top + Number.parseFloat(getComputedStyle(item, '::before').top)
    const badgeCenter = () => {
      const rect = page.getByTestId('badge').element().getBoundingClientRect()
      return rect.top + rect.height / 2
    }

    expect(list).not.toHaveAttribute('data-trailing-connector')
    expect(getComputedStyle(item).paddingTop).toBe('16px')
    expect(lineStart()).toBe(item.getBoundingClientRect().top)

    rerender(timeline(true))
    expect(list).toHaveAttribute('data-trailing-connector', 'true')
    expect(getComputedStyle(item).paddingTop).toBe('0px')
    expect(lineStart()).toBeCloseTo(badgeCenter())

    rerender(timeline(false, 'start'))
    expect(list).toHaveAttribute('data-trailing-connector', 'false')
    expect(getComputedStyle(item).paddingTop).toBe('0px')
    expect(item.getBoundingClientRect().top).toBe(list.getBoundingClientRect().top)
  })

  it('connects badges past comments and mixed densities, stops at a break, and lets the timeline control the tail', () => {
    const timeline = (showTrailingConnector: boolean, clipSidebar?: 'end') => (
      <Timeline showTrailingConnector={showTrailingConnector} clipSidebar={clipSidebar}>
        <Timeline.Item>
          <Timeline.Badge data-testid="closed" />
          <Timeline.Body>
            Closed
            <p>Closing comment</p>
          </Timeline.Body>
        </Timeline.Item>
        <Timeline.Break data-testid="break" />
        <Timeline.Item condensed>
          <Timeline.Badge data-testid="reopened" />
          <Timeline.Body>Reopened</Timeline.Body>
        </Timeline.Item>
        <Timeline.Item>
          <Timeline.Badge data-testid="last" />
          <Timeline.Body>
            Active
            <p>Final comment</p>
          </Timeline.Body>
        </Timeline.Item>
      </Timeline>
    )
    const {rerender} = render(timeline(false))
    const items = page.getByRole('listitem').elements()
    const last = items[2]
    const separator = page.getByTestId('break').element().getBoundingClientRect()
    const centers = ['closed', 'reopened', 'last'].map(id => {
      const rect = page.getByTestId(id).element().getBoundingClientRect()
      return rect.top + rect.height / 2
    })
    const line = (item: Element) => {
      const connector = getComputedStyle(item, '::before')
      const start = item.getBoundingClientRect().top + Number.parseFloat(connector.top)
      return {start, end: start + Number.parseFloat(connector.height), content: connector.content}
    }

    expect(items[1].getBoundingClientRect().top).toBe(separator.bottom)
    // A break means the history stopped: the line runs down to the separator,
    // and the next line starts at the badge after it.
    expect(line(items[0]).start).toBeCloseTo(centers[0])
    expect(line(items[0]).end).toBeCloseTo(separator.top)
    expect(line(items[1]).start).toBeCloseTo(centers[1])
    expect(line(items[1]).start).toBeGreaterThan(separator.bottom)
    expect(line(items[1]).end).toBeCloseTo(centers[2])
    expect(line(last).content).toBe('none')
    expect(getComputedStyle(last).paddingBottom).toBe('16px')

    rerender(timeline(true))
    expect(line(last).start).toBeCloseTo(centers[2])
    expect(line(last).end).toBeGreaterThan(page.getByText('Final comment').element().getBoundingClientRect().bottom)
    expect(line(last).end).toBeCloseTo(last.getBoundingClientRect().bottom)

    rerender(timeline(true, 'end'))
    expect(line(last).content).toBe('none')
    expect(getComputedStyle(last).paddingBottom).toBe('0px')
    expect(line(items[1]).end).toBeCloseTo(centers[2])
  })

  it('applies the tail and end clipping to the last event even when a break follows it', () => {
    const events = (
      <>
        <Timeline.Item condensed>
          <Timeline.Badge />
          <Timeline.Body>Final comment</Timeline.Body>
        </Timeline.Item>
        <Timeline.Break />
      </>
    )
    const {rerender} = render(<Timeline showTrailingConnector={false}>{events}</Timeline>)
    const item = page.getByRole('listitem').element()
    expect(getComputedStyle(item, '::before').content).toBe('none')

    rerender(<Timeline showTrailingConnector>{events}</Timeline>)
    const line = getComputedStyle(item, '::before')
    expect(line.content).not.toBe('none')
    expect(Number.parseFloat(line.top) + Number.parseFloat(line.height)).toBeCloseTo(
      item.getBoundingClientRect().height,
    )

    rerender(
      <Timeline showTrailingConnector clipSidebar="end">
        {events}
      </Timeline>,
    )
    expect(getComputedStyle(item, '::before').content).toBe('none')
    expect(getComputedStyle(item).paddingBottom).toBe('0px')
  })

  it('hides the connector behind transparent condensed badges', () => {
    render(
      <Timeline showTrailingConnector>
        <Timeline.Item>
          <Timeline.Badge />
          <Timeline.Body>Closed</Timeline.Body>
        </Timeline.Item>
        <Timeline.Item condensed>
          <Timeline.Badge data-testid="reopened" />
          <Timeline.Body>Reopened</Timeline.Body>
        </Timeline.Item>
        <Timeline.Item condensed>
          <Timeline.Badge data-testid="commit" />
          <Timeline.Body>Commit</Timeline.Body>
        </Timeline.Item>
        <Timeline.Item condensed>
          <Timeline.Body>No badge</Timeline.Body>
        </Timeline.Item>
      </Timeline>,
    )
    const items = page.getByRole('listitem').elements()
    const probe = document.body.appendChild(document.createElement('div'))
    const rail = (item: Element) => {
      const style = getComputedStyle(item, '::before')
      const top = item.getBoundingClientRect().top + Number.parseFloat(style.top)
      // Custom properties keep their calc() text, so let the browser resolve them.
      const value = (name: string) => {
        probe.style.marginTop = style.getPropertyValue(name) || '0px'
        return Number.parseFloat(getComputedStyle(probe).marginTop)
      }
      return {
        top,
        end: top + Number.parseFloat(style.height),
        gapStart: value('--timeline-rail-gap-start'),
        gapEnd: value('--timeline-rail-gap-end'),
        tailGap: value('--timeline-rail-tail-gap'),
      }
    }
    const badge = (id: string) => page.getByTestId(id).element().getBoundingClientRect()

    // Each line's last segment is cut where it enters the next condensed badge.
    for (const [index, id] of [
      [0, 'reopened'],
      [1, 'commit'],
    ] as const) {
      const line = rail(items[index])
      expect(line.end - line.tailGap).toBeCloseTo(badge(id).top)
    }
    // Each condensed line is cut over its own badge, as main does for the legacy rail.
    for (const [index, id] of [
      [1, 'reopened'],
      [2, 'commit'],
    ] as const) {
      const line = rail(items[index])
      expect(line.top + line.gapStart).toBeCloseTo(badge(id).top)
      expect(line.top + line.gapEnd).toBeCloseTo(badge(id).bottom)
    }
    // Without a badge there is nothing to hide, so the incoming line stays whole.
    expect(rail(items[2]).tailGap).toBe(0)
    probe.remove()
  })

  it('connects the previous last badge to a newly appended event', () => {
    const timeline = (reopened: boolean) => (
      <Timeline showTrailingConnector={reopened}>
        <Timeline.Item>
          <Timeline.Badge data-testid="closed" />
          <Timeline.Body>Closed</Timeline.Body>
        </Timeline.Item>
        {reopened ? (
          <Timeline.Item>
            <Timeline.Badge data-testid="reopened" />
            <Timeline.Body>Reopened</Timeline.Body>
          </Timeline.Item>
        ) : null}
      </Timeline>
    )
    const {rerender} = render(timeline(false))
    const closed = page.getByRole('listitem').element()
    expect(getComputedStyle(closed, '::before').content).toBe('none')

    rerender(timeline(true))
    const connector = getComputedStyle(closed, '::before')
    const rect = page.getByTestId('reopened').element().getBoundingClientRect()
    expect(connector.content).not.toBe('none')
    expect(
      closed.getBoundingClientRect().top + Number.parseFloat(connector.top) + Number.parseFloat(connector.height),
    ).toBeCloseTo(rect.top + rect.height / 2)
  })

  it('keeps connectors and avatars on badge centers at a non-default root font size', () => {
    const root = document.documentElement
    const originalFontSize = root.style.fontSize
    root.style.fontSize = '20px'
    try {
      render(
        <Timeline showTrailingConnector>
          <Timeline.Item>
            <Timeline.Avatar data-testid="avatar">A</Timeline.Avatar>
            <Timeline.Badge data-testid="first" />
            <Timeline.Body>Closed</Timeline.Body>
          </Timeline.Item>
          <Timeline.Item condensed>
            <Timeline.Badge data-testid="second" />
            <Timeline.Body>Reopened</Timeline.Body>
          </Timeline.Item>
          <Timeline.Item>
            <Timeline.Badge data-testid="third" />
            <Timeline.Body>Active</Timeline.Body>
          </Timeline.Item>
          <Timeline.Break data-testid="break" />
        </Timeline>,
      )
      const center = (id: string) => {
        const rect = page.getByTestId(id).element().getBoundingClientRect()
        return rect.top + rect.height / 2
      }
      const items = page.getByRole('listitem').elements()

      // The break follows the root size, so this proves the larger root applied.
      expect(page.getByTestId('break').element().getBoundingClientRect().height).toBe(30)
      expect(center('avatar')).toBeCloseTo(center('first'))
      for (const [index, [from, to]] of [
        ['first', 'second'],
        ['second', 'third'],
      ].entries()) {
        const connector = getComputedStyle(items[index], '::before')
        const start = items[index].getBoundingClientRect().top + Number.parseFloat(connector.top)
        expect(start).toBeCloseTo(center(from))
        expect(start + Number.parseFloat(connector.height)).toBeCloseTo(center(to))
      }
    } finally {
      root.style.fontSize = originalFontSize
    }
  })
})

describe('Timeline.Item', () => {
  implementsClassName(Timeline.Item, classes.TimelineItem)

  it('renders with condensed prop', () => {
    const {container} = render(<Timeline.Item condensed />)
    expect(container).toMatchSnapshot()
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

  it.each([false, true])('aligns with badged items when the item has no badge (condensed: %s)', condensed => {
    render(
      <Timeline>
        <Timeline.Item condensed={condensed}>
          <Timeline.Badge>B</Timeline.Badge>
          <Timeline.Avatar>A</Timeline.Avatar>
          <Timeline.Body data-testid="with-badge">Event with a badge</Timeline.Body>
        </Timeline.Item>
        <Timeline.Item condensed={condensed} data-testid="item-without-badge">
          <Timeline.Body data-testid="without-badge">Event without a badge</Timeline.Body>
        </Timeline.Item>
      </Timeline>,
    )

    const withBadge = page.getByTestId('with-badge').element().getBoundingClientRect()
    const withoutBadge = page.getByTestId('without-badge').element().getBoundingClientRect()
    expect(withoutBadge.left).toBeCloseTo(withBadge.left, 0)

    const rail = getComputedStyle(page.getByTestId('item-without-badge').element(), '::before')
    expect(rail.display).toBe('block')
    expect(rail.top).toBe('0px')
    expect(rail.bottom).toBe('0px')
  })
})

describe('Timeline.Break', () => {
  implementsClassName(Timeline.Break, classes.TimelineBreak)
})

describe('Timeline.Actions', () => {
  implementsClassName(Timeline.Actions, classes.TimelineItemActions)

  it.each([false, true])('aligns wrapped actions with the body in a narrow timeline (has badge: %s)', hasBadge => {
    render(
      <Timeline style={{width: 320}}>
        <Timeline.Item condensed>
          {hasBadge && <Timeline.Badge>B</Timeline.Badge>}
          <Timeline.Actions>
            <button type="button">View details</button>
          </Timeline.Actions>
          <Timeline.Body>Example event</Timeline.Body>
        </Timeline.Item>
      </Timeline>,
    )

    const body = page.getByText('Example event').element().getBoundingClientRect()
    const action = page.getByRole('button', {name: 'View details'}).element().getBoundingClientRect()
    expect(action.top).toBeGreaterThan(body.bottom)
    expect(action.left).toBeCloseTo(body.left, 0)
  })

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
