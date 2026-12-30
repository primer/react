import {describe, it, expect} from 'vitest'
import {render} from '@testing-library/react'
import {page} from 'vitest/browser'
import 'react-intersection-observer/test-utils'
import {createRef} from 'react'
import {SplitPageLayout} from '../SplitPageLayout/SplitPageLayout'
import {implementsClassName} from '../utils/testing'

describe('SplitPageLayout', () => {
  implementsClassName(SplitPageLayout)

  it('renders data-component attributes for all components', async () => {
    const {container} = render(
      <SplitPageLayout>
        <SplitPageLayout.Header>Header</SplitPageLayout.Header>
        <SplitPageLayout.Content>Content</SplitPageLayout.Content>
        <SplitPageLayout.Pane>Pane</SplitPageLayout.Pane>
        <SplitPageLayout.Sidebar>Sidebar</SplitPageLayout.Sidebar>
        <SplitPageLayout.Footer>Footer</SplitPageLayout.Footer>
      </SplitPageLayout>,
    )

    await expect
      .element(container.querySelector<HTMLElement>(':first-child'))
      .toHaveAttribute('data-component', 'SplitPageLayout')
    await expect
      .element(container.querySelector<HTMLElement>('[data-component="SplitPageLayout.Header"]'))
      .toBeInTheDocument()
    await expect
      .element(container.querySelector<HTMLElement>('[data-component="SplitPageLayout.Content"]'))
      .toBeInTheDocument()
    await expect
      .element(container.querySelector<HTMLElement>('[data-component="SplitPageLayout.Pane"]'))
      .toBeInTheDocument()
    await expect
      .element(container.querySelector<HTMLElement>('[data-component="SplitPageLayout.Sidebar"]'))
      .toBeInTheDocument()
    await expect
      .element(container.querySelector<HTMLElement>('[data-component="SplitPageLayout.Footer"]'))
      .toBeInTheDocument()
  })

  it('forwards refs to the rendered elements', () => {
    const rootRef = createRef<HTMLDivElement>()
    const headerRef = createRef<HTMLElement>()
    const contentRef = createRef<HTMLElement>()
    const paneRef = createRef<HTMLDivElement>()
    const sidebarRef = createRef<HTMLDivElement>()
    const footerRef = createRef<HTMLElement>()
    const {container} = render(
      <SplitPageLayout ref={rootRef}>
        <SplitPageLayout.Header ref={headerRef}>Header</SplitPageLayout.Header>
        <SplitPageLayout.Content ref={contentRef}>Content</SplitPageLayout.Content>
        <SplitPageLayout.Pane ref={paneRef}>Pane</SplitPageLayout.Pane>
        <SplitPageLayout.Sidebar ref={sidebarRef}>Sidebar</SplitPageLayout.Sidebar>
        <SplitPageLayout.Footer ref={footerRef}>Footer</SplitPageLayout.Footer>
      </SplitPageLayout>,
    )

    expect(rootRef.current).toBe(container.querySelector('[data-component="SplitPageLayout"]'))
    expect(headerRef.current).toBe(container.querySelector('[data-component="SplitPageLayout.Header"]'))
    expect(contentRef.current).toBe(container.querySelector('[data-component="SplitPageLayout.Content"]'))
    expect(paneRef.current).toBe(container.querySelector('[data-component="SplitPageLayout.Pane"]'))
    expect(sidebarRef.current).toBe(container.querySelector('[data-component="SplitPageLayout.Sidebar"]'))
    expect(footerRef.current).toBe(container.querySelector('[data-component="SplitPageLayout.Footer"]'))
  })

  it('renders Pane with a custom ID', async () => {
    render(
      <SplitPageLayout>
        <SplitPageLayout.Pane id="customId">Pane Content</SplitPageLayout.Pane>
      </SplitPageLayout>,
    )

    const pane = page.getByText('Pane Content')

    await expect.element(pane).toHaveAttribute('id', 'customId')
  })

  it('applies custom className', async () => {
    const {container} = render(
      <SplitPageLayout className="custom-class">
        <SplitPageLayout.Header>Header</SplitPageLayout.Header>
        <SplitPageLayout.Content>Content</SplitPageLayout.Content>
        <SplitPageLayout.Pane>Pane</SplitPageLayout.Pane>
        <SplitPageLayout.Footer>Footer</SplitPageLayout.Footer>
      </SplitPageLayout>,
    )

    await expect.element(container.querySelector<HTMLElement>(':first-child')).toHaveClass('custom-class')
  })
})
