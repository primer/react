/**
 * Tests that run in a real server environment, where there is no `document`.
 * @vitest-environment node
 */
import {describe, expect, it} from 'vitest'
import {renderToString} from 'react-dom/server'
import Portal from '../Portal'
import Breadcrumbs from '../Breadcrumbs'
import ExperimentalRelativeTime from '../RelativeTime/ExperimentalRelativeTime'
import {RelativeTimeProvider} from '../RelativeTime/RelativeTimeProvider'

describe('server rendering', () => {
  it('has no DOM available', () => {
    expect(typeof document).toEqual('undefined')
  })

  it('renders native relative time without browser globals', () => {
    const html = renderToString(
      <RelativeTimeProvider referenceTime={Date.parse('2024-03-07T12:23:48.123Z')} lang="en" timeZone="UTC">
        <ExperimentalRelativeTime datetime="2024-03-07T12:22:48.123Z" />
      </RelativeTimeProvider>,
    )
    expect(html).toContain('1 minute ago</time>')
    expect(html).toContain('title="Mar 7, 2024, 12:22 PM UTC"')
    expect(html).not.toContain('relative-time')
  })

  it.each(['2024-03-07T00:30:00Z', '2024-03-07T00:30:00'])(
    'uses the same absolute fallback regardless of the server time zone: %s',
    datetime => {
      const oldTimeZone = process.env.TZ
      const ui = <ExperimentalRelativeTime datetime={datetime} />
      try {
        process.env.TZ = 'Pacific/Auckland'
        const first = renderToString(ui)
        process.env.TZ = 'America/Los_Angeles'
        expect(renderToString(ui)).toBe(first)
        expect(first).toContain('Mar 7, 2024</time>')
      } finally {
        if (oldTimeZone === undefined) delete process.env.TZ
        else process.env.TZ = oldTimeZone
      }
    },
  )

  it('renders Portal without touching the DOM', () => {
    // React's server renderer throws when it encounters a portal, so `Portal` must
    // render nothing, and must not create its host element, while server rendering.
    expect(renderToString(<Portal>portal content</Portal>)).toEqual('')
  })

  it('renders the Breadcrumbs overflow menu without layout', () => {
    // At most four crumbs are shown, so the server markup is collapsed before hydration.
    const html = renderToString(
      <Breadcrumbs overflow="menu">
        {['a', 'b', 'c', 'd', 'e', 'f'].map(label => (
          <Breadcrumbs.Item key={label} href="#">
            {label}
          </Breadcrumbs.Item>
        ))}
      </Breadcrumbs>,
    )
    expect(html.match(/<a /g)).toHaveLength(4)
    expect(html).toContain('2 more breadcrumb items')
  })

  it('renders a hidden Breadcrumbs overflow menu for the pre-hydration narrow rule', () => {
    const html = renderToString(
      <Breadcrumbs overflow="menu">
        {['a', 'b', 'c'].map(label => (
          <Breadcrumbs.Item key={label} href="#">
            {label}
          </Breadcrumbs.Item>
        ))}
      </Breadcrumbs>,
    )
    expect(html).toMatch(/<li[^>]*data-overflow-menu=""[^>]*hidden=""/)
    expect(html).toContain('data-narrow-collapse')
    expect(html).not.toContain('data-hydrated')
  })
})
