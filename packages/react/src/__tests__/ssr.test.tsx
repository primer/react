/**
 * Tests that run in a real server environment, where there is no `document`.
 * @vitest-environment node
 */
import {describe, expect, it} from 'vitest'
import {renderToString} from 'react-dom/server'
import Portal from '../Portal'
import Breadcrumbs from '../Breadcrumbs'
import {Card} from '../Card'

describe('server rendering', () => {
  it('has no DOM available', () => {
    expect(typeof document).toEqual('undefined')
  })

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

  it('labels a Card section with a nested heading before hydration', () => {
    const html = renderToString(
      <Card as="section">
        <div>
          <Card.Heading>Custom</Card.Heading>
        </div>
      </Card>,
    )
    const labelledBy = html.match(/<section[^>]*aria-labelledby="([^"]+)"/)?.[1]
    const headingId = html.match(/<h3[^>]*id="([^"]+)"/)?.[1]
    expect(labelledBy).toBeDefined()
    expect(labelledBy).toBe(headingId)
  })
})
