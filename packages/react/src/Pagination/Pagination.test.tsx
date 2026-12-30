import {act, render as HTMLRender} from '@testing-library/react'
import {createRef, forwardRef, type ComponentPropsWithoutRef} from 'react'
import {renderToString} from 'react-dom/server'
import {describe, expect, it, vi} from 'vitest'
import {Button} from '../Button'
import Pagination from '../Pagination'
import {ReactRouterLikeLink} from './mocks/ReactRouterLink'
import {implementsClassName} from '../utils/testing'
import classes from './Pagination.module.css'
import {page, userEvent} from 'vitest/browser'

describe('Pagination', () => {
  implementsClassName(props => <Pagination pageCount={5} currentPage={1} {...props} />, classes.PaginationContainer)

  it.each([true, false])('disables Next when there are no pages with showPages=%s', async showPages => {
    HTMLRender(<Pagination pageCount={0} currentPage={1} showPages={showPages} />)

    const next = page.getByText('Next', {exact: true})
    await expect.element(next).toHaveAttribute('aria-disabled', 'true')
    await expect.element(next).not.toHaveAttribute('href')
  })

  it('should render links instead of anchor tags with the renderPage prop', () => {
    const {container} = HTMLRender(
      <Pagination
        pageCount={10}
        currentPage={1}
        renderPage={({key, number, ...props}) => <ReactRouterLikeLink key={key} to={`#${number}`} {...props} />}
      />,
    )

    expect(container.querySelectorAll('a').length).toEqual(10)
  })

  it('preserves the configured navigation structure and click contract', async () => {
    const ref = createRef<HTMLElement>()
    const onPageChange = vi.fn((event: React.MouseEvent) => event.preventDefault())
    HTMLRender(
      <Pagination
        ref={ref}
        pageCount={20}
        currentPage={10}
        hrefBuilder={num => `?page=${num}`}
        onPageChange={onPageChange}
      />,
    )

    const nav = page.getByRole('navigation', {name: 'Pagination'})
    expect(ref.current).toBe(nav.element())
    const current = nav.getByRole('link', {name: 'Page 10', exact: true})
    const next = nav.getByRole('link', {name: 'Next Page'})
    const steps = nav.element().firstElementChild
    expect(steps).toHaveClass(classes.TablePaginationSteps)
    expect(steps?.lastElementChild).toBe(next.element())
    await expect.element(current).toHaveAttribute('aria-current', 'page')
    await expect.element(next).toHaveAttribute('href', '?page=11')
    await userEvent.click(next)
    expect(onPageChange).toHaveBeenCalledWith(expect.anything(), 11)
    await expect.element(current).toHaveAttribute('aria-current', 'page')
  })

  describe('data-component attributes', () => {
    it('renders Pagination with data-component attribute', () => {
      const {container} = HTMLRender(<Pagination pageCount={5} currentPage={1} />)

      const pagination = container.querySelector('[data-component="Pagination"]')
      expect(pagination).toBeInTheDocument()
    })

    it('renders Pagination.Page with data-component attribute', () => {
      const {container} = HTMLRender(<Pagination pageCount={5} currentPage={1} />)

      const pages = container.querySelectorAll('[data-component="Pagination.Page"]')
      expect(pages.length).toBeGreaterThan(0)
    })

    it('renders Pagination.Page with data-component attribute when using renderPage', () => {
      const {container} = HTMLRender(
        <Pagination
          pageCount={5}
          currentPage={1}
          renderPage={({key, number, ...props}) => <ReactRouterLikeLink key={key} to={`#${number}`} {...props} />}
        />,
      )

      const pages = container.querySelectorAll('[data-component="Pagination.Page"]')
      expect(pages.length).toBeGreaterThan(0)
    })

    it('renders Pagination.PreviousPage with data-component attribute', () => {
      const {container} = HTMLRender(<Pagination pageCount={5} currentPage={3} />)

      const previousPage = container.querySelector('[data-component="Pagination.PreviousPage"]')
      expect(previousPage).toBeInTheDocument()
    })

    it('renders Pagination.NextPage with data-component attribute', () => {
      const {container} = HTMLRender(<Pagination pageCount={5} currentPage={3} />)

      const nextPage = container.querySelector('[data-component="Pagination.NextPage"]')
      expect(nextPage).toBeInTheDocument()
    })

    it('renders Pagination.PreviousPageIcon with data-component attribute', () => {
      const {container} = HTMLRender(<Pagination pageCount={5} currentPage={3} />)

      const previousPageIcon = container.querySelector('[data-component="Pagination.PreviousPageIcon"]')
      expect(previousPageIcon).toBeInTheDocument()
    })

    it('renders Pagination.NextPageIcon with data-component attribute', () => {
      const {container} = HTMLRender(<Pagination pageCount={5} currentPage={3} />)

      const nextPageIcon = container.querySelector('[data-component="Pagination.NextPageIcon"]')
      expect(nextPageIcon).toBeInTheDocument()
    })
  })
})

describe('Pagination parts', () => {
  implementsClassName(props => <Pagination.Root pageCount={3} {...props} />, classes.PaginationContainer)

  it('updates uncontrolled state via keyboard without submitting a form or navigating', async () => {
    const onSubmit = vi.fn()
    const hash = window.location.hash
    HTMLRender(
      <form onSubmit={onSubmit}>
        <Pagination.Root pageCount={3} defaultCurrentPage={2}>
          <Pagination.Previous as="button" />
          <Pagination.Pages renderPage={<button type="button" />} />
          <Pagination.Next as="button" />
        </Pagination.Root>
      </form>,
    )

    const nav = page.getByRole('navigation', {name: 'Pagination'})
    const next = nav.getByRole('button', {name: 'Next Page'})
    await expect.element(nav.getByRole('button', {name: 'Page 2'})).toHaveAttribute('aria-current', 'page')
    act(() => (next.element() as HTMLButtonElement).focus())
    await userEvent.keyboard('{Enter}')

    await expect.element(nav.getByRole('button', {name: 'Page 3'})).toHaveAttribute('aria-current', 'page')
    await expect.element(next).toBeDisabled()
    await expect.element(next).not.toHaveAttribute('href')
    expect(onSubmit).not.toHaveBeenCalled()
    expect(window.location.hash).toBe(hash)
  })

  it('renders computed pages and responsive ellipses without hiding sibling content', async () => {
    const {innerWidth, innerHeight} = window
    await page.viewport(1280, 720)
    try {
      HTMLRender(
        <Pagination.Root pageCount={20} currentPage={10} showPages={{narrow: false}}>
          <Pagination.Previous />
          <Pagination.Pages />
          <span>Page 10 of 20</span>
          <Pagination.Next />
        </Pagination.Root>,
      )

      const nav = page.getByRole('navigation', {name: 'Pagination'})
      const current = nav.getByRole('link', {name: 'Page 10', exact: true})
      await expect.element(current).toHaveAttribute('aria-current', 'page')
      expect(current.element()).toHaveAttribute('data-component', 'Pagination.Page')
      expect(current.element().parentElement).toHaveAttribute('data-component', 'Pagination.Pages')
      await expect.element(nav.getByRole('link', {name: 'Page 12...', exact: true})).toBeVisible()
      const ellipses = nav.getByText('…', {exact: true}).elements()
      expect(ellipses).toHaveLength(2)
      for (const ellipsis of ellipses) {
        expect(ellipsis).toHaveAttribute('aria-hidden', 'true')
        expect(ellipsis).toHaveAttribute('data-component', 'Pagination.Ellipsis')
      }

      await page.viewport(375, 700)
      for (const ellipsis of ellipses) expect(ellipsis).not.toBeVisible()
      await expect.element(nav.getByText('Page 10 of 20')).toBeVisible()
      const previous = nav.getByRole('link', {name: 'Previous Page'})
      await expect.element(previous).toHaveAttribute('rel', 'prev')
      expect(previous.element()).toHaveAttribute('data-component', 'Pagination.Previous')
      await expect.element(nav.getByRole('link', {name: 'Next Page'})).toHaveAttribute('rel', 'next')
    } finally {
      await page.viewport(innerWidth, innerHeight)
    }
  })

  it('supports controlled onCurrentPageChange and cancel()', async () => {
    const onPageChange = vi.fn((event: React.MouseEvent) => event.preventDefault())
    const onClick = vi.fn()
    const onCurrentPageChange = vi.fn()
    const {unmount} = HTMLRender(
      <Pagination.Root
        pageCount={3}
        currentPage={2}
        onCurrentPageChange={onCurrentPageChange}
        onPageChange={onPageChange}
      >
        <Pagination.Page page={2} />
        <Pagination.Next onClick={onClick} />
      </Pagination.Root>,
    )

    const nextLink = page.getByRole('link', {name: 'Next Page'})
    expect(
      nextLink.element().dispatchEvent(new MouseEvent('click', {bubbles: true, cancelable: true, metaKey: true})),
    ).toBe(true)
    expect(onCurrentPageChange).not.toHaveBeenCalled()
    expect(onPageChange).not.toHaveBeenCalled()
    onClick.mockClear()

    await userEvent.click(nextLink)
    expect(onCurrentPageChange).toHaveBeenCalledWith(
      expect.objectContaining({
        currentPage: 3,
        reason: 'next-page',
        event: expect.anything(),
        cancel: expect.any(Function),
      }),
    )
    expect(onPageChange).toHaveBeenCalledWith(expect.anything(), 3)
    expect(onClick).not.toHaveBeenCalled()
    await expect.element(page.getByRole('link', {name: 'Page 2'})).toHaveAttribute('aria-current', 'page')

    unmount()
    onPageChange.mockClear()
    HTMLRender(
      <Pagination.Root
        pageCount={3}
        defaultCurrentPage={3}
        onCurrentPageChange={change => change.cancel()}
        onPageChange={onPageChange}
      >
        <Pagination.Previous onClick={onClick} />
        <Pagination.Page page={3} />
      </Pagination.Root>,
    )
    const previous = page.getByRole('link', {name: 'Previous Page'})
    expect(previous.element().dispatchEvent(new MouseEvent('click', {bubbles: true, cancelable: true}))).toBe(false)
    expect(onPageChange).not.toHaveBeenCalled()
    expect(onClick).not.toHaveBeenCalled()
    await expect.element(page.getByRole('link', {name: 'Page 3'})).toHaveAttribute('aria-current', 'page')
  })

  it('makes boundary links inert when there are no pages', async () => {
    const onClick = vi.fn()
    const hrefBuilder = vi.fn((num: number) => `?page=${num}`)
    HTMLRender(
      <Pagination.Root pageCount={0} hrefBuilder={hrefBuilder}>
        <Pagination.Previous onClick={onClick} />
        <Pagination.Pages />
        <Pagination.Next onClick={onClick} />
      </Pagination.Root>,
    )

    for (const label of ['Previous', 'Next']) {
      const step = page.getByText(label, {exact: true})
      await expect.element(step).toHaveAttribute('aria-disabled', 'true')
      await expect.element(step).not.toHaveAttribute('href')
      expect(step.element().dispatchEvent(new MouseEvent('click', {bubbles: true, cancelable: true}))).toBe(false)
    }
    expect(onClick).not.toHaveBeenCalled()
    expect(hrefBuilder).not.toHaveBeenCalled()
  })

  it('passes props and refs through as without replacing target data-component', async () => {
    const ref = createRef<HTMLAnchorElement>()
    const Link = forwardRef<HTMLAnchorElement, ComponentPropsWithoutRef<'a'> & {prefetch: string}>(function Link(
      {children, prefetch, ...props},
      linkRef,
    ) {
      return (
        <a ref={linkRef} data-component="RouterLink" data-prefetch={prefetch} {...props}>
          {children}
        </a>
      )
    })
    HTMLRender(
      <Pagination.Root
        as="section"
        aria-label="Search results"
        pageCount={4}
        currentPage={2}
        hrefBuilder={num => `?page=${num}`}
      >
        <Pagination.Previous as={Link} ref={ref} prefetch="intent">
          Older results
        </Pagination.Previous>
        <Pagination.Page page={2} />
        <Pagination.Ellipsis as="i" />
        <Pagination.Page page={4} />
      </Pagination.Root>,
    )

    const nav = page.getByRole('navigation', {name: 'Search results'})
    await expect.element(nav).toHaveAttribute('data-component', 'Pagination.Root')
    const link = nav.getByRole('link', {name: 'Older results'})
    await expect.element(link).toHaveAttribute('data-component', 'RouterLink')
    await expect.element(link).toHaveAttribute('href', '?page=1')
    await expect.element(link).toHaveAttribute('data-prefetch', 'intent')
    expect(ref.current).toBe(link.element())
    await expect.element(nav.getByRole('link', {name: 'Page 2'})).toHaveAttribute('aria-current', 'page')
    await expect.element(nav.getByText('…')).toHaveAttribute('aria-hidden', 'true')
  })

  it('merges element and function render props, refs, and handlers', async () => {
    const outerRef = createRef<HTMLElement>()
    const elementRef = createRef<HTMLButtonElement>()
    const fnRef = createRef<HTMLAnchorElement>()
    const calls: string[] = []
    const {unmount} = HTMLRender(
      <Pagination.Root pageCount={2} onCurrentPageChange={() => calls.push('proposal')} hrefBuilder={n => `#p-${n}`}>
        <Pagination.Next
          ref={outerRef}
          aria-label="Part label"
          className="part"
          style={{color: 'red', padding: '4px'}}
          onClick={() => calls.push('part')}
          render={
            <Button
              ref={elementRef}
              aria-label="Advance"
              onClick={() => calls.push('element')}
              className="target"
              style={{color: 'blue'}}
            />
          }
        />
        <Pagination.Next
          ref={fnRef}
          render={(props, {page: destination, pageCount, disabled}) => (
            <a {...props} aria-label={`Jump to ${destination} of ${pageCount}`} data-at-end={disabled}>
              {props.children}
            </a>
          )}
        />
      </Pagination.Root>,
    )

    const link = page.getByRole('link', {name: 'Jump to 2 of 2'})
    await expect.element(link).toHaveAttribute('href', '#p-2')
    await expect.element(link).toHaveAttribute('data-at-end', 'false')
    await expect.element(link).toHaveAttribute('data-component', 'Pagination.Next')
    expect(fnRef.current).toBe(link.element())

    const button = page.getByRole('button', {name: 'Advance'})
    expect(outerRef.current).toBe(button.element())
    expect(elementRef.current).toBe(button.element())
    await expect.element(button).toHaveAttribute('data-component', 'Button')
    expect(Array.from(button.element().classList).slice(-4)).toEqual([classes.Page, classes.Step, 'part', 'target'])
    expect((button.element() as HTMLElement).style.color).toBe('blue')
    expect((button.element() as HTMLElement).style.padding).toBe('4px')
    await userEvent.click(button)
    expect(calls).toEqual(['proposal', 'part', 'element'])
    await expect.element(button).toBeDisabled()
    await expect.element(button).not.toHaveAttribute('aria-disabled')

    unmount()
    expect(outerRef.current).toBeNull()
    expect(elementRef.current).toBeNull()
  })

  it('rejects invalid render targets', () => {
    expect(() => {
      // @ts-expect-error Exercise runtime validation of an invalid render prop.
      renderToString(<Pagination.Ellipsis render="span" />)
    }).toThrow('Pagination.Ellipsis `render` must be a React element or a render function.')
    expect(() => renderToString(<Pagination.Ellipsis render={<></>} />)).toThrow(
      'Pagination.Ellipsis needs an element that accepts props and a ref.',
    )
  })
})
