/**
 * Tests that run in a real server environment, where there is no `document`.
 * @vitest-environment node
 */
import {describe, expect, it, vi} from 'vitest'
import {renderToString} from 'react-dom/server'
import {PageLayout} from '../PageLayout'
import Portal from '../Portal'
import Breadcrumbs from '../Breadcrumbs'
import {Dialog} from '../Dialog/Dialog'

describe('server rendering', () => {
  it('has no DOM available', () => {
    expect(typeof document).toEqual('undefined')
  })

  it('uses default and controlled PageLayout widths without reading server storage', () => {
    const getItem = vi.fn(() => '420')
    vi.stubGlobal('localStorage', {getItem})
    try {
      const html = renderToString(
        <PageLayout>
          <PageLayout.Sidebar resizable currentWidth={360} onResizeEnd={vi.fn()}>
            Sidebar
          </PageLayout.Sidebar>
          <PageLayout.Content>Content</PageLayout.Content>
          <PageLayout.Pane resizable>Pane</PageLayout.Pane>
        </PageLayout>,
      )
      expect(getItem).not.toHaveBeenCalled()
      expect(html).toContain('--pane-width:296px')
      expect(html).toContain('--pane-width:360px')
      expect(html).toContain('aria-valuenow="296"')
      expect(html).toContain('aria-valuenow="360"')
    } finally {
      vi.unstubAllGlobals()
    }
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

  it('renders Dialog without reading the focused element', () => {
    expect(() => renderToString(<Dialog onClose={() => {}}>content</Dialog>)).not.toThrow()
  })
})
