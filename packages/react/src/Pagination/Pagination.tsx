import React from 'react'
import {buildComponentData, buildPaginationModel, defaultHrefBuilder, type PageDataProps} from './model'
import type {ResponsiveValue} from '../hooks/useResponsiveValue'
import {viewportRanges} from '../hooks/useResponsiveValue'
import {clsx} from 'clsx'
import classes from './Pagination.module.css'
import {
  PageLabel,
  PaginationEllipsis,
  PaginationNext,
  PaginationPage,
  PaginationPages,
  PaginationPrevious,
  PaginationRoot,
} from './PaginationParts'

const getViewportRangesToHidePages = (showPages: PaginationProps['showPages']) => {
  if (showPages && typeof showPages !== 'boolean') {
    return Object.keys(showPages).filter(key => !showPages[key as keyof typeof viewportRanges]) as Array<
      keyof typeof viewportRanges
    >
  }

  if (showPages) {
    return []
  } else {
    return Object.keys(viewportRanges) as Array<keyof typeof viewportRanges>
  }
}

export type PageProps = {
  /* Unique key for the page number */
  key: string
  /* Children to render, typically the page number, 'Prev', or 'Next' */
  children: React.ReactNode
  /* Page number */
  number: number
  /* Default styles for the page number */
  className: string
  /* Stable selector for testing and styling */
  'data-component': 'Pagination.Page'
} & Omit<PageDataProps['props'], 'as' | 'role'>

type UsePaginationPagesParameters = {
  pageCount: number
  currentPage: number
  onPageChange: (e: React.MouseEvent, n: number) => void
  hrefBuilder: (n: number) => string
  marginPageCount: number
  showPages?: PaginationProps['showPages']
  surroundingPageCount: number
  renderPage?: (props: PageProps) => React.ReactNode
}

function usePaginationPages({
  pageCount,
  currentPage,
  onPageChange,
  hrefBuilder,
  marginPageCount,
  showPages,
  surroundingPageCount,
  renderPage,
}: UsePaginationPagesParameters) {
  const pageChange = React.useCallback((n: number) => (e: React.MouseEvent) => onPageChange(e, n), [onPageChange])

  const model = React.useMemo(() => {
    return buildPaginationModel(pageCount, currentPage, !!showPages, marginPageCount, surroundingPageCount)
  }, [pageCount, currentPage, showPages, marginPageCount, surroundingPageCount])

  const children = React.useMemo(() => {
    return model.map(page => {
      const {props, key, content} = buildComponentData(page, hrefBuilder, pageChange(page.num))
      if (renderPage && props.as !== 'span') {
        return renderPage({
          key,
          children: (
            <PageLabel direction={key} configured>
              {content}
            </PageLabel>
          ),
          number: page.num,
          className: classes.Page,
          'data-component': 'Pagination.Page',
          ...props,
        })
      }
      const Component = props.as || 'a'

      const dataComponentAttribute =
        props.rel === 'prev'
          ? 'Pagination.PreviousPage'
          : props.rel === 'next'
            ? 'Pagination.NextPage'
            : 'Pagination.Page'

      return (
        // @ts-ignore giving me grief about children and "as" props
        <Component key={key} className={clsx(classes.Page)} data-component={dataComponentAttribute} {...props}>
          <PageLabel direction={key} configured>
            {content}
          </PageLabel>
        </Component>
      )
    })
  }, [model, hrefBuilder, pageChange, renderPage])

  return children
}

export type PaginationProps = {
  /** Class name for custom styling on the navigation element. */
  className?: string
  /** The total number of pages. */
  pageCount: number
  /** The currently selected page (1-based). */
  currentPage: number
  /** Called with event and page number when a page is clicked. */
  onPageChange?: (e: React.MouseEvent, n: number) => void
  /** A function to generate links based on page number. Defaults to linking to `#<page number>`. */
  hrefBuilder?: (n: number) => string
  /**
   * How many pages to always show at the left and right of the component.
   * @default 1
   */
  marginPageCount?: number
  /**
   * Whether or not to show the individual page links.
   * @default true
   */
  showPages?: boolean | ResponsiveValue<boolean>
  /**
   * How many pages to display on each side of the currently selected page.
   * @default 2
   */
  surroundingPageCount?: number
  /** Render each page link with a custom element. The callback receives the link props and page number. */
  renderPage?: (props: PageProps) => React.ReactNode
}

const Pagination: React.ForwardRefExoticComponent<
  PaginationProps & {
    /** Ref forwarded to the navigation element. */
    ref?: React.RefAttributes<HTMLElement>['ref']
  }
> = React.forwardRef<HTMLElement, PaginationProps>(function Pagination(
  {
    className,
    pageCount,
    currentPage,
    onPageChange = noop,
    hrefBuilder = defaultHrefBuilder,
    marginPageCount = 1,
    showPages = true,
    surroundingPageCount = 2,
    renderPage,
    ...rest
  },
  ref,
) {
  const pageElements = usePaginationPages({
    pageCount,
    currentPage,
    onPageChange,
    hrefBuilder,
    marginPageCount,
    showPages,
    surroundingPageCount,
    renderPage,
  })

  return (
    <nav
      className={clsx(classes.PaginationContainer, className)}
      aria-label="Pagination"
      data-component="Pagination"
      {...rest}
      ref={ref}
    >
      <div
        className={classes.TablePaginationSteps}
        data-hidden-viewport-ranges={getViewportRangesToHidePages(showPages).join(' ')}
      >
        {pageElements}
      </div>
    </nav>
  )
})

function noop() {}

const PaginationWithParts = Object.assign(Pagination, {
  Root: PaginationRoot,
  Previous: PaginationPrevious,
  Next: PaginationNext,
  Pages: PaginationPages,
  Page: PaginationPage,
  Ellipsis: PaginationEllipsis,
})

export default PaginationWithParts
