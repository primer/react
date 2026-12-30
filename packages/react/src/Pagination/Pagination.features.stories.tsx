import preview from '../../.storybook/preview'
import {useState} from 'react'
import type {ComponentProps} from '../utils/types'
import Pagination from './Pagination'
import {ReactRouterLikeLink} from './mocks/ReactRouterLink'

const meta = preview.type<{args: ComponentProps<typeof Pagination>}>().meta({
  title: 'Components/Pagination/Features',
  component: Pagination,
})

export const LargerPageCountMargin = meta.story(() => (
  <Pagination pageCount={15} currentPage={5} marginPageCount={4} onPageChange={e => e.preventDefault()} />
))

export const HidePageNumbers = meta.story(() => (
  <Pagination pageCount={15} currentPage={5} showPages={false} onPageChange={e => e.preventDefault()} />
))

export const HidePageNumbersByViewport = meta.story({
  render: () => (
    <>
      <Pagination pageCount={15} currentPage={5} showPages={{narrow: false}} onPageChange={e => e.preventDefault()} />
      <p>Page numbers are hidden on narrow viewports.</p>
    </>
  ),
  globals: {
    viewport: {
      value: 'small',
      isRotated: false,
    },
  },
})

export const HigherSurroundingPageCount = meta.story(() => (
  <Pagination pageCount={15} currentPage={5} surroundingPageCount={4} onPageChange={e => e.preventDefault()} />
))

export const RenderLinks = meta.story(() => {
  const [page, setPage] = useState(2)

  return (
    <Pagination
      pageCount={15}
      currentPage={page}
      onPageChange={(e, n) => {
        e.preventDefault()
        setPage(n)
      }}
      renderPage={({number, ...props}) => <ReactRouterLikeLink to={`#${number}`} {...props} />}
    />
  )
})

export const PartsComposition = meta.story(() => {
  const [currentPage, setCurrentPage] = useState(1)
  const pageCount = 12

  return (
    <Pagination.Root
      pageCount={pageCount}
      currentPage={currentPage}
      onCurrentPageChange={({currentPage: next}) => setCurrentPage(next)}
    >
      <div style={{display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16}}>
        <span aria-live="polite">
          Page {currentPage} of {pageCount}
        </span>
        <div>
          <Pagination.Previous as="button" />
          <Pagination.Pages renderPage={<button type="button" />} />
          <Pagination.Next as="button" />
        </div>
      </div>
    </Pagination.Root>
  )
})
