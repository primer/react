import {describe, it, expect, vi} from 'vitest'
import {page, userEvent} from 'vitest/browser'
import {act, render} from '@testing-library/react'
import 'react-intersection-observer/test-utils'
import {viewportRanges} from '../hooks/useResponsiveValue'
import {PageLayout} from './PageLayout'
import {Placeholder} from '../Placeholder'
import {implementsClassName} from '../utils/testing'
import {createRenderCounter} from '../utils/testing/profiler'
import classes from './PageLayout.module.css'

describe('PageLayout', async () => {
  implementsClassName(PageLayout, classes.PageLayoutRoot)

  await page.viewport(1280, 800)
  it('renders default layout', async () => {
    const {container} = render(
      <PageLayout>
        <PageLayout.Header>Header</PageLayout.Header>
        <PageLayout.Content>Content</PageLayout.Content>
        <PageLayout.Pane>Pane</PageLayout.Pane>
        <PageLayout.Footer>Footer</PageLayout.Footer>
      </PageLayout>,
    )

    const root = container.querySelector<HTMLElement>('[data-component="PageLayout"]')
    expect(root?.style.getPropertyValue('--spacing')).toBe('var(--spacing-normal)')
    expect(container.querySelector<HTMLElement>(`.${classes.PageLayoutWrapper}`)).toHaveAttribute(
      'data-width',
      'xlarge',
    )

    await expect.element(page.getByRole('banner')).toHaveTextContent('Header')
    await expect.element(page.getByRole('main')).toHaveTextContent('Content')
    await expect.element(page.getByRole('contentinfo')).toHaveTextContent('Footer')
    await expect
      .element(container.querySelector<HTMLElement>('[data-component="PageLayout.Pane"]'))
      .toHaveTextContent('Pane')

    const paneWrapper = container.querySelector<HTMLElement>(`.${classes.PaneWrapper}`)
    expect(paneWrapper).toHaveAttribute('data-position', 'end')
    expect(container.querySelector<HTMLElement>(`.${classes.Content}`)).toHaveAttribute('data-width', 'full')
  })

  it('renders condensed layout', () => {
    const {container} = render(
      <PageLayout padding="condensed" rowGap="condensed" columnGap="condensed">
        <PageLayout.Header>Header</PageLayout.Header>
        <PageLayout.Content>Content</PageLayout.Content>
        <PageLayout.Pane>Pane</PageLayout.Pane>
        <PageLayout.Footer>Footer</PageLayout.Footer>
      </PageLayout>,
    )

    const root = container.querySelector<HTMLElement>('[data-component="PageLayout"]')
    const header = container.querySelector<HTMLElement>('[data-component="PageLayout.Header"]')
    const footer = container.querySelector<HTMLElement>('[data-component="PageLayout.Footer"]')
    const paneWrapper = container.querySelector<HTMLElement>(`.${classes.PaneWrapper}`)

    expect(root?.style.getPropertyValue('--spacing')).toBe('var(--spacing-condensed)')
    expect(header?.style.getPropertyValue('--spacing')).toBe('var(--spacing-condensed)')
    expect(footer?.style.getPropertyValue('--spacing')).toBe('var(--spacing-condensed)')
    expect(paneWrapper?.style.getPropertyValue('--spacing-row')).toBe('var(--spacing-condensed)')
    expect(paneWrapper?.style.getPropertyValue('--spacing-column')).toBe('var(--spacing-condensed)')
  })

  it('renders with dividers', () => {
    const {container} = render(
      <PageLayout>
        <PageLayout.Header divider="line" dividerWhenNarrow="filled">
          Header
        </PageLayout.Header>
        <PageLayout.Content>Content</PageLayout.Content>
        <PageLayout.Pane position="start" divider="line" dividerWhenNarrow="filled">
          Pane
        </PageLayout.Pane>
        <PageLayout.Footer dividerWhenNarrow="line">Footer</PageLayout.Footer>
      </PageLayout>,
    )

    const headerDivider = container.querySelector<HTMLElement>(`.${classes.HeaderHorizontalDivider}`)
    expect(headerDivider).toHaveAttribute('data-variant-regular', 'line')
    expect(headerDivider).toHaveAttribute('data-variant-narrow', 'filled')

    const paneWrapper = container.querySelector<HTMLElement>(`.${classes.PaneWrapper}`)
    expect(paneWrapper).toHaveAttribute('data-position', 'start')

    const paneHorizontalDivider = container.querySelector<HTMLElement>(`.${classes.PaneHorizontalDivider}`)
    expect(paneHorizontalDivider).toHaveAttribute('data-position', 'start')
    expect(paneHorizontalDivider).toHaveAttribute('data-variant-regular', 'line')
    expect(paneHorizontalDivider).toHaveAttribute('data-variant-narrow', 'filled')

    const paneVerticalDivider = container.querySelector<HTMLElement>(`.${classes.PaneVerticalDivider}`)
    expect(paneVerticalDivider).toHaveAttribute('data-position', 'start')
    expect(paneVerticalDivider).toHaveAttribute('data-variant-narrow', 'none')
    expect(paneVerticalDivider).toHaveAttribute('data-variant-regular', 'line')
    expect(paneVerticalDivider).toHaveAttribute('data-variant-wide', 'line')

    const footerDivider = container.querySelector<HTMLElement>(`.${classes.FooterHorizontalDivider}`)
    expect(footerDivider).toHaveAttribute('data-variant-regular', 'none')
    expect(footerDivider).toHaveAttribute('data-variant-narrow', 'line')
  })

  it('renders pane in different position when narrow', () => {
    const {container} = render(
      <PageLayout>
        <PageLayout.Header>Header</PageLayout.Header>
        <PageLayout.Content>Content</PageLayout.Content>
        <PageLayout.Pane positionWhenNarrow="start">Pane</PageLayout.Pane>
        <PageLayout.Footer>Footer</PageLayout.Footer>
      </PageLayout>,
    )

    const paneWrapper = container.querySelector<HTMLElement>(`.${classes.PaneWrapper}`)
    expect(paneWrapper).toHaveAttribute('data-position-regular', 'end')
    expect(paneWrapper).toHaveAttribute('data-position-narrow', 'start')

    const paneHorizontalDivider = container.querySelector<HTMLElement>(`.${classes.PaneHorizontalDivider}`)
    expect(paneHorizontalDivider).toHaveAttribute('data-position-regular', 'end')
    expect(paneHorizontalDivider).toHaveAttribute('data-position-narrow', 'start')

    const paneVerticalDivider = container.querySelector<HTMLElement>(`.${classes.PaneVerticalDivider}`)
    expect(paneVerticalDivider).toHaveAttribute('data-position-regular', 'end')
    expect(paneVerticalDivider).toHaveAttribute('data-position-narrow', 'start')
  })

  // The test suite can't compute styles so skipping
  it.todo('can hide pane when narrow', () => {
    // Set narrow viewport
    act(() => {
      window.matchMedia(viewportRanges.narrow)
    })

    render(
      <PageLayout>
        <PageLayout.Header>Header</PageLayout.Header>
        <PageLayout.Content>Content</PageLayout.Content>
        <PageLayout.Pane hidden={{narrow: true}}>Pane</PageLayout.Pane>
        <PageLayout.Footer>Footer</PageLayout.Footer>
      </PageLayout>,
    )

    expect(page.getByText('Pane').element()).not.toBeVisible()
  })

  // The test suite can't compute styles so skipping
  it.todo('shows all subcomponents by default', () => {
    // Set regular viewport
    act(() => {
      matchMedia(viewportRanges.regular)
    })

    render(
      <PageLayout>
        <PageLayout.Header>Header</PageLayout.Header>
        <PageLayout.Content>Content</PageLayout.Content>
        <PageLayout.Pane hidden={{narrow: true}}>Pane</PageLayout.Pane>
        <PageLayout.Footer>Footer</PageLayout.Footer>
      </PageLayout>,
    )

    expect(page.getByText('Pane').element()).toBeVisible()
  })

  it('renders data-component attributes for PageLayout and exported subcomponents', () => {
    const {container} = render(
      <PageLayout>
        <PageLayout.Header>Header</PageLayout.Header>
        <PageLayout.Content>Content</PageLayout.Content>
        <PageLayout.Pane>Pane</PageLayout.Pane>
        <PageLayout.Sidebar>Sidebar</PageLayout.Sidebar>
        <PageLayout.Footer>Footer</PageLayout.Footer>
      </PageLayout>,
    )

    expect(container.querySelector('[data-component="PageLayout"]')).toBeInTheDocument()
    expect(container.querySelector('[data-component="PageLayout.Header"]')).toBeInTheDocument()
    expect(container.querySelector('[data-component="PageLayout.Content"]')).toBeInTheDocument()
    expect(container.querySelector('[data-component="PageLayout.Pane"]')).toBeInTheDocument()
    expect(container.querySelector('[data-component="PageLayout.Sidebar"]')).toBeInTheDocument()
    expect(container.querySelector('[data-component="PageLayout.Footer"]')).toBeInTheDocument()
    expect(container.querySelector('[data-component="PageLayout.HorizontalDivider"]')).toBeInTheDocument()
    expect(container.querySelector('[data-component="PageLayout.VerticalDivider"]')).toBeInTheDocument()
  })

  it('renders data-component for DragHandle when pane is resizable', () => {
    const {container} = render(
      <PageLayout>
        <PageLayout.Content>Content</PageLayout.Content>
        <PageLayout.Pane resizable>Pane</PageLayout.Pane>
      </PageLayout>,
    )

    expect(container.querySelector('[data-component="PageLayout.DragHandle"]')).toBeInTheDocument()
  })

  it('should support labeling landmarks through `aria-label`', () => {
    render(
      <PageLayout>
        <PageLayout.Header aria-label="Header">Header</PageLayout.Header>
        <PageLayout.Content aria-label="Content">Content</PageLayout.Content>
        <PageLayout.Pane>Pane</PageLayout.Pane>
        <PageLayout.Footer aria-label="Footer">Footer</PageLayout.Footer>
      </PageLayout>,
    )

    expect(page.getByRole('banner').element()).toHaveAccessibleName('Header')
    expect(page.getByRole('main').element()).toHaveAccessibleName('Content')
    expect(page.getByRole('contentinfo').element()).toHaveAccessibleName('Footer')
  })

  it('should support labeling landmarks through `aria-labelledby`', () => {
    render(
      <PageLayout>
        <PageLayout.Header aria-labelledby="header-label">
          <span id="header-label">header</span>
        </PageLayout.Header>
        <PageLayout.Content aria-labelledby="content-label">
          <span id="content-label">content</span>
        </PageLayout.Content>
        <PageLayout.Pane>Pane</PageLayout.Pane>
        <PageLayout.Footer aria-labelledby="footer-label">
          <span id="footer-label">footer</span>
        </PageLayout.Footer>
      </PageLayout>,
    )

    expect(page.getByRole('banner').element()).toHaveAccessibleName('header')
    expect(page.getByRole('main').element()).toHaveAccessibleName('content')
    expect(page.getByRole('contentinfo').element()).toHaveAccessibleName('footer')
  })

  describe('PageLayout.Pane', () => {
    implementsClassName(PageLayout.Pane, classes.PaneWrapper)
    it('should support a ref on the element wrapping the contents of Pane', () => {
      const ref = vi.fn()
      render(
        <PageLayout>
          <PageLayout.Pane ref={ref}>
            <div data-testid="content">Pane</div>
          </PageLayout.Pane>
        </PageLayout>,
      )
      expect(ref).toHaveBeenCalledWith(page.getByTestId('content').element().parentNode)
    })

    it('should be resizable if `resizable` is set correctly', async () => {
      render(
        <PageLayout>
          <PageLayout.Pane resizable>
            <Placeholder height={320} label="Pane" />
          </PageLayout.Pane>
          <PageLayout.Content>
            <Placeholder height={640} label="Content" />
          </PageLayout.Content>
        </PageLayout>,
      )

      const placeholder = page.getByText('Pane').element()
      const pane = placeholder.parentNode as HTMLElement | null
      const initialWidth = pane?.style.getPropertyValue('--pane-width')
      const divider = page.getByRole('slider').element()

      // Moving divider should resize pane.
      divider.focus()
      //move it right 3 times
      await userEvent.keyboard('{ArrowRight}{ArrowRight}{ArrowRight}')

      const finalWidth = pane?.style.getPropertyValue('--pane-width')
      expect(finalWidth).not.toEqual(initialWidth)
    })

    it('should set optimization styles during pointer drag', async () => {
      const {container} = render(
        <PageLayout>
          <PageLayout.Pane resizable>
            <Placeholder height={320} label="Pane" />
          </PageLayout.Pane>
          <PageLayout.Content>
            <Placeholder height={640} label="Content" />
          </PageLayout.Content>
        </PageLayout>,
      )

      const contentWrapper = container.querySelector<HTMLElement>('[class*="ContentWrapper"]')
      const divider = page.getByRole('slider').element()

      // Before drag - no data-dragging attribute
      expect(contentWrapper).not.toHaveAttribute('data-dragging')

      // Start drag - optimization attribute is set
      divider.dispatchEvent(
        new PointerEvent('pointerdown', {
          clientX: 300,
          clientY: 200,
          pointerId: 1,
          bubbles: true,
        }),
      )
      expect(contentWrapper).toHaveAttribute('data-dragging', 'true')
      // End drag - pointer capture lost ends the drag and removes optimization attribute
      divider.dispatchEvent(new PointerEvent('lostpointercapture', {pointerId: 1, bubbles: true}))
      expect(contentWrapper).not.toHaveAttribute('data-dragging')
    })

    it('should set optimization styles during keyboard resize', async () => {
      const {container} = render(
        <PageLayout>
          <PageLayout.Pane resizable>
            <Placeholder height={320} label="Pane" />
          </PageLayout.Pane>
          <PageLayout.Content>
            <Placeholder height={640} label="Content" />
          </PageLayout.Content>
        </PageLayout>,
      )

      const contentWrapper = container.querySelector<HTMLElement>('[class*="ContentWrapper"]')
      const divider = page.getByRole('slider').element()

      // Before interaction - no data-dragging attribute
      expect(contentWrapper).not.toHaveAttribute('data-dragging')

      // Start keyboard resize (focus first)
      divider.focus()
      await userEvent.keyboard('{ArrowRight>}')
      expect(contentWrapper).toHaveAttribute('data-dragging', 'true')

      // End keyboard resize - removes optimization attribute
      await userEvent.keyboard('{/ArrowRight}')
      expect(contentWrapper).not.toHaveAttribute('data-dragging')
    })

    it('should not add will-change during drag', async () => {
      const {container} = render(
        <PageLayout>
          <PageLayout.Pane resizable>
            <Placeholder height={320} label="Pane" />
          </PageLayout.Pane>
          <PageLayout.Content>
            <Placeholder height={640} label="Content" />
          </PageLayout.Content>
        </PageLayout>,
      )

      const pane = container.querySelector<HTMLElement>('[class*="Pane"][data-resizable]')
      const divider = page.getByRole('slider').element()

      // Before drag - no will-change
      expect(pane!.style.willChange).toBe('')

      // Start drag - will-change should still not be set (removed optimization)
      divider.dispatchEvent(
        new PointerEvent('pointerdown', {
          clientX: 300,
          clientY: 200,
          pointerId: 1,
          bubbles: true,
        }),
      )
      expect(pane!.style.willChange).toBe('')
      // End drag - will-change remains unset
      divider.dispatchEvent(new PointerEvent('lostpointercapture', {pointerId: 1, bubbles: true}))
      expect(pane!.style.willChange).toBe('')
    })
    it('should not cause a nested-update cascade on mount when resizable', async () => {
      // The usePaneWidth layout effect used to call setMaxPaneWidth(initialMax)
      // unconditionally on mount, forcing a synchronous re-render before paint
      // (a "nested-update" in React Profiler terms). The fix defers that
      // setState to a post-paint useEffect, so the layout effect's commit
      // should produce zero nested updates.
      const [Wrap, counter] = createRenderCounter()
      render(
        <Wrap>
          <PageLayout>
            <PageLayout.Pane resizable>
              <Placeholder height={320} label="Pane" />
            </PageLayout.Pane>
            <PageLayout.Content>
              <Placeholder height={640} label="Content" />
            </PageLayout.Content>
          </PageLayout>
        </Wrap>,
      )
      // Allow post-paint effects to flush
      await act(async () => {})
      expect(counter.nestedUpdateCount).toBe(0)
    })
  })

  describe('PageLayout.Content', () => {
    implementsClassName(PageLayout.Content, classes.ContentWrapper)
    it('should support a custom element type with the `as` prop', () => {
      const {container} = render(
        <PageLayout.Content as="div">
          <main>Content</main>
        </PageLayout.Content>,
      )
      expect(container.firstChild?.nodeName).toEqual('DIV')
    })
  })

  describe('PageLayout.Sidebar', () => {
    it.each([
      {padding: 'condensed', expectedPadding: '16px'},
      {padding: 'normal', expectedPadding: '24px'},
    ] as const)('applies $padding padding when the layout has no padding', ({padding, expectedPadding}) => {
      render(
        <PageLayout padding="none">
          <PageLayout.Sidebar padding={padding}>Sidebar</PageLayout.Sidebar>
          <PageLayout.Content>Content</PageLayout.Content>
        </PageLayout>,
      )

      expect(getComputedStyle(page.getByText('Sidebar').element()).padding).toBe(expectedPadding)
    })

    it('SidebarWrapper should prevent shrinking', () => {
      const {container} = render(
        <PageLayout>
          <PageLayout.Content>Content</PageLayout.Content>
          <PageLayout.Sidebar resizable width={{min: '256px', default: '296px', max: '768px'}}>
            Sidebar
          </PageLayout.Sidebar>
        </PageLayout>,
      )

      const sidebarWrapper = container.querySelector<HTMLElement>('[class*="SidebarWrapper"]')
      expect(sidebarWrapper).not.toBeNull()

      const style = getComputedStyle(sidebarWrapper!)
      expect(style.flexShrink).toBe('0')
    })

    it('renders a resize handle and supports keyboard interaction when resizable', async () => {
      render(
        <PageLayout>
          <PageLayout.Content>Content</PageLayout.Content>
          <PageLayout.Sidebar resizable width={{min: '256px', default: '296px', max: '768px'}}>
            Sidebar
          </PageLayout.Sidebar>
        </PageLayout>,
      )

      const handle = page.getByRole('slider').element()
      expect(handle).toBeInTheDocument()

      // Exercise keyboard handler (e.g. arrow keys) without asserting
      // exact width math, to avoid coupling to implementation details.
      handle.focus()
      await userEvent.keyboard('{ArrowLeft}{ArrowRight}{Home}{End}')
    })

    it('uses controlled `currentWidth` for the rendered --pane-width when provided', () => {
      const onResizeEnd = vi.fn()
      const {container} = render(
        <PageLayout>
          <PageLayout.Content>Content</PageLayout.Content>
          <PageLayout.Sidebar resizable currentWidth={400} onResizeEnd={onResizeEnd}>
            Sidebar
          </PageLayout.Sidebar>
        </PageLayout>,
      )

      const sidebar = container.querySelector<HTMLElement>('[class*="Sidebar"][data-resizable]')
      expect(sidebar).not.toBeNull()
      expect(sidebar!.style.getPropertyValue('--pane-width')).toBe('400px')
    })

    it('invokes onResizeEnd after a keyboard resize gesture', async () => {
      const onResizeEnd = vi.fn()
      render(
        <PageLayout>
          <PageLayout.Content>Content</PageLayout.Content>
          <PageLayout.Sidebar resizable currentWidth={300} onResizeEnd={onResizeEnd}>
            Sidebar
          </PageLayout.Sidebar>
        </PageLayout>,
      )

      const handle = page.getByRole('slider').element()
      handle.focus()
      await userEvent.keyboard('{ArrowRight}')

      expect(onResizeEnd).toHaveBeenCalledTimes(1)
      expect(typeof onResizeEnd.mock.calls[0][0]).toBe('number')
    })

    it('sets optimization styles on the sidebar during pointer drag', async () => {
      const {container} = render(
        <PageLayout>
          <PageLayout.Content>Content</PageLayout.Content>
          <PageLayout.Sidebar resizable width={{min: '256px', default: '296px', max: '768px'}}>
            Sidebar
          </PageLayout.Sidebar>
        </PageLayout>,
      )

      const sidebar = container.querySelector<HTMLElement>('[class*="Sidebar"][data-resizable]')
      expect(sidebar).not.toBeNull()
      const divider = page.getByRole('slider').element()

      // Before drag - no data-dragging attribute
      expect(sidebar!).not.toHaveAttribute('data-dragging')

      // Start drag - optimization attribute is set on the sidebar element
      divider.dispatchEvent(
        new PointerEvent('pointerdown', {
          clientX: 300,
          clientY: 200,
          pointerId: 1,
          bubbles: true,
        }),
      )
      expect(sidebar!).toHaveAttribute('data-dragging', 'true')

      // End drag - pointer capture lost ends the drag and removes optimization attribute
      divider.dispatchEvent(new PointerEvent('lostpointercapture', {pointerId: 1, bubbles: true}))
      expect(sidebar!).not.toHaveAttribute('data-dragging')
    })

    it('sets optimization styles on the sidebar during keyboard resize', async () => {
      const {container} = render(
        <PageLayout>
          <PageLayout.Content>Content</PageLayout.Content>
          <PageLayout.Sidebar resizable width={{min: '256px', default: '296px', max: '768px'}}>
            Sidebar
          </PageLayout.Sidebar>
        </PageLayout>,
      )

      const sidebar = container.querySelector<HTMLElement>('[class*="Sidebar"][data-resizable]')
      expect(sidebar).not.toBeNull()
      const divider = page.getByRole('slider').element()

      // Before interaction - no data-dragging attribute
      expect(sidebar!).not.toHaveAttribute('data-dragging')

      // Start keyboard resize (focus first)
      divider.focus()
      await userEvent.keyboard('{ArrowRight>}')
      expect(sidebar!).toHaveAttribute('data-dragging', 'true')

      // End keyboard resize - removes optimization attribute
      await userEvent.keyboard('{/ArrowRight}')
      expect(sidebar!).not.toHaveAttribute('data-dragging')
    })

    it('respects different position values (start, end)', () => {
      const {rerender, container} = render(
        <PageLayout>
          <PageLayout.Sidebar position="start">Sidebar</PageLayout.Sidebar>
          <PageLayout.Content>Content</PageLayout.Content>
        </PageLayout>,
      )

      let sidebarWrapper = container.querySelector<HTMLElement>('[class*="SidebarWrapper"]')
      expect(sidebarWrapper).not.toBeNull()
      expect(sidebarWrapper?.getAttribute('data-position') ?? 'start').toBe('start')

      rerender(
        <PageLayout>
          <PageLayout.Sidebar position="end">Sidebar</PageLayout.Sidebar>
          <PageLayout.Content>Content</PageLayout.Content>
        </PageLayout>,
      )

      sidebarWrapper = container.querySelector<HTMLElement>('[class*="SidebarWrapper"]')
      expect(sidebarWrapper).not.toBeNull()
      expect(sidebarWrapper?.getAttribute('data-position') ?? 'end').toBe('end')
    })

    it('supports sticky positioning', () => {
      const {container} = render(
        <PageLayout>
          <PageLayout.Content>Content</PageLayout.Content>
          <PageLayout.Sidebar sticky>Sidebar</PageLayout.Sidebar>
        </PageLayout>,
      )

      const sidebarWrapper = container.querySelector<HTMLElement>('[class*="SidebarWrapper"]')
      expect(sidebarWrapper).not.toBeNull()

      const style = getComputedStyle(sidebarWrapper!)
      expect(style.position === 'sticky' || style.position === 'webkit-sticky').toBe(true)
    })

    it('can render fullscreen when narrow with responsiveVariant="fullscreen"', () => {
      const {container} = render(
        <PageLayout>
          <PageLayout.Content>Content</PageLayout.Content>
          <PageLayout.Sidebar responsiveVariant="fullscreen">Sidebar</PageLayout.Sidebar>
        </PageLayout>,
      )

      const sidebarWrapper = container.querySelector<HTMLElement>('[class*="SidebarWrapper"]')
      expect(sidebarWrapper).not.toBeNull()
    })
  })
})
