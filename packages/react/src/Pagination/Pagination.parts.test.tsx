import {act, render} from '@testing-library/react'
import {createRef, forwardRef, type ComponentPropsWithoutRef} from 'react'
import {renderToString} from 'react-dom/server'
import {describe, expect, it, vi} from 'vitest'
import {page, userEvent} from 'vitest/browser'
import {Button} from '../Button'
import Pagination from './Pagination'
import classes from './Pagination.module.css'

function _typeChecks() {
  const ref = createRef<HTMLButtonElement>()
  return (
    <>
      <Pagination currentPage={1} pageCount={2} />
      {
        // @ts-expect-error system props should not be accepted
        <Pagination currentPage={1} pageCount={2} backgroundColor="palegoldenrod" />
      }
      <Pagination.Next as="button" ref={ref} onClick={event => event.currentTarget.focus()} />
      {
        // @ts-expect-error href belongs to anchors
        <Pagination.Page page={2} as="button" href="?page=2" />
      }
    </>
  )
}
void _typeChecks

describe('Pagination parts', () => {
  it('updates uncontrolled state via keyboard without submitting a form or navigating', async () => {
    const onSubmit = vi.fn()
    const hash = window.location.hash
    render(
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
      render(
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
    const {unmount} = render(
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

    await userEvent.click(page.getByRole('link', {name: 'Next Page'}))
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
    render(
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
    render(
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
    render(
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
    await expect.element(nav).toHaveAttribute('data-component', 'Pagination')
    const link = nav.getByRole('link', {name: 'Older results'})
    await expect.element(link).toHaveAttribute('data-component', 'RouterLink')
    await expect.element(link).toHaveAttribute('href', '?page=1')
    await expect.element(link).toHaveAttribute('data-prefetch', 'intent')
    expect(ref.current).toBe(link.element())
    await expect.element(nav.getByRole('link', {name: 'Page 2'})).toHaveAttribute('aria-current', 'page')
    await expect.element(nav.getByText('…')).toHaveAttribute('aria-hidden', 'true')
  })

  it('merges element and function render props, refs, and handlers, and rejects as with render', async () => {
    const outerRef = createRef<HTMLButtonElement>()
    const elementRef = createRef<HTMLButtonElement>()
    const fnRef = createRef<HTMLAnchorElement>()
    const calls: string[] = []
    const {unmount} = render(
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

    expect(() => {
      // @ts-expect-error as and render cannot be used together
      renderToString(<Pagination.Ellipsis as="i" render={<span />} />)
    }).toThrow('Pagination.Ellipsis: Pass either `as` or `render`, not both.')
  })
})
