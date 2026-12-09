import {act, cleanup, render} from '@testing-library/react'
import {createRef, StrictMode, type ReactElement} from 'react'
import {hydrateRoot, type Root} from 'react-dom/client'
import {renderToString} from 'react-dom/server'
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest'
import {page} from 'vitest/browser'
import ExperimentalRelativeTime from './ExperimentalRelativeTime'
import {RelativeTimeProvider} from './RelativeTimeProvider'
import {implementsClassName} from '../utils/testing'

const referenceTime = Date.parse('2024-03-07T12:23:48.123Z')
const datetime = '2024-03-07T12:22:48.123Z'

describe('ExperimentalRelativeTime', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(referenceTime)
  })

  afterEach(() => {
    cleanup()
    vi.useRealTimers()
    vi.restoreAllMocks()
  })

  implementsClassName(ExperimentalRelativeTime)

  it('renders a semantic time and forwards DOM props and refs', () => {
    const ref = createRef<HTMLTimeElement>()
    render(
      <ExperimentalRelativeTime ref={ref} datetime={datetime} id="timestamp" aria-label="Updated" className="custom" />,
    )
    const time = page.getByLabelText('Updated').element()
    expect(time).toBeInstanceOf(HTMLTimeElement)
    expect(ref.current).toBe(time)
    expect(time).toHaveAttribute('datetime', datetime)
    expect(time).toHaveAttribute('data-component', 'RelativeTime')
    expect(time).toHaveAttribute('id', 'timestamp')
    expect(time).toHaveClass('custom')
    expect(time.shadowRoot).toBeNull()
    expect(time).not.toHaveAttribute('format')
  })

  it.each([
    ['auto', '1 minute ago'],
    ['relative', '1 minute ago'],
    ['duration', '1 minute'],
    ['elapsed', '1m'],
    ['micro', '1m'],
    ['datetime', 'Thu, Mar 7'],
  ] as const)('supports the %s format', (format, expected) => {
    const {container} = render(<ExperimentalRelativeTime datetime={datetime} format={format} />)
    expect(container.textContent).toBe(expected)
  })

  it('formats weeks instead of dropping the rounded unit', () => {
    const {container} = render(<ExperimentalRelativeTime date={new Date(referenceTime - 7 * 86_400_000)} />)
    expect(container.textContent).toBe('last week')
  })

  it.each([
    {now: '2025-01-05T12:00:00Z', date: '2024-01-05T12:00:00Z'},
    {now: '2024-01-05T12:00:00Z', date: '2025-01-05T12:00:00Z'},
    {now: '2025-01-01T12:00:00Z', date: '2024-01-02T12:00:00Z'},
    {now: '2024-12-31T12:00:00Z', date: '2026-01-01T12:00:00Z'},
  ])('does not count calendar-year boundaries as elapsed years: $now / $date', ({now, date}) => {
    vi.setSystemTime(new Date(now))
    const ui = <ExperimentalRelativeTime datetime={date} referenceTime={Date.parse(now)} format="micro" />
    const {container} = render(ui)
    expect(container.textContent).toBe('1y')
    expect(renderToString(ui)).toContain('1y</time>')
  })

  it.each([
    {now: '2024-02-28T12:00:00Z', date: '2023-02-28T12:00:00Z', text: '1y'},
    {now: '2024-02-29T12:00:00Z', date: '2023-02-28T12:00:00Z', text: '1y'},
    {now: '2024-03-01T12:00:00Z', date: '2023-02-28T12:00:00Z', text: '1y'},
    {now: '2024-02-29T12:00:00Z', date: '2025-02-28T12:00:00Z', text: '1y'},
    {now: '2020-02-29T12:00:00Z', date: '2024-02-29T12:00:00Z', text: '4y'},
  ])('does not move ages backwards on a leap-day reference: $now / $date', ({now, date, text}) => {
    vi.setSystemTime(new Date(now))
    const ui = <ExperimentalRelativeTime datetime={date} referenceTime={Date.parse(now)} format="micro" />
    const {container} = render(ui)
    expect(container.textContent).toBe(text)
    expect(renderToString(ui)).toContain(`${text}</time>`)
  })

  it('supports style and precision', () => {
    const {container, rerender} = render(<ExperimentalRelativeTime datetime={datetime} formatStyle="short" />)
    expect(container.textContent).toBe('1 min. ago')
    rerender(<ExperimentalRelativeTime datetime={datetime} format="duration" precision="hour" />)
    expect(container.textContent).toBe('0 hours')
  })

  it('constrains tense', () => {
    const {container} = render(<ExperimentalRelativeTime datetime={datetime} tense="future" />)
    expect(container.textContent).toBe('now')
  })

  it('supports threshold, empty prefix, and invalid-threshold fallback', () => {
    const {container, rerender} = render(<ExperimentalRelativeTime datetime={datetime} threshold="PT0S" prefix="" />)
    expect(container.textContent).toBe('Mar 7')
    rerender(<ExperimentalRelativeTime datetime={datetime} threshold="not a duration" />)
    expect(container.textContent).toBe('1 minute ago')
  })

  it('omits empty date fields instead of restoring defaults', () => {
    const {container} = render(
      <ExperimentalRelativeTime datetime={datetime} format="datetime" weekday="" day="" month="long" year="numeric" />,
    )
    expect(container.textContent).toBe('March 2024')
  })

  it('uses the explicit locale and time zone for text and title', () => {
    const {container} = render(
      <ExperimentalRelativeTime
        datetime="2024-03-07T00:30:00Z"
        format="datetime"
        lang="fr"
        timeZone="America/Los_Angeles"
      />,
    )
    expect(container.textContent).toContain('6 mars')
    expect(container.firstChild).toHaveAttribute('title', expect.stringContaining('6 mars 2024'))
    expect(container.firstChild).not.toHaveAttribute('timeZone')
  })

  it('omits English calendar prefixes for non-English locales while preserving overrides', () => {
    const props = {datetime, referenceTime, lang: 'fr', threshold: 'P0D'} as const
    const {container, rerender} = render(<ExperimentalRelativeTime {...props} />)
    expect(container.textContent).toBe('7 mars')
    expect(renderToString(<ExperimentalRelativeTime {...props} />)).toContain('7 mars</time>')
    rerender(<ExperimentalRelativeTime {...props} prefix="le" />)
    expect(container.textContent).toBe('le 7 mars')
  })

  it('uses the supplied hour cycle for date formatting and generated titles', () => {
    const {container} = render(
      <ExperimentalRelativeTime
        datetime="2024-03-07T00:30:00Z"
        format="datetime"
        hour="numeric"
        minute="2-digit"
        hourCycle="h23"
      />,
    )
    expect(container.textContent).toContain('00:30')
    expect(container.firstChild).toHaveAttribute('title', expect.stringContaining('00:30'))
    expect(container.firstChild).not.toHaveAttribute('hourCycle')
  })

  it('shares the hour cycle in SSR and provider-based absolute formatting', () => {
    const ui = (
      <RelativeTimeProvider referenceTime={referenceTime} hourCycle="h23" preferAbsoluteTime>
        <ExperimentalRelativeTime datetime="2024-03-07T00:30:00Z" />
      </RelativeTimeProvider>
    )
    expect(renderToString(ui)).toContain('Today 00:30 UTC</time>')
    const {container} = render(ui)
    expect(container.textContent).toBe('Today 00:30 UTC')
  })

  it('keeps the year when the displayed date belongs to a different local year', () => {
    vi.setSystemTime(new Date('2025-01-02T12:00:00Z'))
    const {container} = render(
      <ExperimentalRelativeTime datetime="2025-01-01T00:30:00Z" format="datetime" timeZone="America/Los_Angeles" />,
    )
    expect(container.textContent).toBe('Tue, Dec 31, 2024')
  })

  it('omits the year when the dates share a local year despite different UTC years', () => {
    vi.setSystemTime(new Date('2025-01-01T00:30:00Z'))
    const {container} = render(
      <ExperimentalRelativeTime datetime="2024-12-31T18:00:00Z" format="datetime" timeZone="America/Los_Angeles" />,
    )
    expect(container.textContent).toBe('Tue, Dec 31')
  })

  it('preserves explicit titles, including empty titles, and honors noTitle', () => {
    const {container, rerender} = render(<ExperimentalRelativeTime datetime={datetime} noTitle />)
    expect(container.firstChild).not.toHaveAttribute('title')
    rerender(<ExperimentalRelativeTime datetime={datetime} title="Custom" noTitle />)
    expect(container.firstChild).toHaveAttribute('title', 'Custom')
    rerender(<ExperimentalRelativeTime datetime={datetime} title="" />)
    expect(container.firstChild).toHaveAttribute('title', '')
  })

  it.each([undefined, null, new Date('invalid')])('handles missing or invalid dates: %s', date => {
    const {container} = render(<ExperimentalRelativeTime date={date}>Unavailable</ExperimentalRelativeTime>)
    expect(container.textContent).toBe('Unavailable')
    expect(container.firstChild).not.toHaveAttribute('datetime')
    expect(container.firstChild).not.toHaveAttribute('title')
  })

  it('gives datetime precedence and omits invalid datetime values', () => {
    const {container} = render(
      <ExperimentalRelativeTime date={new Date()} datetime="invalid">
        Unavailable
      </ExperimentalRelativeTime>,
    )
    expect(container.textContent).toBe('Unavailable')
    expect(container.firstChild).not.toHaveAttribute('datetime')
  })

  it('responds to date changes and updates text and callback without replacing the node', () => {
    const onRelativeTimeUpdated = vi.fn()
    const {container, rerender} = render(
      <ExperimentalRelativeTime datetime={datetime} onRelativeTimeUpdated={onRelativeTimeUpdated} />,
    )
    const time = container.firstChild
    rerender(
      <ExperimentalRelativeTime datetime="2024-03-07T12:21:48.123Z" onRelativeTimeUpdated={onRelativeTimeUpdated} />,
    )
    expect(container.firstChild).toBe(time)
    expect(container.textContent).toBe('2 minutes ago')
    expect(onRelativeTimeUpdated).toHaveBeenLastCalledWith(
      expect.objectContaining({oldText: '1 minute ago', newText: '2 minutes ago'}),
    )
  })

  it('formats against referenceTime without timers when live is false', () => {
    const {container, rerender} = render(
      <RelativeTimeProvider referenceTime={referenceTime - 5 * 60_000} live={false}>
        <ExperimentalRelativeTime datetime={datetime} />
      </RelativeTimeProvider>,
    )
    expect(container.textContent).toBe('in 4 minutes')
    expect(vi.getTimerCount()).toBe(0)
    act(() => vi.advanceTimersByTime(60 * 60_000))
    expect(container.textContent).toBe('in 4 minutes')

    rerender(
      <RelativeTimeProvider referenceTime={referenceTime - 5 * 60_000} live={false}>
        <ExperimentalRelativeTime datetime={datetime} live />
      </RelativeTimeProvider>,
    )
    expect(container.textContent).toBe('1 hour ago')
    expect(vi.getTimerCount()).toBe(1)
  })

  it.each([undefined, '2020-01-01T00:00:00Z'])(
    'refreshes an idle or hourly clock when the date changes: %s',
    initialDatetime => {
      const {container, rerender} = render(<ExperimentalRelativeTime datetime={initialDatetime} />)
      vi.setSystemTime(referenceTime + 10 * 60_000)
      rerender(<ExperimentalRelativeTime date={new Date(referenceTime + 5 * 60_000)} />)
      expect(container.textContent).toBe('5 minutes ago')
    },
  )

  it('updates live text, dispatches bubbling events, and cleans up on unmount', () => {
    const callback = vi.fn()
    const bubbled = vi.fn()
    const {container, unmount} = render(
      <StrictMode>
        <ExperimentalRelativeTime date={new Date(referenceTime)} onRelativeTimeUpdated={callback} />
      </StrictMode>,
    )
    container.addEventListener('relative-time-updated', bubbled)
    expect(container.textContent).toBe('now')
    act(() => vi.advanceTimersByTime(10_000))
    expect(container.textContent).toBe('10 seconds ago')
    expect(callback).toHaveBeenCalledTimes(1)
    expect(bubbled).toHaveBeenCalledTimes(1)
    expect(callback).toHaveBeenCalledWith(
      expect.objectContaining({
        oldText: 'now',
        newText: '10 seconds ago',
        bubbles: true,
        composed: true,
        oldTitle: expect.any(String),
        newTitle: expect.any(String),
        target: container.firstChild,
      }),
    )
    unmount()
    expect(vi.getTimerCount()).toBe(0)
    act(() => vi.advanceTimersByTime(60_000))
    expect(callback).toHaveBeenCalledTimes(1)
  })

  it('increases update frequency as a future date approaches', () => {
    const {container} = render(<ExperimentalRelativeTime date={new Date(referenceTime + 3_601_000)} />)
    expect(container.textContent).toBe('in 1 hour')
    // Advance in separate commits to exercise the changing cadence, not only the clock.
    act(() => vi.advanceTimersByTime(3_550_000))
    act(() => vi.advanceTimersByTime(50_000))
    expect(container.textContent).toBe('now')
    act(() => vi.advanceTimersByTime(11_000))
    expect(container.textContent).toBe('10 seconds ago')
  })

  it('honors provider absolute-time preference without changing duration formats', () => {
    const {container, rerender} = render(
      <RelativeTimeProvider preferAbsoluteTime>
        <ExperimentalRelativeTime datetime={datetime} />
      </RelativeTimeProvider>,
    )
    expect(container.textContent).toBe('Today 12:22 PM UTC')
    rerender(
      <RelativeTimeProvider preferAbsoluteTime>
        <ExperimentalRelativeTime datetime={datetime} format="elapsed" />
      </RelativeTimeProvider>,
    )
    expect(container.textContent).toBe('1m')
    rerender(
      <RelativeTimeProvider preferAbsoluteTime={false}>
        <ExperimentalRelativeTime datetime={datetime} />
      </RelativeTimeProvider>,
    )
    expect(container.textContent).toBe('1 minute ago')
  })

  it('formats absolute timestamps using the configured zone around midnight', () => {
    const {container} = render(
      <ExperimentalRelativeTime datetime="2024-03-07T00:30:00Z" preferAbsoluteTime timeZone="Pacific/Auckland" />,
    )
    expect(container.textContent).toMatch(/^Mar 7, /)
    expect(container.textContent).not.toContain('Today')
  })

  it.each([
    {tense: 'past', offset: -60_000, text: '1m ago'},
    {tense: 'future', offset: 60_000, text: 'in 1m'},
    {tense: 'past', offset: 60_000, text: '1m ago'},
  ] as const)('preserves micro relative tense: $tense / $offset', ({tense, offset, text}) => {
    const {container} = render(
      <ExperimentalRelativeTime date={new Date(referenceTime + offset)} format="micro" tense={tense} />,
    )
    expect(container.textContent).toBe(text)
  })

  it.each([
    {formatStyle: 'long', text: '1 minute ago'},
    {formatStyle: 'short', text: '1 min. ago'},
    {formatStyle: 'narrow', text: '1m ago'},
  ] as const)('honors explicit $formatStyle style with micro tense', ({formatStyle, text}) => {
    const {container} = render(
      <ExperimentalRelativeTime datetime={datetime} format="micro" tense="past" formatStyle={formatStyle} />,
    )
    expect(container.textContent).toBe(text)
  })

  it('honors absolute-time preference for micro timestamps', () => {
    const {container, rerender} = render(
      <ExperimentalRelativeTime datetime={datetime} format="micro" tense="past" preferAbsoluteTime />,
    )
    expect(container.textContent).toBe('Today 12:22 PM UTC')
    rerender(<ExperimentalRelativeTime datetime={datetime} format="micro" tense="past" />)
    expect(container.textContent).toBe('1m ago')
  })

  it('uses calendar dates beyond an explicitly supplied micro threshold', () => {
    const date = new Date(referenceTime - 31 * 86_400_000)
    const {container, rerender} = render(
      <ExperimentalRelativeTime date={date} format="micro" tense="past" threshold="P30D" />,
    )
    expect(container.textContent).toMatch(/^on /)
    rerender(<ExperimentalRelativeTime date={date} format="micro" tense="past" />)
    expect(container.textContent).not.toMatch(/^on /)
    expect(container.textContent).toMatch(/ago$/)
  })

  it('updates at the micro threshold instead of waiting for the hourly timer', () => {
    const date = new Date(referenceTime - 30 * 86_400_000 + 1)
    const {container} = render(<ExperimentalRelativeTime date={date} format="micro" tense="past" threshold="P30D" />)
    expect(container.textContent).not.toMatch(/^on /)
    act(() => vi.advanceTimersByTime(1))
    expect(container.textContent).not.toMatch(/^on /)
    act(() => vi.advanceTimersByTime(1))
    expect(container.textContent).toMatch(/^on /)
  })

  it('uses the latest callback without notifying on callback identity changes', () => {
    const oldCallback = vi.fn()
    const newCallback = vi.fn()
    const {rerender} = render(
      <ExperimentalRelativeTime date={new Date(referenceTime)} onRelativeTimeUpdated={oldCallback} />,
    )
    rerender(<ExperimentalRelativeTime date={new Date(referenceTime)} onRelativeTimeUpdated={newCallback} />)
    expect(newCallback).not.toHaveBeenCalled()
    act(() => vi.advanceTimersByTime(10_000))
    expect(oldCallback).not.toHaveBeenCalled()
    expect(newCallback).toHaveBeenCalledTimes(1)
  })

  it('renders relative text on the server with a shared referenceTime', () => {
    const markup = renderToString(<ExperimentalRelativeTime datetime={datetime} referenceTime={referenceTime} />)
    expect(markup).toContain('1 minute ago</time>')
    expect(markup).toContain(datetime)
    expect(markup).not.toContain('referenceTime')
  })

  it('renders a deterministic absolute SSR fallback without referenceTime', () => {
    const ui = <ExperimentalRelativeTime datetime={datetime} />
    const first = renderToString(ui)
    vi.setSystemTime(new Date('2027-01-01T00:00:00Z'))
    expect(renderToString(ui)).toBe(first)
    expect(first).toContain('Mar 7, 2024</time>')
  })

  it('preserves explicit fallback children on the server, including zero and empty text', () => {
    expect(renderToString(<ExperimentalRelativeTime datetime={datetime}>{0}</ExperimentalRelativeTime>)).toContain(
      '>0</time>',
    )
    expect(renderToString(<ExperimentalRelativeTime datetime={datetime}>{''}</ExperimentalRelativeTime>)).toContain(
      '></time>',
    )
  })

  it('shares request-scoped inputs through a provider, allowing per-component overrides', () => {
    const markup = renderToString(
      <RelativeTimeProvider referenceTime={referenceTime} lang="fr" timeZone="America/Los_Angeles">
        <ExperimentalRelativeTime datetime={datetime} />
        <ExperimentalRelativeTime datetime={datetime} lang="en" />
      </RelativeTimeProvider>,
    )
    expect(markup).toContain('il y a 1 minute')
    expect(markup).toContain('1 minute ago')
    expect(renderToString(<ExperimentalRelativeTime datetime={datetime} />)).toContain('Mar 7, 2024</time>')
  })

  async function expectSafeHydration(ui: ReactElement) {
    const container = document.createElement('div')
    container.innerHTML = renderToString(ui)
    document.body.appendChild(container)
    const original = container.firstChild
    const errors: unknown[] = []
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {})
    let root: Root | undefined
    // Simulate delayed hydration crossing a year, date and relative-time boundary.
    vi.setSystemTime(new Date('2025-01-01T00:01:00Z'))
    try {
      await act(async () => {
        root = hydrateRoot(container, ui, {onRecoverableError: error => errors.push(error)})
      })
      expect(errors).toEqual([])
      expect(consoleError).not.toHaveBeenCalled()
      expect(container.firstChild).toBe(original)
      expect(container.firstChild).not.toHaveAttribute('suppressHydrationWarning')
    } finally {
      act(() => root?.unmount())
      container.remove()
    }
    return errors
  }

  it('hydrates safely when the server clock is unavailable', async () => {
    expect(await expectSafeHydration(<ExperimentalRelativeTime datetime={datetime} />)).toEqual([])
  })

  it('hydrates relative SSR text safely despite clock drift', async () => {
    expect(
      await expectSafeHydration(
        <RelativeTimeProvider referenceTime={referenceTime} lang="fr" timeZone="Pacific/Auckland">
          <ExperimentalRelativeTime datetime={datetime} />
        </RelativeTimeProvider>,
      ),
    ).toEqual([])
  })

  it('hydrates absolute-time preference without reading document settings', async () => {
    expect(
      await expectSafeHydration(
        <RelativeTimeProvider referenceTime={referenceTime} preferAbsoluteTime timeZone="America/Los_Angeles">
          <ExperimentalRelativeTime datetime={datetime} />
        </RelativeTimeProvider>,
      ),
    ).toEqual([])
  })

  it('hydrates caller-provided fallback markup safely', async () => {
    expect(
      await expectSafeHydration(
        <ExperimentalRelativeTime datetime={datetime}>
          <span>Server fallback</span>
        </ExperimentalRelativeTime>,
      ),
    ).toEqual([])
  })
})
