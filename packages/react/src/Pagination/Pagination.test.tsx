import {render as HTMLRender} from '@testing-library/react'
import {describe, expect, it, vi} from 'vitest'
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
    const onPageChange = vi.fn((event: React.MouseEvent) => event.preventDefault())
    HTMLRender(
      <Pagination pageCount={20} currentPage={10} hrefBuilder={num => `?page=${num}`} onPageChange={onPageChange} />,
    )

    const nav = page.getByRole('navigation', {name: 'Pagination'})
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
