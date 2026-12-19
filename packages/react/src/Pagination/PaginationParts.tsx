import React from 'react'
import {ChevronLeftIcon, ChevronRightIcon} from '@primer/octicons-react'
import {clsx} from 'clsx'
import {Button} from '../Button'
import {useControllableState} from '../hooks/useControllableState'
import {viewportRanges, type ResponsiveValue} from '../hooks/useResponsiveValue'
import {RenderPart} from '../internal/components/RenderPart'
import {
  getRenderElementProps,
  resolveRenderProp,
  type PartRenderProp,
  type PolymorphicRenderComponent,
  type PolymorphicRenderProps,
} from '../internal/utils/renderPart'
import {mergeProps} from '../utils/mergeProps'
import {buildComponentData, buildPaginationModel, defaultHrefBuilder} from './model'
import classes from './Pagination.module.css'

type ShowPages = boolean | ResponsiveValue<boolean>
type PaginationState = {currentPage: number; pageCount: number}
type PaginationLinkState = PaginationState & {page: number; disabled: boolean}
type EllipsisState = Record<string, never>

type RenderProps = React.HTMLAttributes<HTMLElement> & {
  ref?: React.RefCallback<HTMLElement>
  'data-component'?: string
}
type PagesRenderProps = RenderProps & {'data-hidden-viewport-ranges'?: string}
type LinkRenderProps = RenderProps &
  Pick<React.AnchorHTMLAttributes<HTMLElement>, 'href' | 'rel'> &
  Pick<React.ButtonHTMLAttributes<HTMLElement>, 'disabled' | 'type'>

type PartProps<Props, State> = Omit<Props, 'ref'> & {
  as?: React.ElementType
  render?: PartRenderProp<Props, State>
}

export type PaginationCurrentPageChange = {
  currentPage: number
  reason: 'previous-page' | 'next-page' | 'page'
  event: React.MouseEvent
  /** Stops the proposed page change and link navigation when called synchronously. */
  cancel(): void
}

type RootOptions = {
  /** Total number of pages, or zero when no pages are available. */
  pageCount: number
  /** The selected page (1-based), when controlled. */
  currentPage?: number
  /**
   * Initial selected page when uncontrolled.
   * @default 1
   */
  defaultCurrentPage?: number
  /** Called with the proposed page, click event, and reason before the selected page changes. Call `cancel()` synchronously to stop the change and navigation. */
  onCurrentPageChange?: (change: PaginationCurrentPageChange) => void
  /** Called with the click event and page number. Use `event.preventDefault()` to prevent link navigation only. */
  onPageChange?: (event: React.MouseEvent, page: number) => void
  /** Builds the href for each page link. Defaults to `#<page number>`. */
  hrefBuilder?: (page: number) => string
  /**
   * Number of pages to always show at each end of `Pagination.Pages`.
   * @default 1
   */
  marginPageCount?: number
  /**
   * Number of pages to display on each side of the current page in `Pagination.Pages`.
   * @default 2
   */
  surroundingPageCount?: number
  /**
   * Whether `Pagination.Pages` is shown, optionally by viewport range.
   * @default true
   */
  showPages?: ShowPages
  /** Controls or other content in the navigation landmark. Set a distinct `aria-label` if there is more than one pagination landmark. */
  children?: React.ReactNode
}

type StepOptions = {
  /** Replaces the default label and chevron. */
  children?: React.ReactNode
}
type PageOptions = {
  /** The destination page (1-based). The current page receives `aria-current="page"`. */
  page: number
  /** Replaces the default page number. Supply an accessible name if the content does not identify the destination. */
  children?: React.ReactNode
}
type PagesOptions = {
  /** Customize each computed page control with a reusable element or a function receiving its props and state. Previous and Next are separate parts. */
  renderPage?: PartRenderProp<LinkRenderProps, PaginationLinkState>
}
type EllipsisOptions = {
  /** Replaces the decorative ellipsis, which is hidden from assistive technology. */
  children?: React.ReactNode
}

export type PaginationRootProps<As extends React.ElementType = 'nav'> = PolymorphicRenderProps<
  'nav',
  RootOptions,
  RenderProps,
  PaginationState,
  As
>
export type PaginationPreviousProps<As extends React.ElementType = 'a'> = PolymorphicRenderProps<
  'a',
  StepOptions,
  LinkRenderProps,
  PaginationLinkState,
  As
>
export type PaginationNextProps<As extends React.ElementType = 'a'> = PaginationPreviousProps<As>
export type PaginationPageProps<As extends React.ElementType = 'a'> = PolymorphicRenderProps<
  'a',
  PageOptions,
  LinkRenderProps,
  PaginationLinkState,
  As
>
export type PaginationPagesProps<As extends React.ElementType = 'div'> = PolymorphicRenderProps<
  'div',
  PagesOptions,
  PagesRenderProps,
  PaginationState,
  As
>
export type PaginationEllipsisProps<As extends React.ElementType = 'span'> = PolymorphicRenderProps<
  'span',
  EllipsisOptions,
  RenderProps,
  EllipsisState,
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

export const PaginationRoot = React.forwardRef<HTMLElement, RootOptions & PartProps<RenderProps, PaginationState>>(
  function PaginationRoot(
    {
      as,
      render,
      className,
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

    return (
      <PaginationContext.Provider
        value={{...state, showPages, marginPageCount, surroundingPageCount, hrefBuilder, requestPage}}
      >
        <RenderPart<RenderProps, PaginationState>
          aria-label="Pagination"
          role={as || render ? 'navigation' : undefined}
          {...props}
          className={clsx(classes.PaginationContainer, className)}
          ref={ref}
          partOptions={{name: 'Pagination.Root', as: as ?? 'nav', render, state}}
        />
      </PaginationContext.Provider>
    )
  },
) as PolymorphicRenderComponent<'nav', RootOptions, RenderProps, PaginationState>

function usePaginationLink(
  type: 'PREV' | 'NEXT' | 'NUM',
  {
    as,
    render,
    page,
    precedesBreak,
    ...props
  }: PartProps<LinkRenderProps, PaginationLinkState> & {
    page?: number
    precedesBreak?: boolean
  },
  ref: React.Ref<HTMLElement>,
) {
  const {currentPage, pageCount, hrefBuilder, requestPage} = usePaginationContext()
  const num = page ?? (type === 'PREV' ? currentPage - 1 : currentPage + 1)
  const disabled = num < 1 || num > pageCount
  const selected = num === currentPage && !disabled
  const state = {currentPage, pageCount, page: num, disabled}
  const reason = type === 'PREV' ? 'previous-page' : type === 'NEXT' ? 'next-page' : 'page'
  const name = type === 'PREV' ? 'Pagination.Previous' : type === 'NEXT' ? 'Pagination.Next' : 'Pagination.Page'

  const resolvedRender = resolveRenderProp(render)
  // eslint-disable-next-line primer-local/element-type-check
  const element = React.isValidElement(resolvedRender) ? resolvedRender : undefined
  const elementProps = getRenderElementProps(element) as
    | {as?: React.ElementType; children?: React.ReactNode}
    | undefined
  const target = resolvedRender === undefined ? as : element?.type
  const isNativeButton = target === 'button'
  const isPrimerButton = target === Button && (elementProps?.as ?? 'button') === 'button'
  const isButton = isNativeButton || isPrimerButton
  const direction = type === 'PREV' ? 'prev' : type === 'NEXT' ? 'next' : undefined
  const hasCustomChildren =
    Object.hasOwn(props, 'children') || (elementProps && Object.hasOwn(elementProps, 'children'))

  function onClick(event: React.MouseEvent) {
    if (disabled) {
      event.preventDefault()
      return
    }
    if (!isButton && (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0)) {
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

  const linkProps = mergeProps(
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
  )

  return (
    <RenderPart<LinkRenderProps, PaginationLinkState>
      {...linkProps}
      ref={ref}
      partOptions={{name, as: as ?? 'a', render, state}}
    />
  )
}

function emptyHrefBuilder() {
  return undefined
}

export const PaginationPrevious = React.forwardRef<HTMLElement, PartProps<LinkRenderProps, PaginationLinkState>>(
  function PaginationPrevious(props, ref) {
    return usePaginationLink('PREV', props, ref)
  },
) as PolymorphicRenderComponent<'a', StepOptions, LinkRenderProps, PaginationLinkState>

export const PaginationNext = React.forwardRef<HTMLElement, PartProps<LinkRenderProps, PaginationLinkState>>(
  function PaginationNext(props, ref) {
    return usePaginationLink('NEXT', props, ref)
  },
) as PolymorphicRenderComponent<'a', StepOptions, LinkRenderProps, PaginationLinkState>

const Page = React.forwardRef<
  HTMLElement,
  PageOptions & PartProps<LinkRenderProps, PaginationLinkState> & {precedesBreak?: boolean}
>(function PaginationPage(props, ref) {
  return usePaginationLink('NUM', props, ref)
})

export const PaginationPage = Page as PolymorphicRenderComponent<'a', PageOptions, LinkRenderProps, PaginationLinkState>

export const PaginationPages = React.forwardRef<
  HTMLElement,
  PagesOptions & PartProps<PagesRenderProps, PaginationState>
>(function PaginationPages({as = 'div', render, renderPage, className, ...props}, ref) {
  const {currentPage, pageCount, showPages, marginPageCount, surroundingPageCount} = usePaginationContext()
  const items = buildPaginationModel(
    pageCount,
    currentPage,
    showPages !== false,
    marginPageCount,
    surroundingPageCount,
  ).slice(1, -1)
  if (!items.length) return null

  const {children, ...rest} = {
    children: items.map(item =>
      item.type === 'BREAK' ? (
        <PaginationEllipsis key={`break-${item.num}`} />
      ) : (
        <Page key={item.num} page={item.num} precedesBreak={item.precedesBreak} render={renderPage} />
      ),
    ),
    ...props,
  }

  return (
    <RenderPart<PagesRenderProps, PaginationState>
      data-hidden-viewport-ranges={getViewportRangesToHidePages(showPages).join(' ')}
      {...rest}
      className={clsx(classes.Pages, className)}
      ref={ref}
      partOptions={{name: 'Pagination.Pages', as, render, state: {currentPage, pageCount}}}
    >
      {children}
    </RenderPart>
  )
}) as PolymorphicRenderComponent<'div', PagesOptions, PagesRenderProps, PaginationState>

export const PaginationEllipsis = React.forwardRef<HTMLElement, PartProps<RenderProps, EllipsisState>>(
  function PaginationEllipsis({as = 'span', render, className, ...props}, ref) {
    const {children, ...rest} = {children: '…', ...props}
    return (
      <RenderPart<RenderProps, EllipsisState>
        aria-hidden
        role="presentation"
        {...rest}
        className={clsx(classes.Page, className)}
        ref={ref}
        partOptions={{name: 'Pagination.Ellipsis', as, render, state: {}}}
      >
        {children}
      </RenderPart>
    )
  },
) as PolymorphicRenderComponent<'span', EllipsisOptions, RenderProps, EllipsisState>
