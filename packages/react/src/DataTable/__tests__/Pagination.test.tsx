import {page, userEvent} from 'vitest/browser'
import {beforeEach, describe, expect, it, vi} from 'vitest'
import {Pagination} from '../Pagination'
import {act, fireEvent, render} from '@testing-library/react'
import {StrictMode, useCallback, useState} from 'react'
import {implementsClassName} from '../../utils/testing'
import classes from '../Pagination.module.css'

describe('Table.Pagination', () => {
  beforeEach(async () => {
    await page.viewport(1400, 728)
  })

  implementsClassName(
    props => <Pagination aria-label="Pagination" totalCount={100} {...props} />,
    classes.TablePagination,
  )

  it.each([
    {showPages: {regular: false, wide: true}, visible: true},
    {showPages: {regular: false}, visible: false},
  ])('resolves $showPages at the wide breakpoint', async ({showPages, visible}) => {
    const {container} = render(<Pagination aria-label="Pages" totalCount={150} pageSize={10} showPages={showPages} />)
    const pageNumber = container.querySelector('[data-component="Table.Pagination.Page"]')

    await page.viewport(1399, 728)
    expect(pageNumber).not.toBeVisible()
    await page.viewport(1400, 728)
    if (visible) {
      expect(pageNumber).toBeVisible()
    } else {
      expect(pageNumber).not.toBeVisible()
    }
  })

  it('should support additional props on the navigation landmark', () => {
    const {container} = render(<Pagination aria-label="Pagination" totalCount={100} data-testid="pagination" />)
    expect(container.querySelector('nav')).toHaveAttribute('data-testid', 'pagination')
    expect(container.querySelector('nav')).toHaveAttribute('data-component', 'Table.Pagination')
  })

  it('should render a navigation landmark with an accessible name provided by `aria-label`', async () => {
    render(<Pagination aria-label="Pagination" totalCount={100} />)
    await expect
      .element(
        page.getByRole('navigation', {
          name: 'Pagination',
          exact: true,
        }),
      )
      .toBeInTheDocument()
  })

  it('keeps the current page in bounds when the row count shrinks', () => {
    const {rerender} = render(<Pagination aria-label="Pagination" defaultPageIndex={3} totalCount={100} />)
    expect(getCurrentPage()).toHaveTextContent('4')
    rerender(<Pagination aria-label="Pagination" defaultPageIndex={3} totalCount={40} />)
    expect(getCurrentPage()).toHaveTextContent('2')
    rerender(<Pagination aria-label="Pagination" defaultPageIndex={3} totalCount={0} />)
    expect(getPages().some(button => button.hasAttribute('aria-current'))).toBe(false)
    expect(getPageRange()).toEqual('0 through 0 of 0')
    expect(page.getByText('Showing 0 through 0 of 0', {exact: true}).element()).toBeInTheDocument()
  })

  it.each([
    {totalCount: 0, pageSize: 0},
    {totalCount: 25, pageSize: 0},
    {totalCount: Number.NaN, pageSize: 25},
  ])('does not re-render indefinitely for an invalid page count: $totalCount / $pageSize', props => {
    render(<Pagination aria-label="Pagination" {...props} />)
    expect(page.getByRole('navigation', {name: 'Pagination', exact: true}).element()).toBeInTheDocument()
    expect(getPages()).toHaveLength(0)
  })

  it('notifies the parent after clamping so it can display the remaining rows', () => {
    const onChange = vi.fn()
    function PaginatedRows({totalCount}: {totalCount: number}) {
      const [pageIndex, setPageIndex] = useState(3)
      const rows = Array.from({length: totalCount}, (_, index) => `Row ${index + 1}`)
      return (
        <>
          <div>{rows.slice(pageIndex * 25, (pageIndex + 1) * 25).join(', ')}</div>
          <Pagination
            aria-label="Pagination"
            defaultPageIndex={3}
            totalCount={totalCount}
            onChange={state => {
              onChange(state)
              setPageIndex(state.pageIndex)
            }}
          />
        </>
      )
    }

    const {rerender} = render(
      <StrictMode>
        <PaginatedRows totalCount={100} />
      </StrictMode>,
    )
    expect(page.getByText('Row 76', {exact: false}).element()).toBeInTheDocument()
    rerender(
      <StrictMode>
        <PaginatedRows totalCount={40} />
      </StrictMode>,
    )
    expect(onChange).toHaveBeenCalledTimes(1)
    expect(onChange).toHaveBeenLastCalledWith({pageIndex: 1})
    expect(page.getByText('Row 26', {exact: false}).element()).toBeInTheDocument()
    expect(getCurrentPage()).toHaveTextContent('2')

    rerender(
      <StrictMode>
        <PaginatedRows totalCount={0} />
      </StrictMode>,
    )
    expect(onChange).toHaveBeenCalledTimes(2)
    expect(onChange).toHaveBeenLastCalledWith({pageIndex: 0})

    rerender(
      <StrictMode>
        <PaginatedRows totalCount={100} />
      </StrictMode>,
    )
    expect(onChange).toHaveBeenCalledTimes(2)
    expect(
      page.getByText(Array.from({length: 25}, (_, index) => `Row ${index + 1}`).join(', '), {exact: true}).element(),
    ).toBeInTheDocument()
    expect(getCurrentPage()).toHaveTextContent('1')
  })

  it('does not report a clamped index again when the parent echoes it as the default', () => {
    const onChange = vi.fn()
    function PaginationWithEcho({totalCount}: {totalCount: number}) {
      const [pageIndex, setPageIndex] = useState(3)
      return (
        <Pagination
          aria-label="Pagination"
          defaultPageIndex={pageIndex}
          totalCount={totalCount}
          onChange={state => {
            onChange(state)
            setPageIndex(state.pageIndex)
          }}
        />
      )
    }

    const {rerender} = render(
      <StrictMode>
        <PaginationWithEcho totalCount={100} />
      </StrictMode>,
    )
    rerender(
      <StrictMode>
        <PaginationWithEcho totalCount={40} />
      </StrictMode>,
    )
    expect(onChange).toHaveBeenCalledExactlyOnceWith({pageIndex: 1})
    expect(getCurrentPage()).toHaveTextContent('2')

    rerender(
      <StrictMode>
        <PaginationWithEcho totalCount={0} />
      </StrictMode>,
    )
    expect(onChange).toHaveBeenCalledTimes(2)
    expect(onChange).toHaveBeenLastCalledWith({pageIndex: 0})

    rerender(
      <StrictMode>
        <PaginationWithEcho totalCount={100} />
      </StrictMode>,
    )
    expect(onChange).toHaveBeenCalledTimes(2)
    expect(getCurrentPage()).toHaveTextContent('1')
  })

  it('reports a later default change to the clamped page after an unrelated commit', () => {
    const onChange = vi.fn()
    const {rerender} = render(
      <Pagination aria-label="Pagination" defaultPageIndex={3} totalCount={100} onChange={onChange} />,
    )
    rerender(<Pagination aria-label="Pagination" defaultPageIndex={3} totalCount={40} onChange={onChange} />)
    rerender(
      <Pagination aria-label="Pagination" id="updated" defaultPageIndex={3} totalCount={40} onChange={onChange} />,
    )
    rerender(
      <Pagination aria-label="Pagination" id="updated" defaultPageIndex={1} totalCount={40} onChange={onChange} />,
    )

    expect(onChange.mock.calls).toEqual([[{pageIndex: 1}], [{pageIndex: 1}]])
  })

  it('accepts an empty-table default before returning to a later page', () => {
    const onChange = vi.fn()
    const {rerender} = render(
      <Pagination aria-label="Pagination" defaultPageIndex={3} totalCount={100} onChange={onChange} />,
    )
    rerender(<Pagination aria-label="Pagination" defaultPageIndex={3} totalCount={0} onChange={onChange} />)
    rerender(<Pagination aria-label="Pagination" defaultPageIndex={0} totalCount={0} onChange={onChange} />)
    expect(onChange).toHaveBeenCalledExactlyOnceWith({pageIndex: 0})

    rerender(<Pagination aria-label="Pagination" defaultPageIndex={3} totalCount={100} onChange={onChange} />)
    expect(getCurrentPage()).toHaveTextContent('4')
    expect(onChange).toHaveBeenLastCalledWith({pageIndex: 3})
  })

  it('accepts page zero as the default for an empty table', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    render(<Pagination aria-label="Pagination" defaultPageIndex={0} totalCount={0} />)
    expect(warn).not.toHaveBeenCalled()
  })

  it('reports a clamp when selecting a page also shrinks the row count', async () => {
    const onChange = vi.fn()
    function PaginationWithShrinkingRows() {
      const [totalCount, setTotalCount] = useState(50)
      const [parentPageIndex, setParentPageIndex] = useState(0)
      const handleChange = useCallback((state: {pageIndex: number}) => {
        onChange(state)
        setParentPageIndex(state.pageIndex)
        setTotalCount(25)
      }, [])
      return (
        <>
          <div>Parent page {parentPageIndex + 1}</div>
          <Pagination aria-label="Pagination" totalCount={totalCount} onChange={handleChange} />
        </>
      )
    }

    render(<PaginationWithShrinkingRows />)
    await userEvent.click(getPage(1))

    expect(onChange.mock.calls).toEqual([[{pageIndex: 1}], [{pageIndex: 0}]])
    expect(page.getByText('Parent page 1', {exact: true}).element()).toBeInTheDocument()
    expect(getCurrentPage()).toHaveTextContent('1')
  })

  it('applies a valid default page reset when the row count shrinks at the same time', () => {
    const onChange = vi.fn()
    const {rerender} = render(
      <Pagination aria-label="Pagination" defaultPageIndex={3} totalCount={100} onChange={onChange} />,
    )

    rerender(<Pagination aria-label="Pagination" defaultPageIndex={0} totalCount={40} onChange={onChange} />)

    expect(getCurrentPage()).toHaveTextContent('1')
    expect(getPageRange()).toEqual('1 through 25 of 40')
    expect(onChange).toHaveBeenCalledExactlyOnceWith({pageIndex: 0})
  })

  it('reports an independent default page reset after clamping', () => {
    const onChange = vi.fn()
    const {rerender} = render(
      <Pagination aria-label="Pagination" defaultPageIndex={3} totalCount={100} onChange={onChange} />,
    )
    rerender(<Pagination aria-label="Pagination" defaultPageIndex={3} totalCount={40} onChange={onChange} />)
    rerender(<Pagination aria-label="Pagination" defaultPageIndex={0} totalCount={40} onChange={onChange} />)

    expect(onChange.mock.calls).toEqual([[{pageIndex: 1}], [{pageIndex: 0}]])
    expect(getCurrentPage()).toHaveTextContent('1')
  })

  it('notifies when the default page changes to the selected page', async () => {
    const onChange = vi.fn()
    const {rerender} = render(
      <Pagination aria-label="Pagination" defaultPageIndex={0} totalCount={100} onChange={onChange} />,
    )
    await userEvent.click(getPage(1))
    onChange.mockClear()

    rerender(<Pagination aria-label="Pagination" defaultPageIndex={1} totalCount={100} onChange={onChange} />)

    expect(onChange).toHaveBeenCalledExactlyOnceWith({pageIndex: 1})
  })

  it('should set the initial selected page to the first page', () => {
    render(<Pagination aria-label="Pagination" totalCount={100} />)
    expect(getCurrentPage()).toEqual(getFirstPage())
  })

  it('should initialize `pageIndex` to `defaultPageIndex`', () => {
    render(<Pagination aria-label="Pagination" defaultPageIndex={3} pageSize={25} totalCount={100} />)
    expect(getCurrentPage()).toEqual(getLastPage())
  })

  it('should select the correct page with `defaultPageIndex`', () => {
    render(<Pagination aria-label="Pagination" defaultPageIndex={4} pageSize={10} totalCount={100} />)
    const expectedPage = getPages().filter(p => p.textContent.includes('5'))[0]
    expect(getCurrentPage()).toEqual(expectedPage)
  })

  it('should show the expected steps when `defaultPageIndex` is provided', () => {
    render(<Pagination aria-label="Pagination" defaultPageIndex={6} pageSize={10} totalCount={100} />)
    const pages = getPages().map(p => p.textContent.replace(/[a-z]|\s+/gi, ''))
    expect(pages).toEqual(['1…', '4', '5', '6', '7', '8', '9', '10'])
  })

  it('should warn if `defaultPageIndex` is not a valid `pageIndex`', () => {
    const spy = vi.spyOn(console, 'warn').mockImplementation(() => {})
    render(<Pagination aria-label="Pagination" defaultPageIndex={4} pageSize={25} totalCount={100} />)
    expect(spy).toHaveBeenCalledWith(
      'Warning:',
      expect.stringMatching(
        // eslint-disable-next-line github/unescaped-html-literal
        '<Pagination> expected `defaultPageIndex` to be less than the total number of pages. Instead, received a `defaultPageIndex` of 4 with 4 total pages.',
      ),
    )
  })

  it('should set the `id` prop on the rendered navigation landmark', async () => {
    render(<Pagination aria-label="Test label" id="test-id" totalCount={100} />)
    await expect
      .element(
        page.getByRole('navigation', {
          name: 'Test label',
          exact: true,
        }),
      )
      .toHaveAttribute('id', 'test-id')
  })

  describe('with one page', () => {
    it('should only display one page', () => {
      render(<Pagination aria-label="Test label" pageSize={25} totalCount={25} />)

      expect(getPages()).toHaveLength(1)
      expect(getCurrentPage()).toEqual(getPage(0))
      expect(getPageRange()).toEqual('1 through 25 of 25')
    })

    it('should not call `onChange` when a page or action is interacted with', async () => {
      const onChange = vi.fn()

      render(<Pagination aria-label="Test label" onChange={onChange} pageSize={25} totalCount={25} />)

      expect(getPages()).toHaveLength(1)
      expect(getCurrentPage()).toEqual(getPage(0))
      expect(getPageRange()).toEqual('1 through 25 of 25')

      await userEvent.click(getPage(0))
      expect(onChange).not.toHaveBeenCalled()

      // Browser clicks wait for aria-disabled buttons to become enabled.
      fireEvent.click(getNextPage())
      expect(onChange).not.toHaveBeenCalled()

      fireEvent.click(getPreviousPage())
      expect(onChange).not.toHaveBeenCalled()
    })

    it('should rerender many pages correctly', async () => {
      const onChange = vi.fn()

      const {rerender} = render(
        <Pagination aria-label="Test label" onChange={onChange} defaultPageIndex={0} pageSize={25} totalCount={25} />,
      )
      expect(getPages()).toHaveLength(1)
      expect(getCurrentPage()).toEqual(getPage(0))
      expect(getPageRange()).toEqual('1 through 25 of 25')

      await act(async () => {
        rerender(
          <Pagination onChange={onChange} aria-label="Test label" defaultPageIndex={2} pageSize={5} totalCount={300} />,
        )
        await Promise.resolve()
      })
      expect(getPageRange()).toEqual('11 through 15 of 300')
      expect(getCurrentPage()).toEqual(getPage(2))
      expect(getInvalidPages()).toHaveLength(0)
      expect(onChange).toHaveBeenCalledWith({
        pageIndex: 2,
      })
    })
  })

  describe('with two pages', () => {
    it('should display two pages', () => {
      render(<Pagination aria-label="Test label" pageSize={25} totalCount={50} />)

      expect(getPages()).toHaveLength(2)
      expect(getCurrentPage()).toEqual(getPage(0))
      expect(getPageRange()).toEqual('1 through 25 of 50')
    })

    it('should display two pages with correct range when totalCount is one plus pageSize', () => {
      render(<Pagination aria-label="Test label" pageSize={25} totalCount={26} />)

      expect(getPages()).toHaveLength(2)
      expect(getCurrentPage()).toEqual(getPage(0))
      expect(getPageRange()).toEqual('1 through 25 of 26')
    })

    it('should call `onChange` when clicking on pages', async () => {
      const onChange = vi.fn()

      render(<Pagination aria-label="Test label" onChange={onChange} pageSize={25} totalCount={50} />)

      await userEvent.click(getPage(1))
      expect(onChange).toHaveBeenCalledWith({
        pageIndex: 1,
      })
      expect(getPageRange()).toEqual('26 through 50 of 50')

      await userEvent.click(getPage(0))
      expect(onChange).toHaveBeenCalledWith({
        pageIndex: 0,
      })
      expect(getPageRange()).toEqual('1 through 25 of 50')
    })

    it('should rerender pager with correct page highlighted when clicking on pages and defaultPageIndex set', async () => {
      const onChange = vi.fn()

      render(
        <Pagination aria-label="Test label" onChange={onChange} defaultPageIndex={3} pageSize={25} totalCount={200} />,
      )

      expect(getPageRange()).toEqual('76 through 100 of 200')
      expect(getCurrentPage()).toEqual(getPage(3))

      await userEvent.click(getPage(1))
      expect(onChange).toHaveBeenCalledWith({
        pageIndex: 1,
      })
      expect(getPageRange()).toEqual('26 through 50 of 200')
      expect(getCurrentPage()).toEqual(getPage(1))

      await userEvent.click(getPage(0))
      expect(onChange).toHaveBeenCalledWith({
        pageIndex: 0,
      })
      expect(getPageRange()).toEqual('1 through 25 of 200')
      expect(getCurrentPage()).toEqual(getPage(0))
    })

    it('should call `onChange` when using the keyboard to interact with pages', async () => {
      const onChange = vi.fn()

      render(<Pagination aria-label="Test label" onChange={onChange} pageSize={25} totalCount={50} />)

      await userEvent.tab()
      expect(getPreviousPage()).toHaveFocus()

      await userEvent.tab()
      expect(getFirstPage()).toHaveFocus()

      await userEvent.tab()
      expect(getPage(1)).toHaveFocus()

      await userEvent.keyboard('{Enter}')
      expect(onChange).toHaveBeenCalledWith({
        pageIndex: 1,
      })
      expect(getPageRange()).toEqual('26 through 50 of 50')

      await userEvent.tab({shift: true})
      expect(getPage(0)).toHaveFocus()

      await userEvent.keyboard('{Enter}')
      expect(onChange).toHaveBeenCalledWith({
        pageIndex: 0,
      })
      expect(getPageRange()).toEqual('1 through 25 of 50')
    })

    it('should call `onChange` when clicking on previous or next', async () => {
      const onChange = vi.fn()

      render(<Pagination aria-label="Test label" onChange={onChange} pageSize={25} totalCount={50} />)

      fireEvent.click(getPreviousPage())
      expect(onChange).not.toHaveBeenCalled()

      await userEvent.click(getNextPage())
      expect(onChange).toHaveBeenCalledWith({
        pageIndex: 1,
      })

      await userEvent.click(getPreviousPage())
      expect(onChange).toHaveBeenCalledWith({
        pageIndex: 0,
      })
    })

    it('should rerender pager with correct page highlighted when clicking on previous or next and defaultPageIndex set', async () => {
      const onChange = vi.fn()

      render(
        <Pagination aria-label="Test label" onChange={onChange} defaultPageIndex={3} pageSize={25} totalCount={200} />,
      )

      expect(getPageRange()).toEqual('76 through 100 of 200')

      await userEvent.click(getNextPage())
      expect(onChange).toHaveBeenCalledWith({
        pageIndex: 4,
      })
      expect(getPageRange()).toEqual('101 through 125 of 200')
      expect(getCurrentPage()).toEqual(getPage(4))

      await userEvent.click(getPreviousPage())
      expect(onChange).toHaveBeenCalledWith({
        pageIndex: 3,
      })
      expect(getPageRange()).toEqual('76 through 100 of 200')
      expect(getCurrentPage()).toEqual(getPage(3))
    })

    it('should call `onChange` when using the keyboard to interact with previous or next', async () => {
      const onChange = vi.fn()

      render(<Pagination aria-label="Test label" onChange={onChange} pageSize={25} totalCount={50} />)

      await userEvent.tab()
      expect(getPreviousPage()).toHaveFocus()

      await userEvent.keyboard('{Enter}')
      expect(onChange).not.toHaveBeenCalled()

      await userEvent.tab()
      await userEvent.tab()
      await userEvent.tab()
      expect(getNextPage()).toHaveFocus()

      await userEvent.keyboard('{Enter}')
      expect(onChange).toHaveBeenCalledWith({
        pageIndex: 1,
      })

      await userEvent.tab({shift: true})
      await userEvent.tab({shift: true})
      await userEvent.tab({shift: true})
      expect(getPreviousPage()).toHaveFocus()

      await userEvent.keyboard('{Enter}')
      expect(onChange).toHaveBeenCalledWith({
        pageIndex: 0,
      })
    })

    it('should rerender many pages correctly', async () => {
      const onChange = vi.fn()

      const {rerender} = render(
        <Pagination aria-label="Test label" onChange={onChange} defaultPageIndex={1} pageSize={25} totalCount={50} />,
      )
      expect(getPages()).toHaveLength(2)
      expect(getCurrentPage()).toEqual(getPage(1))
      expect(getPageRange()).toEqual('26 through 50 of 50')

      await act(async () => {
        rerender(
          <Pagination aria-label="Test label" onChange={onChange} defaultPageIndex={0} pageSize={5} totalCount={300} />,
        )
        await Promise.resolve()
      })
      expect(getPageRange()).toEqual('1 through 5 of 300')
      expect(getCurrentPage()).toEqual(getPage(0))
      expect(getInvalidPages()).toHaveLength(0)
      expect(onChange).toHaveBeenCalledWith({
        pageIndex: 0,
      })
    })
  })

  describe('with three or more pages', () => {
    it('should have trailing truncation if there are more than two pages between the last page and the last visible page', () => {
      render(<Pagination aria-label="Test label" pageSize={10} totalCount={100} />)

      const lastPage = getLastPage()
      const previousStep = getPreviousStep(lastPage)

      expect(previousStep).toHaveAttribute('aria-hidden', 'true')
      expect(previousStep).toHaveTextContent('…')
    })

    it('should have leading truncation if there are more than two pages between the first page and the first visible page', () => {
      render(<Pagination aria-label="Test label" defaultPageIndex={9} pageSize={10} totalCount={100} />)

      const firstPage = getFirstPage()
      const nextStep = getNextStep(firstPage)

      expect(nextStep).toHaveAttribute('aria-hidden', 'true')
      expect(nextStep).toHaveTextContent('…')
    })

    it('should have leading and trailing truncation if there are more than two pages between visible pages and first and last pages', () => {
      render(<Pagination aria-label="Test label" defaultPageIndex={49} pageSize={10} totalCount={1000} />)

      const firstPage = getFirstPage()
      const nextStep = getNextStep(firstPage)

      expect(nextStep).toHaveAttribute('aria-hidden', 'true')
      expect(nextStep).toHaveTextContent('…')

      const lastPage = getLastPage()
      const previousStep = getPreviousStep(lastPage)

      expect(previousStep).toHaveAttribute('aria-hidden', 'true')
      expect(previousStep).toHaveTextContent('…')
    })

    it('should not have more than 7 pages when leading and trailing truncation are present', () => {
      render(<Pagination aria-label="Test label" defaultPageIndex={49} pageSize={10} totalCount={1000} />)
      const pages = getPages()
      expect(pages).toHaveLength(7)
    })
  })

  it('should rerender many pages correctly', async () => {
    const onChange = vi.fn()
    const {rerender} = render(
      <Pagination aria-label="Test label" onChange={onChange} defaultPageIndex={1} pageSize={10} totalCount={1000} />,
    )
    expect(getPages()).toHaveLength(8)
    expect(getCurrentPage()).toEqual(getPage(1))
    expect(getPageRange()).toEqual('11 through 20 of 1000')

    await act(async () => {
      rerender(
        <Pagination aria-label="Test label" onChange={onChange} defaultPageIndex={0} pageSize={5} totalCount={300} />,
      )
      await Promise.resolve()
    })
    expect(getPageRange()).toEqual('1 through 5 of 300')
    expect(getFirstPage()).toEqual(getCurrentPage())
    expect(getInvalidPages()).toHaveLength(0)
    expect(onChange).toHaveBeenCalledWith({
      pageIndex: 0,
    })
  })

  it('when rendering 3 pages and the second page is selected we should render a page number not ...', async () => {
    const onChange = vi.fn()
    render(<Pagination aria-label="Test label" onChange={onChange} defaultPageIndex={1} pageSize={2} totalCount={6} />)
    expect(getPageRange()).toEqual('3 through 4 of 6')
    expect(getCurrentPage()).toEqual(getPage(1))
    expect(getInvalidPages()).toHaveLength(0)
  })

  it('should display correct page range when navigating to page 4 with 100 items and page size of 15', async () => {
    // When we have 100 items spread across pages of 15 items, and we go to page 4, we should get the proper page range
    const onChange = vi.fn()

    render(<Pagination aria-label="Test label" onChange={onChange} pageSize={15} totalCount={100} />)

    // With 100 items and page size 15, we should have 7 pages total (pages 1-6 have 15 items each, page 7 has 10 items)
    const pages = getPages()
    expect(pages).toHaveLength(7)

    // Navigate to page 4 (index 3)
    await userEvent.click(getPage(3))

    expect(onChange).toHaveBeenCalledWith({
      pageIndex: 3,
    })

    // Page 4 should show items 46-60
    expect(getPageRange()).toEqual('46 through 60 of 100')
    expect(getCurrentPage()).toEqual(getPage(3))

    // Verify all pages are displayed (no truncation needed with only 7 pages)
    const pageNumbers = getPages().map(p => p.textContent.replace(/\D/g, ''))
    expect(pageNumbers).toEqual(['1', '2', '3', '4', '5', '6', '7'])
  })

  describe('data-component attributes', () => {
    it('should have data-component="Table.Pagination" on the nav element', () => {
      const {container} = render(<Pagination aria-label="Pagination" totalCount={100} />)
      expect(container.querySelector('[data-component="Table.Pagination"]')).toBeInTheDocument()
    })

    it('should have data-component="Table.Pagination.Range" on the range element', () => {
      const {container} = render(<Pagination aria-label="Pagination" totalCount={100} />)
      expect(container.querySelector('[data-component="Table.Pagination.Range"]')).toBeInTheDocument()
    })

    it('should have data-component="Table.Pagination.PreviousPageButton" on the previous button', () => {
      const {container} = render(<Pagination aria-label="Pagination" totalCount={100} />)
      expect(container.querySelector('[data-component="Table.Pagination.PreviousPageButton"]')).toBeInTheDocument()
    })

    it('should have data-component="Table.Pagination.NextPageButton" on the next button', () => {
      const {container} = render(<Pagination aria-label="Pagination" totalCount={100} />)
      expect(container.querySelector('[data-component="Table.Pagination.NextPageButton"]')).toBeInTheDocument()
    })

    it('should have data-component="Table.Pagination.Page" on page buttons', () => {
      const {container} = render(<Pagination aria-label="Pagination" showPages={true} totalCount={100} />)
      expect(container.querySelector('[data-component="Table.Pagination.Page"]')).toBeInTheDocument()
    })

    it('should have data-component="Table.Pagination.Step" on step elements', () => {
      const {container} = render(<Pagination aria-label="Pagination" showPages={true} totalCount={100} />)
      expect(container.querySelector('[data-component="Table.Pagination.Step"]')).toBeInTheDocument()
    })

    it('should have data-component="Table.Pagination.TruncationStep" on truncation elements', () => {
      // Need enough pages to show truncation (more than 7 pages)
      const {container} = render(<Pagination aria-label="Pagination" showPages={true} pageSize={10} totalCount={100} />)
      expect(container.querySelector('[data-component="Table.Pagination.TruncationStep"]')).toBeInTheDocument()
    })
  })
})

function getPages() {
  return page
    .getByRole('button')
    .elements()
    .filter(button => {
      return button.textContent.includes('Page')
    })
}

function getPage(index: number) {
  const pages = getPages()
  return pages[index]
}

function getCurrentPage() {
  const page = getPages().find(button => {
    return button.hasAttribute('aria-current')
  })
  if (page) {
    return page
  }

  throw new Error('Unable to find a button with `aria-current`')
}

function getPreviousPage() {
  return page
    .getByRole('button', {
      name: 'Previous page',
      exact: true,
    })
    .element()
}

function getNextPage() {
  return page
    .getByRole('button', {
      name: 'Next page',
      exact: true,
    })
    .element()
}

function getFirstPage() {
  const pages = getPages()
  return pages[0]
}

function getLastPage() {
  const pages = getPages()
  return pages[pages.length - 1]
}

function getInvalidPages() {
  return getPages().filter(p => p.textContent.match(/Page\s-/g) || p.textContent.match(/Page\s0$/g))
}

function getPageRange() {
  const element = document.querySelector('.TablePaginationRange')
  if (element && element.textContent) {
    return element.textContent.replace('‒', '').replaceAll(' ', ' ')
  }
  throw new Error('Unable to find the text for the page range component')
}

function getPreviousStep(element: Element) {
  const step = element.closest('li')
  if (step) {
    return step.previousElementSibling
  }
  throw new Error(`Unable to find previous step`)
}

function getNextStep(element: Element) {
  const step = element.closest('li')
  if (step) {
    return step.nextElementSibling
  }
  throw new Error(`Unable to find next step`)
}
