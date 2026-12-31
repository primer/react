import {describe, expect, it, vi} from 'vitest'
import {page} from 'vitest/browser'
import React from 'react'
import {render} from '@testing-library/react'
import {PageHeader} from '.'
import {implementsClassName} from '../utils/testing'
import classes from './PageHeader.module.css'

describe('PageHeader', () => {
  implementsClassName(PageHeader, classes.PageHeader)
  implementsClassName(PageHeader.ContextArea, classes.ContextArea)
  implementsClassName(PageHeader.ParentLink, classes.ParentLink)
  implementsClassName(PageHeader.ContextBar, classes.ContextBar)
  implementsClassName(PageHeader.TitleArea, classes.TitleArea)
  implementsClassName(PageHeader.ContextAreaActions, classes.ContextAreaActions)
  implementsClassName(PageHeader.LeadingAction, classes.LeadingAction)
  implementsClassName(PageHeader.Breadcrumbs, classes.Breadcrumbs)
  implementsClassName(PageHeader.LeadingVisual, classes.LeadingVisual)
  implementsClassName(PageHeader.Title, classes.Title)
  implementsClassName(PageHeader.TrailingVisual, classes.TrailingVisual)
  implementsClassName(PageHeader.TrailingAction, classes.TrailingAction)
  implementsClassName(PageHeader.Actions, classes.Actions)
  implementsClassName(PageHeader.Description, classes.Description)
  implementsClassName(PageHeader.Navigation, classes.Navigation)

  it('forwards heading props to the rendered title', () => {
    const {getByRole} = render(
      <PageHeader.Title id="project-title" aria-describedby="description" tabIndex={-1} title="Project title">
        Project
      </PageHeader.Title>,
    )

    const title = getByRole('heading', {name: 'Project'})
    expect(title).toHaveAttribute('id', 'project-title')
    expect(title).toHaveAttribute('aria-describedby', 'description')
    expect(title).toHaveAttribute('tabindex', '-1')
    expect(title).toHaveAttribute('title', 'Project title')
  })

  it('forwards a ref to the rendered title', () => {
    const ref = React.createRef<HTMLHeadingElement>()
    const {getByRole} = render(<PageHeader.Title ref={ref}>Project</PageHeader.Title>)

    expect(ref.current).toBe(getByRole('heading', {name: 'Project'}))
  })

  it('only warns about a title with tabIndex when it adds a Tab stop', () => {
    using warn = vi.spyOn(console, 'warn').mockImplementation(() => {})

    function renderHeader(tabIndex: number) {
      return (
        <PageHeader>
          <PageHeader.ContextArea hidden={false}>
            <a href="/projects">Projects</a>
          </PageHeader.ContextArea>
          <PageHeader.TitleArea>
            <PageHeader.Title tabIndex={tabIndex}>Project</PageHeader.Title>
          </PageHeader.TitleArea>
        </PageHeader>
      )
    }

    const {rerender} = render(renderHeader(-1))
    expect(warn).not.toHaveBeenCalled()

    rerender(renderHeader(0))
    expect(warn).toHaveBeenCalledWith(
      'Warning:',
      expect.stringContaining('not to include any interactive items in the PageHeader.TitleArea'),
    )
  })

  it('renders data-component attributes for PageHeader and exported subcomponents', () => {
    const {container} = render(
      <PageHeader aria-label="Title" role="banner">
        <PageHeader.ContextArea>ContextArea</PageHeader.ContextArea>
        <PageHeader.ParentLink href="#">ParentLink</PageHeader.ParentLink>
        <PageHeader.ContextBar>ContextBar</PageHeader.ContextBar>
        <PageHeader.TitleArea>
          <PageHeader.LeadingAction>LeadingAction</PageHeader.LeadingAction>
          <PageHeader.Breadcrumbs>Breadcrumbs</PageHeader.Breadcrumbs>
          <PageHeader.LeadingVisual>LeadingVisual</PageHeader.LeadingVisual>
          <PageHeader.Title>Title</PageHeader.Title>
          <PageHeader.TrailingVisual>TrailingVisual</PageHeader.TrailingVisual>
          <PageHeader.TrailingAction>TrailingAction</PageHeader.TrailingAction>
          <PageHeader.Actions>Actions</PageHeader.Actions>
        </PageHeader.TitleArea>
        <PageHeader.ContextAreaActions>ContextAreaActions</PageHeader.ContextAreaActions>
        <PageHeader.Description>Description</PageHeader.Description>
        <PageHeader.Navigation>Navigation</PageHeader.Navigation>
      </PageHeader>,
    )

    expect(container.firstChild).toHaveAttribute('data-component', 'PageHeader')
    expect(container.querySelector('[data-component="PageHeader.ContextArea"]')).toBeInTheDocument()
    expect(container.querySelector('[data-component="PageHeader.ParentLink"]')).toBeInTheDocument()
    expect(container.querySelector('[data-component="PageHeader.ContextBar"]')).toBeInTheDocument()
    expect(container.querySelector('[data-component="PageHeader.ContextAreaActions"]')).toBeInTheDocument()
    expect(container.querySelector('[data-component="PageHeader.Description"]')).toBeInTheDocument()

    // New tests, but we need to update this to data-component="PageHeader.TitleArea later
    expect(container.querySelector('[data-component="TitleArea"]')).toBeInTheDocument()

    // New tests, but we need to update these from PH_ to PageHeader. later
    expect(container.querySelector('[data-component="PH_LeadingAction"]')).toBeInTheDocument()
    expect(container.querySelector('[data-component="PH_Breadcrumbs"]')).toBeInTheDocument()
    expect(container.querySelector('[data-component="PH_LeadingVisual"]')).toBeInTheDocument()
    expect(container.querySelector('[data-component="PH_Title"]')).toBeInTheDocument()
    expect(container.querySelector('[data-component="PH_TrailingVisual"]')).toBeInTheDocument()
    expect(container.querySelector('[data-component="PH_TrailingAction"]')).toBeInTheDocument()
    expect(container.querySelector('[data-component="PH_Actions"]')).toBeInTheDocument()
    expect(container.querySelector('[data-component="PH_Navigation"]')).toBeInTheDocument()
  })

  it('respects the title variant prop', () => {
    render(
      <PageHeader role="banner" aria-label="Title">
        <PageHeader.TitleArea variant="large">
          <PageHeader.Title>Title</PageHeader.Title>
        </PageHeader.TitleArea>
        <PageHeader.ContextArea>ContextArea</PageHeader.ContextArea>
      </PageHeader>,
    )
    expect(page.getByText('Title').element()).toHaveStyle('font-size: 32px')
  })

  it('renders "aria-label" prop when Navigation is rendered as "nav" landmark', () => {
    render(
      <PageHeader role="banner" aria-label="Title">
        <PageHeader.TitleArea>
          <PageHeader.Title>Title</PageHeader.Title>
        </PageHeader.TitleArea>
        <PageHeader.Navigation as="nav" aria-label="Custom">
          Navigation
        </PageHeader.Navigation>
      </PageHeader>,
    )
    expect(page.getByLabelText('Custom').element()).toBeInTheDocument()
    expect(page.getByText('Navigation').element()).toHaveAttribute('aria-label', 'Custom')
  })

  it('does not render "aria-label" prop when Navigation is rendered as "div"', () => {
    render(
      <PageHeader role="banner" aria-label="Title">
        <PageHeader.TitleArea>
          <PageHeader.Title>Title</PageHeader.Title>
        </PageHeader.TitleArea>
        <PageHeader.Navigation aria-label="Custom">Navigation</PageHeader.Navigation>
      </PageHeader>,
    )
    expect(page.getByText('Navigation').element()).not.toHaveAttribute('aria-label')
  })

  it('logs a warning when the Navigation component is rendered as "nav" but no "aria-label" or "aria-labelledby" prop is provided', () => {
    const consoleSpy = vi.spyOn(globalThis.console, 'warn').mockImplementation(() => {})
    render(
      <PageHeader role="banner" aria-label="Title">
        <PageHeader.TitleArea>
          <PageHeader.Title>Title</PageHeader.Title>
        </PageHeader.TitleArea>
        <PageHeader.Navigation as="nav">Navigation</PageHeader.Navigation>
      </PageHeader>,
    )
    expect(consoleSpy).toHaveBeenCalled()

    consoleSpy.mockRestore()
  })

  it('does not render "role" attribute when not explicitly specified', () => {
    const {container} = render(
      <PageHeader>
        <PageHeader.TitleArea>
          <PageHeader.Title>Title</PageHeader.Title>
        </PageHeader.TitleArea>
      </PageHeader>,
    )
    expect(container.firstChild).not.toHaveAttribute('role')
  })

  it('renders "role" attribute when explicitly specified', () => {
    const {container} = render(
      <PageHeader role="banner">
        <PageHeader.TitleArea>
          <PageHeader.Title>Title</PageHeader.Title>
        </PageHeader.TitleArea>
      </PageHeader>,
    )
    expect(container.firstChild).toHaveAttribute('role', 'banner')
  })

  it('does not render "aria-label" attribute when not explicitly specified', () => {
    const {container} = render(
      <PageHeader role="banner">
        <PageHeader.TitleArea>
          <PageHeader.Title>Title</PageHeader.Title>
        </PageHeader.TitleArea>
      </PageHeader>,
    )
    expect(container.firstChild).not.toHaveAttribute('aria-label')
  })

  it('renders custom "aria-label" attribute when explicitly specified', () => {
    const {container} = render(
      <PageHeader aria-label="Custom aria-label" role="banner">
        <PageHeader.TitleArea>
          <PageHeader.Title>Title</PageHeader.Title>
        </PageHeader.TitleArea>
      </PageHeader>,
    )
    expect(container.firstChild).toHaveAttribute('aria-label', 'Custom aria-label')
  })

  describe('hoisted root data attributes', () => {
    it('hoists the TitleArea variant onto the root as "data-title-size-variant"', () => {
      const {container} = render(
        <PageHeader role="banner">
          <PageHeader.TitleArea variant="large">
            <PageHeader.Title>Title</PageHeader.Title>
          </PageHeader.TitleArea>
        </PageHeader>,
      )
      expect(container.firstChild).toHaveAttribute('data-title-size-variant', 'large')
    })

    it('defaults the hoisted "data-title-size-variant" to "medium" when TitleArea has no variant', () => {
      const {container} = render(
        <PageHeader role="banner">
          <PageHeader.TitleArea>
            <PageHeader.Title>Title</PageHeader.Title>
          </PageHeader.TitleArea>
        </PageHeader>,
      )
      expect(container.firstChild).toHaveAttribute('data-title-size-variant', 'medium')
    })

    it('hoists the TitleArea variant through fragment wrappers', () => {
      const {container} = render(
        <PageHeader role="banner">
          <>
            <PageHeader.TitleArea variant="large">
              <PageHeader.Title>Title</PageHeader.Title>
            </PageHeader.TitleArea>
          </>
        </PageHeader>,
      )
      expect(container.firstChild).toHaveAttribute('data-title-size-variant', 'large')
    })

    it('does not emit "data-title-size-variant" when no TitleArea is rendered', () => {
      const {container} = render(
        <PageHeader role="banner">
          <PageHeader.Navigation as="nav" aria-label="Custom">
            Navigation
          </PageHeader.Navigation>
        </PageHeader>,
      )
      expect(container.firstChild).not.toHaveAttribute('data-title-size-variant')
    })

    it('emits "data-has-nav" on the root when a Navigation child is rendered', () => {
      const {container} = render(
        <PageHeader role="banner">
          <PageHeader.TitleArea>
            <PageHeader.Title>Title</PageHeader.Title>
          </PageHeader.TitleArea>
          <PageHeader.Navigation as="nav" aria-label="Custom">
            Navigation
          </PageHeader.Navigation>
        </PageHeader>,
      )
      expect(container.firstChild).toHaveAttribute('data-has-nav')
    })

    it('hoists a Navigation child through fragment wrappers', () => {
      const {container} = render(
        <PageHeader role="banner">
          <>
            <PageHeader.Navigation as="nav" aria-label="Custom">
              Navigation
            </PageHeader.Navigation>
          </>
        </PageHeader>,
      )
      expect(container.firstChild).toHaveAttribute('data-has-nav')
    })

    it('does not emit "data-has-nav" on the root when no Navigation child is rendered', () => {
      const {container} = render(
        <PageHeader role="banner">
          <PageHeader.TitleArea>
            <PageHeader.Title>Title</PageHeader.Title>
          </PageHeader.TitleArea>
        </PageHeader>,
      )
      expect(container.firstChild).not.toHaveAttribute('data-has-nav')
    })

    it('hoists the Navigation hidden state onto the root as "data-nav-hidden-*"', () => {
      const {container} = render(
        <PageHeader role="banner">
          <PageHeader.TitleArea>
            <PageHeader.Title>Title</PageHeader.Title>
          </PageHeader.TitleArea>
          <PageHeader.Navigation as="nav" aria-label="Custom" hidden={{narrow: true, regular: false, wide: false}}>
            Navigation
          </PageHeader.Navigation>
        </PageHeader>,
      )
      expect(container.firstChild).toHaveAttribute('data-nav-hidden-narrow', 'true')
    })
  })

  it('restores content and removes the header border when navigation returns on wide viewports', async () => {
    render(
      <PageHeader role="banner" hasBorder>
        <PageHeader.Description hidden={{regular: true, wide: false}}>Project description</PageHeader.Description>
        <PageHeader.Navigation as="nav" aria-label="Project" hidden={{regular: true, wide: false}}>
          Project links
        </PageHeader.Navigation>
        <PageHeader.Actions hidden={{regular: true}}>Project actions</PageHeader.Actions>
      </PageHeader>,
    )

    const header = page.getByRole('banner')
    const description = page.getByText('Project description')
    const navigation = page.getByText('Project links')
    const actions = page.getByText('Project actions')
    const viewport = {width: window.innerWidth, height: window.innerHeight}
    try {
      await page.viewport(767, 600)
      await expect.element(description).toBeVisible()
      await expect.element(navigation).toBeVisible()
      await expect.element(actions).toBeVisible()

      await page.viewport(1399, 600)
      await expect.element(description).not.toBeVisible()
      await expect.element(navigation).not.toBeVisible()
      await expect.element(actions).not.toBeVisible()
      await expect.element(header).toHaveStyle({borderBlockEndWidth: '1px'})

      await page.viewport(1400, 600)
      await expect.element(description).toBeVisible()
      await expect.element(navigation).toBeVisible()
      await expect.element(actions).not.toBeVisible()
      await expect.element(header).toHaveStyle({borderBlockEndWidth: '0px'})
    } finally {
      await page.viewport(viewport.width, viewport.height)
    }
  })

  it('forwards rest props to the underlying element in ParentLink', () => {
    render(
      <PageHeader role="banner" aria-label="Title">
        <PageHeader.ContextArea>
          <PageHeader.ParentLink href="/parent" data-testid="parent-link">
            Parent
          </PageHeader.ParentLink>
        </PageHeader.ContextArea>
        <PageHeader.TitleArea>
          <PageHeader.Title>Title</PageHeader.Title>
        </PageHeader.TitleArea>
      </PageHeader>,
    )
    expect(page.getByTestId('parent-link').element()).toBeInTheDocument()
    expect(page.getByTestId('parent-link').element()).toHaveAttribute('href', '/parent')
  })

  it('forwards rest props to a custom "as" component in ParentLink', () => {
    const CustomLink = React.forwardRef<
      HTMLAnchorElement,
      React.AnchorHTMLAttributes<HTMLAnchorElement> & {to?: string}
    >(({to, children, ...props}, ref) => (
      // Spread props first so that `href={to}` takes precedence
      <a ref={ref} {...props} href={to}>
        {children}
      </a>
    ))
    CustomLink.displayName = 'CustomLink'

    render(
      <PageHeader role="banner" aria-label="Title">
        <PageHeader.ContextArea>
          <PageHeader.ParentLink as={CustomLink} to="/somewhere">
            Parent
          </PageHeader.ParentLink>
        </PageHeader.ContextArea>
        <PageHeader.TitleArea>
          <PageHeader.Title>Title</PageHeader.Title>
        </PageHeader.TitleArea>
      </PageHeader>,
    )
    expect(page.getByRole('link', {name: /parent/i}).element()).toHaveAttribute('href', '/somewhere')
  })
})

describe('PageHeader forwarded ref', () => {
  it('forwards the Root ref object', () => {
    const ref = React.createRef<HTMLDivElement>()
    render(
      <PageHeader ref={ref} aria-label="Title">
        Content
      </PageHeader>,
    )
    expect(ref.current).toBeInstanceOf(HTMLDivElement)
  })

  it('calls a Root callback ref', () => {
    const refCallback = vi.fn()
    render(
      <PageHeader ref={refCallback} aria-label="Title">
        Content
      </PageHeader>,
    )
    expect(refCallback.mock.calls.some(([el]) => el instanceof HTMLDivElement)).toBe(true)
  })

  it('forwards the TitleArea ref object', () => {
    const ref = React.createRef<HTMLDivElement>()
    render(
      <PageHeader aria-label="Title">
        <PageHeader.TitleArea ref={ref}>Heading</PageHeader.TitleArea>
      </PageHeader>,
    )
    expect(ref.current).toBeInstanceOf(HTMLDivElement)
  })
})
