import React from 'react'
import {ChevronLeftIcon, ChevronRightIcon} from '@primer/octicons-react'
import {clsx} from 'clsx'
import {Button} from '../Button'
import {useControllableState} from '../hooks/useControllableState'
import {viewportRanges, type ResponsiveValue} from '../hooks/useResponsiveValue'
import {buildComponentData, buildPaginationModel, defaultHrefBuilder} from './model'
import {
  useRenderPaginationPart,
  type PaginationPartComponent,
  type PaginationPartProps,
  type PartOptions,
} from './PaginationPart'
import classes from './Pagination.module.css'

type ShowPages = boolean | ResponsiveValue<boolean>
type PaginationState = {currentPage: number; pageCount: number}
type PaginationLinkState = PaginationState & {page: number; disabled: boolean}

export type PaginationCurrentPageChange = {
  currentPage: number
  reason: 'previous-page' | 'next-page' | 'page'
  event: React.MouseEvent
  cancel(): void
}

type RootOptions = {
  /** Total number of pages, or zero when no pages are available. */
  pageCount: number
  /** The selected page (1-based), when controlled. */
  currentPage?: number
  /** Initial selected page when uncontrolled. */
  defaultCurrentPage?: number
  /** Called before the selected page changes. Call `cancel()` to stop the change and link navigation. */
  onCurrentPageChange?: (change: PaginationCurrentPageChange) => void
  /** Called with the click event and page number. Use `event.preventDefault()` to prevent link navigation only. */
  onPageChange?: (event: React.MouseEvent, page: number) => void
  /** Builds the href for each page link. Defaults to `#<page number>`. */
  hrefBuilder?: (page: number) => string
  /** Number of pages to always show at each end of `Pagination.Pages`. */
  marginPageCount?: number
  /** Number of pages to display on each side of the current page in `Pagination.Pages`. */
  surroundingPageCount?: number
  /** Whether `Pagination.Pages` is shown, optionally by viewport range. */
  showPages?: ShowPages
  children?: React.ReactNode
}

type LinkOptions = {children?: React.ReactNode}
type PageOptions = LinkOptions & {page: number}
type PagesOptions = {renderPage?: PaginationPageProps['render']}

export type PaginationRootProps<As extends React.ElementType = 'nav'> = PaginationPartProps<
  'nav',
  RootOptions,
  PaginationState,
  As
>
export type PaginationPreviousProps<As extends React.ElementType = 'a'> = PaginationPartProps<
  'a',
  LinkOptions,
  PaginationLinkState,
  As
>
export type PaginationNextProps<As extends React.ElementType = 'a'> = PaginationPreviousProps<As>
export type PaginationPageProps<As extends React.ElementType = 'a'> = PaginationPartProps<
  'a',
  PageOptions,
  PaginationLinkState,
  As
>
export type PaginationPagesProps<As extends React.ElementType = 'div'> = PaginationPartProps<
  'div',
  PagesOptions,
  PaginationState,
  As
>
export type PaginationEllipsisProps<As extends React.ElementType = 'span'> = PaginationPartProps<
  'span',
  LinkOptions,
  Record<never, never>,
  As
>

type PaginationContextValue = PaginationState & {
  showPages: ShowPages
  marginPageCount: number
  surroundingPageCount: number
  hrefBuilder: (page: number) => string
  requestPage: (event: React.MouseEvent, page: number, reason: PaginationCurrentPageChange['reason']) => void
}

const PaginationContext = React.createContext<PaginationContextValue | null>(null)

function usePaginationContext() {
  const context = React.useContext(PaginationContext)
  if (!context) throw new Error('Pagination controls must be rendered inside Pagination.Root.')
  return context
}

function getViewportRangesToHidePages(showPages: ShowPages) {
  const ranges = Object.keys(viewportRanges) as Array<keyof typeof viewportRanges>
  if (typeof showPages === 'boolean') return showPages ? [] : ranges
  return ranges.filter(range => showPages[range] === false)
}

export function PageLabel({
  children,
  direction,
  configured = false,
}: {
  children: React.ReactNode
  direction?: string
  configured?: boolean
}) {
  return (
    <>
      {direction === 'page-prev' ? (
        <ChevronLeftIcon data-component={configured ? 'Pagination.PreviousPageIcon' : 'Pagination.Previous.Icon'} />
      ) : null}
      {children}
      {direction === 'page-next' ? (
        <ChevronRightIcon data-component={configured ? 'Pagination.NextPageIcon' : 'Pagination.Next.Icon'} />
      ) : null}
    </>
  )
}

export const PaginationRoot = React.forwardRef<HTMLElement, RootOptions & PartOptions<PaginationState>>(
  function PaginationRoot(
    {
      pageCount,
      currentPage: controlledPage,
      defaultCurrentPage = 1,
      onCurrentPageChange,
      onPageChange,
      hrefBuilder = defaultHrefBuilder,
      marginPageCount = 1,
      surroundingPageCount = 2,
      showPages = true,
      ...props
    },
    ref,
  ) {
    const [page, setPage] = useControllableState({
      name: 'Pagination.Root',
      value: controlledPage,
      defaultValue: defaultCurrentPage,
    })
    const currentPage = Math.max(1, Math.min(page, pageCount))
    const state = {currentPage, pageCount}

    function requestPage(event: React.MouseEvent, nextPage: number, reason: PaginationCurrentPageChange['reason']) {
      if (nextPage !== currentPage) {
        const request = {canceled: false}
        onCurrentPageChange?.({
          currentPage: nextPage,
          reason,
          event,
          cancel: () => {
            request.canceled = true
          },
        })
        if (request.canceled) {
          event.preventDefault()
          return
        }
        setPage(nextPage)
      }
      onPageChange?.(event, nextPage)
    }

    const root = useRenderPaginationPart(
      'Pagination',
      'nav',
      {
        className: classes.PaginationContainer,
        'aria-label': 'Pagination',
        role: props.as || props.render ? 'navigation' : undefined,
      },
      props,
      state,
      ref,
    )
    return (
      <PaginationContext.Provider
        value={{...state, showPages, marginPageCount, surroundingPageCount, hrefBuilder, requestPage}}
      >
        {root}
      </PaginationContext.Provider>
    )
  },
) as PaginationPartComponent<'nav', RootOptions, PaginationState>

function usePaginationLink(
  type: 'PREV' | 'NEXT' | 'NUM',
  {page, precedesBreak, ...props}: PartOptions<PaginationLinkState> & {page?: number; precedesBreak?: boolean},
  ref: React.Ref<HTMLElement>,
) {
  const {currentPage, pageCount, hrefBuilder, requestPage} = usePaginationContext()
  const num = page ?? (type === 'PREV' ? currentPage - 1 : currentPage + 1)
  const disabled = num < 1 || num > pageCount
  const selected = num === currentPage && !disabled
  const state = {currentPage, pageCount, page: num, disabled}
  const reason = type === 'PREV' ? 'previous-page' : type === 'NEXT' ? 'next-page' : 'page'
  const name = type === 'PREV' ? 'Pagination.Previous' : type === 'NEXT' ? 'Pagination.Next' : 'Pagination.Page'

  const element = React.isValidElement<{as?: React.ElementType; children?: React.ReactNode}>(props.render)
    ? props.render
    : undefined
  const target = element?.type ?? props.as
  const isNativeButton = target === 'button'
  const isPrimerButton = target === Button && (element?.props.as ?? 'button') === 'button'
  const isButton = isNativeButton || isPrimerButton
  const direction = type === 'PREV' ? 'prev' : type === 'NEXT' ? 'next' : undefined
  const hasCustomChildren = Object.hasOwn(props, 'children') || (element && Object.hasOwn(element.props, 'children'))

  function onClick(event: React.MouseEvent) {
    if (disabled) {
      event.preventDefault()
      return
    }
    requestPage(event, num, reason)
  }

  const {
    props: pageProps,
    key,
    content,
  } = buildComponentData(
    {type, num, disabled, selected, precedesBreak},
    isButton || disabled ? emptyHrefBuilder : hrefBuilder,
    onClick,
  )

  return useRenderPaginationPart(
    name,
    'a',
    {
      className: clsx(classes.Page, isNativeButton && classes.PartButton, direction && classes.Step),
      children: <PageLabel direction={key}>{content}</PageLabel>,
      href: pageProps.href,
      rel: isButton ? undefined : pageProps.rel,
      type: isButton ? 'button' : undefined,
      disabled: isButton ? disabled : undefined,
      tabIndex: disabled && !isButton ? -1 : undefined,
      'aria-label': hasCustomChildren ? undefined : (pageProps['aria-label'] ?? `${content} Page`),
      'aria-disabled': disabled && !isButton ? true : undefined,
      'aria-current': pageProps['aria-current'],
      onClick,
    },
    props,
    state,
    ref,
  )
}

function emptyHrefBuilder() {
  return undefined
}

export const PaginationPrevious = React.forwardRef<HTMLElement, PartOptions<PaginationLinkState>>(
  function PaginationPrevious(props, ref) {
    return usePaginationLink('PREV', props, ref)
  },
) as PaginationPartComponent<'a', LinkOptions, PaginationLinkState>

export const PaginationNext = React.forwardRef<HTMLElement, PartOptions<PaginationLinkState>>(
  function PaginationNext(props, ref) {
    return usePaginationLink('NEXT', props, ref)
  },
) as PaginationPartComponent<'a', LinkOptions, PaginationLinkState>

const Page = React.forwardRef<HTMLElement, PageOptions & PartOptions<PaginationLinkState> & {precedesBreak?: boolean}>(
  function PaginationPage(props, ref) {
    return usePaginationLink('NUM', props, ref)
  },
)

export const PaginationPage = Page as PaginationPartComponent<'a', PageOptions, PaginationLinkState>

export const PaginationPages = React.forwardRef<HTMLElement, PagesOptions & PartOptions<PaginationState>>(
  function PaginationPages({renderPage, ...props}, ref) {
    const {currentPage, pageCount, showPages, marginPageCount, surroundingPageCount} = usePaginationContext()
    const items = buildPaginationModel(
      pageCount,
      currentPage,
      showPages !== false,
      marginPageCount,
      surroundingPageCount,
    ).slice(1, -1)
    const rendered = useRenderPaginationPart(
      'Pagination.Pages',
      'div',
      {
        className: classes.Pages,
        ...{'data-hidden-viewport-ranges': getViewportRangesToHidePages(showPages).join(' ')},
        children: items.map(item =>
          item.type === 'BREAK' ? (
            <PaginationEllipsis key={`break-${item.num}`} />
          ) : (
            <Page key={item.num} page={item.num} precedesBreak={item.precedesBreak} render={renderPage} />
          ),
        ),
      },
      props,
      {currentPage, pageCount},
      ref,
    )
    return items.length ? rendered : null
  },
) as PaginationPartComponent<'div', PagesOptions, PaginationState>

export const PaginationEllipsis = React.forwardRef<HTMLElement, PartOptions<Record<never, never>>>(
  function PaginationEllipsis(props, ref) {
    return useRenderPaginationPart(
      'Pagination.Ellipsis',
      'span',
      {className: classes.Page, 'aria-hidden': true, role: 'presentation', children: '…'},
      props,
      {},
      ref,
    )
  },
) as PaginationPartComponent<'span', LinkOptions, Record<never, never>>
