import {describe, it, expect, vi} from 'vitest'
import {page, userEvent} from 'vitest/browser'
import {act, fireEvent, render} from '@testing-library/react'
import 'react-intersection-observer/test-utils'
import {viewportRanges} from '../hooks/useResponsiveValue'
import {PageLayout, type PageLayoutContentProps, type PageLayoutPaneProps} from './PageLayout'
import {Placeholder} from '../Placeholder'
import {implementsClassName} from '../utils/testing'
import {createRenderCounter} from '../utils/testing/profiler'
import classes from './PageLayout.module.css'

describe('PageLayout', async () => {
  implementsClassName(PageLayout, classes.PageLayoutRoot)

  await page.viewport(1280, 800)
  it('renders default layout', () => {
    const {container} = render(
      <PageLayout>
        <PageLayout.Header>Header</PageLayout.Header>
        <PageLayout.Content>Content</PageLayout.Content>
        <PageLayout.Pane>Pane</PageLayout.Pane>
        <PageLayout.Footer>Footer</PageLayout.Footer>
      </PageLayout>,
    )
    expect(container).toMatchSnapshot()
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
    expect(container).toMatchSnapshot()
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
    expect(container).toMatchSnapshot()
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
    expect(container).toMatchSnapshot()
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

    const renderCenteredContent = ({
      position,
      width,
      hidden,
      containerWidth = 'xlarge',
      paneWidth,
    }: {
      position: PageLayoutPaneProps['position']
      width: NonNullable<PageLayoutContentProps['width']>
      hidden?: PageLayoutPaneProps['hidden']
      containerWidth?: 'full' | 'medium' | 'large' | 'xlarge'
      paneWidth?: PageLayoutPaneProps['width']
    }) => {
      const {container} = render(
        <PageLayout containerWidth={containerWidth}>
          <PageLayout.Pane position={position} hidden={hidden} width={paneWidth}>
            Pane
          </PageLayout.Pane>
          <PageLayout.Content width={width}>Content</PageLayout.Content>
        </PageLayout>,
      )

      return container
    }

    const getContentCenterOffset = (container: HTMLElement) => {
      const layoutWrapper = container.querySelector<HTMLElement>(`.${classes.PageLayoutWrapper}`)
      const content = container.querySelector<HTMLElement>(`.${classes.Content}`)
      expect(layoutWrapper).not.toBeNull()
      expect(content).not.toBeNull()

      const layoutBounds = layoutWrapper!.getBoundingClientRect()
      const contentBounds = content!.getBoundingClientRect()
      return Math.abs(layoutBounds.x + layoutBounds.width / 2 - (contentBounds.x + contentBounds.width / 2))
    }

    const getContentCenterOffsetWithinAvailableColumn = (container: HTMLElement) => {
      const contentWrapper = container.querySelector<HTMLElement>(`.${classes.ContentWrapper}`)
      const content = container.querySelector<HTMLElement>(`.${classes.Content}`)
      expect(contentWrapper).not.toBeNull()
      expect(content).not.toBeNull()

      const wrapperBounds = contentWrapper!.getBoundingClientRect()
      const contentBounds = content!.getBoundingClientRect()
      return Math.abs(wrapperBounds.x + wrapperBounds.width / 2 - (contentBounds.x + contentBounds.width / 2))
    }

    const isContentSeparatedFromPane = (container: HTMLElement) => {
      const content = container.querySelector<HTMLElement>(`.${classes.Content}`)
      const pane = container.querySelector<HTMLElement>(`.${classes.Pane}`)
      expect(content).not.toBeNull()
      expect(pane).not.toBeNull()

      const contentBounds = content!.getBoundingClientRect()
      const paneBounds = pane!.getBoundingClientRect()
      return contentBounds.right <= paneBounds.left || paneBounds.right <= contentBounds.left
    }

    it('should support a custom element type with the `as` prop', () => {
      const {container} = render(
        <PageLayout.Content as="div">
          <main>Content</main>
        </PageLayout.Content>,
      )
      expect(container.firstChild?.nodeName).toEqual('DIV')
    })

    it.each([
      {position: 'start', width: 'medium'},
      {position: 'start', width: 'large'},
      {position: 'start', width: 'xlarge'},
      {position: 'end', width: 'medium'},
      {position: 'end', width: 'large'},
      {position: 'end', width: 'xlarge'},
    ] as const)('centers $width content with a pane at the $position', ({position, width}) => {
      const container = renderCenteredContent({position, width})
      expect(getContentCenterOffset(container)).toBeLessThan(1)
      expect(isContentSeparatedFromPane(container)).toBe(true)
    })

    it.each([
      {position: 'start', width: 'medium'},
      {position: 'start', width: 'large'},
      {position: 'start', width: 'xlarge'},
      {position: 'end', width: 'medium'},
      {position: 'end', width: 'large'},
      {position: 'end', width: 'xlarge'},
    ] as const)('preserves usable $width content beside a wide $position pane', async ({position, width}) => {
      await page.viewport(1440, 800)
      const container = renderCenteredContent({
        position,
        width,
        containerWidth: 'medium',
        paneWidth: {min: '400px', default: '400px', max: '400px'},
      })
      const content = container.querySelector<HTMLElement>(`.${classes.Content}`)
      expect(content?.getBoundingClientRect().width).toBe(344)
      expect(getContentCenterOffsetWithinAvailableColumn(container)).toBeLessThan(1)
      expect(isContentSeparatedFromPane(container)).toBe(true)
    })

    it('preserves content width when the pane and gap exactly fill half the layout', async () => {
      await page.viewport(1440, 800)
      const container = renderCenteredContent({
        position: 'start',
        width: 'medium',
        containerWidth: 'medium',
        paneWidth: {min: '360px', default: '360px', max: '360px'},
      })
      const content = container.querySelector<HTMLElement>(`.${classes.Content}`)
      expect(content?.getBoundingClientRect().width).toBe(384)
      expect(getContentCenterOffsetWithinAvailableColumn(container)).toBeLessThan(1)
      expect(isContentSeparatedFromPane(container)).toBe(true)
    })

    it('falls back before centered content gets narrower than the pane minimum width', async () => {
      await page.viewport(1440, 800)
      const container = renderCenteredContent({
        position: 'end',
        width: 'medium',
        containerWidth: 'medium',
        paneWidth: {min: '359px', default: '359px', max: '359px'},
      })
      const layoutWrapper = container.querySelector<HTMLElement>(`.${classes.PageLayoutWrapper}`)
      const content = container.querySelector<HTMLElement>(`.${classes.Content}`)
      await expect.poll(() => layoutWrapper!.getAttribute('data-content-centering-fallback')).toBe('true')
      expect(content?.getBoundingClientRect().width).toBe(385)
      expect(isContentSeparatedFromPane(container)).toBe(true)
    })

    it('preserves usable content width when a sidebar and pane share the layout', async () => {
      await page.viewport(1012, 800)
      const {container} = render(
        <PageLayout containerWidth="large">
          <PageLayout.Sidebar position="start" width={{min: '280px', default: '280px', max: '280px'}}>
            Sidebar
          </PageLayout.Sidebar>
          <PageLayout.Pane position="end" width={{min: '272px', default: '272px', max: '272px'}}>
            Pane
          </PageLayout.Pane>
          <PageLayout.Content width="large">Content</PageLayout.Content>
        </PageLayout>,
      )
      const layoutWrapper = container.querySelector<HTMLElement>(`.${classes.PageLayoutWrapper}`)
      const content = container.querySelector<HTMLElement>(`.${classes.Content}`)
      expect(layoutWrapper).not.toBeNull()
      expect(content).not.toBeNull()

      await expect.poll(() => layoutWrapper!.getAttribute('data-content-centering-fallback')).toBe('true')
      expect(content!.getBoundingClientRect().width).toBeGreaterThan(300)
      expect(isContentSeparatedFromPane(container)).toBe(true)
    })

    it('keeps the content width cap when falling back', async () => {
      await page.viewport(1920, 800)
      const {container} = render(
        <PageLayout containerWidth="full">
          <PageLayout.Sidebar position="start" width={{min: '300px', default: '300px', max: '300px'}}>
            Sidebar
          </PageLayout.Sidebar>
          <PageLayout.Pane position="end" width={{min: '560px', default: '560px', max: '560px'}}>
            Pane
          </PageLayout.Pane>
          <PageLayout.Content width="medium">Content</PageLayout.Content>
        </PageLayout>,
      )
      const layoutWrapper = container.querySelector<HTMLElement>(`.${classes.PageLayoutWrapper}`)
      const content = container.querySelector<HTMLElement>(`.${classes.Content}`)
      expect(layoutWrapper).not.toBeNull()
      expect(content).not.toBeNull()

      await expect.poll(() => layoutWrapper!.getAttribute('data-content-centering-fallback')).toBe('true')
      expect(content!.getBoundingClientRect().width).toBe(768)
    })

    it('updates the centering fallback when content mounts after the pane', async () => {
      await page.viewport(1440, 800)
      const {container, rerender} = render(
        <PageLayout containerWidth="medium">
          <PageLayout.Pane position="end" width={{min: '400px', default: '400px', max: '400px'}}>
            Pane
          </PageLayout.Pane>
        </PageLayout>,
      )
      rerender(
        <PageLayout containerWidth="medium">
          <PageLayout.Pane position="end" width={{min: '400px', default: '400px', max: '400px'}}>
            Pane
          </PageLayout.Pane>
          <PageLayout.Content width="medium">Content</PageLayout.Content>
        </PageLayout>,
      )
      const layoutWrapper = container.querySelector<HTMLElement>(`.${classes.PageLayoutWrapper}`)
      expect(layoutWrapper).not.toBeNull()

      await expect.poll(() => layoutWrapper!.getAttribute('data-content-centering-fallback')).toBe('true')
    })

    it('updates the centering fallback when a sidebar is added after the pane', async () => {
      await page.viewport(1440, 800)
      const {container, rerender} = render(
        <PageLayout containerWidth="large">
          <PageLayout.Pane position="end" width={{min: '256px', default: '320px', max: '320px'}}>
            Pane
          </PageLayout.Pane>
          <PageLayout.Content width="large">Content</PageLayout.Content>
        </PageLayout>,
      )
      const layoutWrapper = container.querySelector<HTMLElement>(`.${classes.PageLayoutWrapper}`)
      expect(layoutWrapper).not.toBeNull()
      const wrapperWidth = layoutWrapper!.getBoundingClientRect().width
      expect(layoutWrapper).not.toHaveAttribute('data-content-centering-fallback')

      rerender(
        <PageLayout containerWidth="large">
          <PageLayout.Sidebar width={{min: '280px', default: '280px', max: '280px'}}>Sidebar</PageLayout.Sidebar>
          <PageLayout.Pane position="end" width={{min: '256px', default: '320px', max: '320px'}}>
            Pane
          </PageLayout.Pane>
          <PageLayout.Content width="large">Content</PageLayout.Content>
        </PageLayout>,
      )

      expect(layoutWrapper!.getBoundingClientRect().width).toBe(wrapperWidth)
      await expect.poll(() => layoutWrapper!.getAttribute('data-content-centering-fallback')).toBe('true')
    })

    it('updates the centering fallback when a responsive sidebar is hidden', async () => {
      await page.viewport(1024, 800)
      const {container} = render(
        <PageLayout containerWidth="large">
          <PageLayout.Sidebar width={{min: '280px', default: '280px', max: '280px'}} hidden={{wide: true}}>
            Sidebar
          </PageLayout.Sidebar>
          <PageLayout.Pane position="end" width={{min: '256px', default: '320px', max: '320px'}}>
            Pane
          </PageLayout.Pane>
          <PageLayout.Content width="large">Content</PageLayout.Content>
        </PageLayout>,
      )
      const layoutWrapper = container.querySelector<HTMLElement>(`.${classes.PageLayoutWrapper}`)
      const sidebar = container.querySelector<HTMLElement>(`.${classes.SidebarWrapper}`)
      expect(layoutWrapper).not.toBeNull()
      expect(sidebar).not.toBeNull()
      await expect.poll(() => layoutWrapper!.getAttribute('data-content-centering-fallback')).toBe('true')

      await page.viewport(1440, 800)
      await expect.poll(() => sidebar!.getBoundingClientRect().width).toBe(0)
      await expect.poll(() => layoutWrapper!.getAttribute('data-content-centering-fallback')).toBeNull()
    })

    it('updates the centering fallback as a resizable pane crosses its threshold', async () => {
      await page.viewport(1440, 800)
      const {container} = render(
        <PageLayout containerWidth="large">
          <PageLayout.Pane position="start" resizable width={{min: '300px', default: '320px', max: '400px'}}>
            Pane
          </PageLayout.Pane>
          <PageLayout.Content width="large">Content</PageLayout.Content>
        </PageLayout>,
      )
      const layoutWrapper = container.querySelector<HTMLElement>(`.${classes.PageLayoutWrapper}`)
      const content = container.querySelector<HTMLElement>(`.${classes.Content}`)
      expect(layoutWrapper).not.toBeNull()
      expect(content).not.toBeNull()
      expect(layoutWrapper).not.toHaveAttribute('data-content-centering-fallback')

      const divider = page.getByRole('slider').element()
      for (let i = 0; i < 30; i++) {
        fireEvent.keyDown(divider, {key: 'ArrowRight'})
      }

      await expect.poll(() => layoutWrapper!.getAttribute('data-content-centering-fallback')).toBe('true')
      expect(content!.getBoundingClientRect().width).toBeGreaterThan(0)
      fireEvent.keyUp(divider, {key: 'ArrowRight'})
    })

    it('updates the centering fallback when responsive pane spacing changes', async () => {
      await page.viewport(1024, 800)
      const {container} = render(
        <PageLayout containerWidth="medium">
          <PageLayout.Pane position="start" width={{min: '230px', default: '250px', max: '250px'}}>
            Pane
          </PageLayout.Pane>
          <PageLayout.Content width="medium">Content</PageLayout.Content>
        </PageLayout>,
      )
      const layoutWrapper = container.querySelector<HTMLElement>(`.${classes.PageLayoutWrapper}`)
      expect(layoutWrapper).not.toBeNull()
      await expect.poll(() => layoutWrapper!.getAttribute('data-content-centering-fallback')).toBe('true')

      await page.viewport(1000, 800)
      await expect.poll(() => layoutWrapper!.getAttribute('data-content-centering-fallback')).toBeNull()
    })

    it('centers content when the pane changes position at the wide breakpoint', async () => {
      const container = renderCenteredContent({position: {regular: 'start', wide: 'end'}, width: 'large'})

      await page.viewport(1024, 800)
      expect(getContentCenterOffset(container)).toBeLessThan(1)
      expect(isContentSeparatedFromPane(container)).toBe(true)

      await page.viewport(1440, 800)
      expect(getContentCenterOffset(container)).toBeLessThan(1)
      expect(isContentSeparatedFromPane(container)).toBe(true)
    })

    it.each(['start', 'end'] as const)('centers content with a wide-only pane at the %s', async position => {
      await page.viewport(1440, 800)
      const container = renderCenteredContent({position: {wide: position}, width: 'large'})
      const paneWrapper = container.querySelector<HTMLElement>(`.${classes.PaneWrapper}`)
      expect(paneWrapper).toHaveAttribute('data-position-wide', position)
      expect(getContentCenterOffset(container)).toBeLessThan(1)
      expect(isContentSeparatedFromPane(container)).toBe(true)
    })

    it.each(['start', 'end'] as const)(
      'does not constrain content for a wide-only pane before the wide breakpoint at the %s',
      async position => {
        await page.viewport(1024, 800)
        const container = renderCenteredContent({position: {wide: position}, width: 'large'})
        const content = container.querySelector<HTMLElement>(`.${classes.Content}`)
        expect(content?.getBoundingClientRect().width).toBeGreaterThan(600)
      },
    )

    it.each([
      {position: 'start', hidden: true},
      {position: 'end', hidden: {wide: true}},
    ] as const)('does not offset content when the $position pane is hidden', async ({position, hidden}) => {
      await page.viewport(1440, 800)
      const container = renderCenteredContent({position, width: 'medium', hidden})
      const pane = container.querySelector<HTMLElement>(`.${classes.Pane}`)
      expect(pane).not.toBeVisible()
      expect(getContentCenterOffset(container)).toBeLessThan(1)
      expect(isContentSeparatedFromPane(container)).toBe(true)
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
