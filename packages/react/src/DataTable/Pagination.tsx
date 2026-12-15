import {ChevronLeftIcon, ChevronRightIcon} from '@primer/octicons-react'
import type React from 'react'
import {useCallback, useEffect, useMemo, useRef, useState} from 'react'
import {Button} from '../internal/components/ButtonReset'
import {AriaStatus} from '../live-region'
import {VisuallyHidden} from '../VisuallyHidden'
import {useWarning} from '../internal/hooks/useWarning'
import type {ResponsiveValue} from '../hooks/useResponsiveValue'
import {viewportRanges} from '../hooks/useResponsiveValue'
import {buildPaginationModel} from '../Pagination/model'
import classes from './Pagination.module.css'
import {clsx} from 'clsx'

export type PaginationProps = Omit<React.ComponentPropsWithoutRef<'nav'>, 'onChange'> & {
  /**
   * Provide a label for the navigation landmark rendered by this component
   */
  'aria-label': string

  /**
   * Provide an optional index to specify the default selected page
   *
   * @default 0
   */
  defaultPageIndex?: number

  /**
   * Optionally provide an `id` that is placed on the navigation landmark
   * rendered by this component
   */
  id?: string

  /**
   * Optionally provide a handler that is called whenever the pagination state
   * is updated
   */
  onChange?: (state: PaginationState) => void

  /**
   * Optionally specify the number of items within a page
   *
   * @default 25
   */
  pageSize?: number

  /**
   * Whether to show the page numbers
   *
   * @default {narrow: false}
   */
  showPages?: boolean | ResponsiveValue<boolean>

  /**
   * Specify the total number of items within the collection
   */
  totalCount: number
}

const defaultShowPages = {
  narrow: false,
}

export function Pagination({
  'aria-label': label,
  defaultPageIndex,
  id,
  onChange,
  pageSize = 25,
  showPages = defaultShowPages,
  totalCount,
  className,
  ...rest
}: PaginationProps) {
  const {
    pageIndex,
    pageStart,
    pageEnd,
    pageCount,
    hasPreviousPage,
    hasNextPage,
    selectPage,
    selectNextPage,
    selectPreviousPage,
  } = usePagination({
    defaultPageIndex,
    onChange,
    pageSize,
    totalCount,
  })

  const getViewportRangesToHidePages = useCallback(() => {
    if (typeof showPages !== 'boolean') {
      return Object.keys(showPages).filter(key => !showPages[key as keyof typeof viewportRanges]) as Array<
        keyof typeof viewportRanges
      >
    }

    if (showPages) {
      return []
    } else {
      return Object.keys(viewportRanges) as Array<keyof typeof viewportRanges>
    }
  }, [showPages])

  const model = useMemo(() => {
    return buildPaginationModel(pageCount, pageIndex + 1, !!showPages, 1, 2)
  }, [pageCount, pageIndex, showPages])

  return (
    <nav
      {...rest}
      aria-label={label}
      className={clsx('TablePagination', classes.TablePagination, className)}
      id={id}
      data-component="Table.Pagination"
    >
      <Range pageStart={pageStart} pageEnd={pageEnd} totalCount={totalCount} />
      <ol
        className={clsx('TablePaginationSteps', classes.TablePaginationSteps)}
        data-hidden-viewport-ranges={getViewportRangesToHidePages().join(' ')}
      >
        <Step>
          <Button
            className={clsx('TablePaginationAction', classes.TablePaginationAction)}
            type="button"
            data-has-page={hasPreviousPage ? true : undefined}
            aria-disabled={!hasPreviousPage ? true : undefined}
            data-component="Table.Pagination.PreviousPageButton"
            onClick={() => {
              if (!hasPreviousPage) {
                return
              }
              selectPreviousPage()
            }}
          >
            {hasPreviousPage ? <ChevronLeftIcon /> : null}
            <span>Previous</span>
            <VisuallyHidden>&nbsp;page</VisuallyHidden>
          </Button>
        </Step>
        {model.map((page, i) => {
          if (page.type === 'BREAK') {
            return <TruncationStep key={`truncation-${i}`} />
          } else if (page.type === 'NUM') {
            return (
              <Step key={i}>
                <Page
                  active={!!page.selected}
                  onClick={() => {
                    selectPage(page.num - 1)
                  }}
                >
                  {page.num}
                  {page.precedesBreak ? <VisuallyHidden>…</VisuallyHidden> : null}
                </Page>
              </Step>
            )
          }
        })}
        <Step>
          <Button
            className={clsx('TablePaginationAction', classes.TablePaginationAction)}
            type="button"
            data-has-page={hasNextPage ? true : undefined}
            aria-disabled={!hasNextPage ? true : undefined}
            data-component="Table.Pagination.NextPageButton"
            onClick={() => {
              if (!hasNextPage) {
                return
              }
              selectNextPage()
            }}
          >
            <span>Next</span>
            <VisuallyHidden>&nbsp;page</VisuallyHidden>
            {hasNextPage ? <ChevronRightIcon /> : null}
          </Button>
        </Step>
      </ol>
    </nav>
  )
}

type RangeProps = {
  pageStart: number
  pageEnd: number
  totalCount: number
}

function Range({pageStart, pageEnd, totalCount}: RangeProps) {
  const start = totalCount === 0 ? 0 : pageStart + 1
  const end = pageEnd
  return (
    <>
      <VisuallyHidden>
        <AriaStatus>
          Showing {start} through {end} of {totalCount}
        </AriaStatus>
      </VisuallyHidden>
      <p className={clsx('TablePaginationRange', classes.TablePaginationRange)} data-component="Table.Pagination.Range">
        {start}
        <VisuallyHidden>&nbsp;through&nbsp;</VisuallyHidden>
        <span aria-hidden="true">‒</span>
        {end} of {totalCount}
      </p>
    </>
  )
}

function TruncationStep() {
  return (
    <li
      aria-hidden="true"
      className={clsx('TablePaginationTruncationStep', classes.TablePaginationTruncationStep)}
      data-component="Table.Pagination.TruncationStep"
    >
      …
    </li>
  )
}

function Step({children}: React.PropsWithChildren) {
  return (
    <li className={clsx('TablePaginationStep', classes.TablePaginationStep)} data-component="Table.Pagination.Step">
      {children}
    </li>
  )
}

type PageProps = React.PropsWithChildren<{
  active: boolean
  onClick: () => void
}>

function Page({active, children, onClick}: PageProps) {
  return (
    <Button
      className={clsx('TablePaginationPage', classes.TablePaginationPage)}
      type="button"
      data-active={active ? true : undefined}
      aria-current={active ? true : undefined}
      onClick={onClick}
      data-component="Table.Pagination.Page"
    >
      <VisuallyHidden>Page&nbsp;</VisuallyHidden>
      {children}
    </Button>
  )
}

type PaginationState = {
  /**
   * The index of currently selected page
   */
  pageIndex: number
}

type PaginationConfig = {
  /**
   * Provide an optional index to specify the default selected page
   */
  defaultPageIndex?: number

  /**
   * Provide an optional handler that is called whenever the pagination state
   * has changed
   */
  onChange?: (state: PaginationState) => void

  /**
   * Specify the number of items within a page
   */
  pageSize: number

  /**
   * Specify the total number of items within the collection
   */
  totalCount: number
}

type PaginationResult = {
  /**
   * The index for the currently selected page
   */
  pageIndex: number

  /**
   * The number that represents the position of the item at the beginning of the
   * current page.
   */
  pageStart: number

  /**
   * The number that represents the position of the item at the end of the
   * current page.
   */
  pageEnd: number

  /**
   * The number of pages in the current pagination context
   */
  pageCount: number

  /**
   * Indicates if a previous page is available given the current state and
   * pagination options
   */
  hasPreviousPage: boolean

  /**
   * Indicates if a next page is available given the current state and
   * pagination options
   */
  hasNextPage: boolean

  /**
   * Perform an action to select the page at the given index
   */
  selectPage: (pageIndex: number) => void

  /**
   * Perform an action to select the previous page, if one is available
   */
  selectPreviousPage: () => void

  /**
   * Perform an action to select the next page, if one is available
   */
  selectNextPage: () => void
}

function usePagination(config: PaginationConfig): PaginationResult {
  const {defaultPageIndex, onChange, pageSize, totalCount} = config
  const calculatedPageCount = Math.ceil(totalCount / pageSize)
  const pageCount = Number.isFinite(calculatedPageCount) ? calculatedPageCount : 0
  const warning = useWarning()
  const validDefaultPageIndex =
    defaultPageIndex !== undefined &&
    defaultPageIndex >= 0 &&
    (defaultPageIndex < pageCount || (defaultPageIndex === 0 && pageCount === 0))
  const [defaultIndex, setDefaultIndex] = useState(() => {
    if (defaultPageIndex !== undefined) {
      if (validDefaultPageIndex) {
        return defaultPageIndex
      }

      warning(
        true,
        // eslint-disable-next-line github/unescaped-html-literal
        '<Pagination> expected `defaultPageIndex` to be less than the ' +
          'total number of pages. Instead, received a `defaultPageIndex` ' +
          'of %s with %s total pages.',
        defaultPageIndex,
        pageCount,
      )
    }

    return 0
  })
  const [storedPageIndex, setPageIndex] = useState(defaultIndex)
  const previousPageIndex = useRef(storedPageIndex)
  const previousDefaultIndex = useRef(defaultIndex)
  const lastClampedPageIndex = useRef<number | undefined>(undefined)
  const defaultPageIndexChanged = validDefaultPageIndex && defaultIndex !== defaultPageIndex
  const pageIndex = defaultPageIndexChanged ? defaultPageIndex : Math.min(storedPageIndex, Math.max(0, pageCount - 1))
  if (defaultPageIndexChanged) {
    setDefaultIndex(defaultPageIndex)
  }
  if (pageIndex !== storedPageIndex) {
    setPageIndex(pageIndex)
  }
  useEffect(() => {
    // Prop changes can update parent state only after this component commits.
    if (previousPageIndex.current !== pageIndex || previousDefaultIndex.current !== defaultIndex) {
      const pageChanged = previousPageIndex.current !== pageIndex
      const defaultChanged = previousDefaultIndex.current !== defaultIndex
      // The parent can echo the last clamped index through defaultPageIndex.
      const echoedClamp = defaultChanged && !pageChanged && defaultIndex === lastClampedPageIndex.current
      previousPageIndex.current = pageIndex
      previousDefaultIndex.current = defaultIndex
      lastClampedPageIndex.current = pageChanged && !defaultChanged && onChange ? pageIndex : undefined
      // eslint-disable-next-line react-you-might-not-need-an-effect/no-event-handler
      if (!echoedClamp) {
        // eslint-disable-next-line react-you-might-not-need-an-effect/no-pass-live-state-to-parent, react-you-might-not-need-an-effect/no-pass-data-to-parent
        onChange?.({pageIndex})
      }
    } else {
      // Only suppress an echo during the next commit after a clamp.
      lastClampedPageIndex.current = undefined
    }
  })

  const pageStart = pageIndex * pageSize
  const pageEnd = Math.min((pageIndex + 1) * pageSize, totalCount)
  const hasNextPage = pageIndex + 1 < pageCount
  const hasPreviousPage = pageIndex > 0

  function selectPage(newPageIndex: number) {
    if (pageIndex !== newPageIndex) {
      setPageIndex(newPageIndex)
      previousPageIndex.current = newPageIndex
      lastClampedPageIndex.current = undefined
      onChange?.({pageIndex: newPageIndex})
    }
  }

  function selectPreviousPage() {
    if (hasPreviousPage) {
      selectPage(pageIndex - 1)
    }
  }

  function selectNextPage() {
    if (hasNextPage) {
      selectPage(pageIndex + 1)
    }
  }

  return {
    pageIndex,
    pageStart,
    pageEnd,
    pageCount,
    hasNextPage,
    hasPreviousPage,
    selectPage,
    selectPreviousPage,
    selectNextPage,
  }
}
